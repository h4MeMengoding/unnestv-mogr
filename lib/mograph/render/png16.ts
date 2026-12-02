// Minimal 16-bit RGBA PNG encoder. Canvas PNG export is 8-bit, which bands dark gradients that fade to transparent.

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array, crc = 0xffffffff) {
  for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return crc;
}

function chunk(type: string, data: Uint8Array) {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, (crc32(out.subarray(4, 8 + data.length)) ^ 0xffffffff) >>> 0);
  return out;
}

async function zlib(data: Uint8Array) {
  // "deflate" in CompressionStream is the zlib format PNG expects
  const stream = new Blob([data as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new CompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Half-float bit pattern -> 16-bit sample, clamped to [0, 1]. Built once; 64K entries. */
let HALF_LUT: Uint16Array | undefined;
function halfLut() {
  if (HALF_LUT) return HALF_LUT;
  HALF_LUT = new Uint16Array(65536);
  for (let h = 0; h < 65536; h++) {
    const sign = h >> 15;
    const exp = (h >> 10) & 0x1f;
    const frac = h & 0x3ff;
    const v = exp === 0 ? frac * 2 ** -24 : exp === 31 ? Infinity : (1 + frac / 1024) * 2 ** (exp - 15);
    HALF_LUT[h] = sign || !(v > 0) ? 0 : v >= 1 ? 65535 : Math.round(v * 65535);
  }
  return HALF_LUT;
}

/**
 * Build a 16-bit RGBA PNG. `rowInto(y, row)` fills one row of samples (0–65535) and returns false when the
 * row is fully transparent black, which is then left as zeros without filtering. Rows use the Sub filter,
 * so flat rows and empty areas compress to almost nothing.
 */
async function encodeRows(width: number, height: number, rowInto: (y: number, row: Uint16Array) => boolean): Promise<Uint8Array> {
  const stride = width * 8;
  const n = width * 4;
  const raw = new Uint8Array((stride + 1) * height);
  const row = new Uint16Array(n);
  for (let y = 0; y < height; y++) {
    const base = y * (stride + 1);
    raw[base] = 1; // Sub filter; an all-zero row stays all zero after filtering
    if (!rowInto(y, row)) continue;
    for (let i = 0; i < n; i++) {
      const cur = row[i];
      const prev = i >= 4 ? row[i - 4] : 0;
      // Sub works per byte: each byte minus the same byte of the previous pixel, mod 256
      raw[base + 1 + i * 2] = ((cur >> 8) - (prev >> 8)) & 0xff;
      raw[base + 2 + i * 2] = ((cur & 0xff) - (prev & 0xff)) & 0xff;
    }
  }
  const ihdr = new Uint8Array(13);
  const v = new DataView(ihdr.buffer);
  v.setUint32(0, width);
  v.setUint32(4, height);
  ihdr[8] = 16; // bit depth
  ihdr[9] = 6; // RGBA
  const parts = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", await zlib(raw)),
    chunk("IEND", new Uint8Array(0)),
  ];
  const out = new Uint8Array(parts.reduce((k, part) => k + part.length, 0));
  let o = 0;
  for (const part of parts) {
    out.set(part, o);
    o += part.length;
  }
  return out;
}

/** Straight-alpha RGBA floats in [0, 1] -> 16-bit RGBA PNG. */
export function encodePng16(px: ArrayLike<number>, width: number, height: number) {
  const n = width * 4;
  return encodeRows(width, height, (y, row) => {
    for (let i = 0; i < n; i++) {
      const v = px[y * n + i];
      row[i] = v <= 0 ? 0 : v >= 1 ? 65535 : Math.round(v * 65535);
    }
    return true;
  });
}

/**
 * Same, from the raw half-float bits of a getImageData({ pixelFormat: "rgba-float16" }) buffer.
 * A lookup table avoids converting 8 million Float16Array elements per frame, which is slow in JS.
 */
export function encodePng16Half(bits: Uint16Array, width: number, height: number) {
  const lut = halfLut();
  const n = width * 4;
  // 32-bit view: two half-floats per word, for a fast "is this row empty" scan
  const words = bits.byteOffset % 4 === 0 && bits.length % 2 === 0 ? new Uint32Array(bits.buffer, bits.byteOffset, bits.length / 2) : null;
  return encodeRows(width, height, (y, row) => {
    if (words) {
      let any = 0;
      for (let w = (y * n) / 2, end = w + n / 2; w < end && !any; w++) any = words[w];
      if (!any) return false;
    }
    for (let i = 0, k = y * n; i < n; i++, k++) row[i] = lut[bits[k]];
    return true;
  });
}
