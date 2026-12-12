// Canvas pixels -> what prores_ks takes (yuva444p10le, bt709, limited range), plus a hash to spot repeated frames.
// Both take getImageData() output as 32-bit words: 2 words per pixel for rgba-float16, 1 word for 8-bit RGBA.

/** Half-float bit pattern -> value, clamped to [0, 1]. */
const halfLut = () =>
  Float64Array.from({ length: 65536 }, (_, h) => {
    const exp = (h >> 10) & 0x1f;
    const frac = h & 0x3ff;
    if (h >> 15 || (exp === 31 && frac)) return 0; // negative or NaN
    return Math.min(1, exp === 0 ? frac * 2 ** -24 : (1 + frac / 1024) * 2 ** (exp - 15));
  });
const byteLut = () => Float64Array.from({ length: 256 }, (_, v) => v / 255);
let HALF: Float64Array | undefined;
let BYTE: Float64Array | undefined;

function rowIsEmpty(words: Uint32Array, from: number, to: number) {
  for (let i = from; i < to; i++) if (words[i]) return false;
  return true;
}

/** Straight-alpha RGBA -> planar 10-bit Y, U, V, A. Runs of equal pixels are converted once. */
export function toYuva444p10(words: Uint32Array, w: number, h: number): Uint16Array<ArrayBuffer> {
  const size = w * h;
  const wpp = words.length / size;
  const half = wpp === 2;
  const lut = half ? (HALF ??= halfLut()) : (BYTE ??= byteLut());
  const out = new Uint16Array(size * 4); // alpha stays 0 where nothing is drawn
  out.fill(64, 0, size);
  out.fill(512, size, size * 3);
  let w0 = 0, w1 = 0;
  let y = 64, u = 512, v = 512, a = 0;
  for (let row = 0; row < h; row++) {
    const from = row * w * wpp;
    if (rowIsEmpty(words, from, from + w * wpp)) continue;
    for (let x = 0, i = from, o = row * w; x < w; x++, i += wpp, o++) {
      const n0 = words[i];
      const n1 = half ? words[i + 1] : 0;
      if (n0 !== w0 || n1 !== w1) {
        w0 = n0;
        w1 = n1;
        const r = lut[half ? n0 & 0xffff : n0 & 0xff];
        const g = lut[half ? n0 >>> 16 : (n0 >>> 8) & 0xff];
        const b = lut[half ? n1 & 0xffff : (n0 >>> 16) & 0xff];
        const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        y = (64.5 + 876 * luma) | 0;
        u = (512.5 + (896 / 1.8556) * (b - luma)) | 0;
        v = (512.5 + (896 / 1.5748) * (r - luma)) | 0;
        a = (0.5 + 1023 * lut[half ? n1 >>> 16 : n0 >>> 24]) | 0;
      }
      out[o] = y;
      out[o + size] = u;
      out[o + size * 2] = v;
      out[o + size * 3] = a;
    }
  }
  return out;
}

/** 64-bit content hash. Not crypto.subtle: that one is missing on plain http. */
export function hashPixels(words: Uint32Array, w: number, h: number): string {
  const stride = words.length / h;
  let a = 0x9e3779b9 | 0;
  let b = w | 0;
  for (let row = 0; row < h; row++) {
    const from = row * stride;
    if (rowIsEmpty(words, from, from + stride)) continue;
    // i = from - 1 mixes in the row number: empty rows are skipped, so where a filled row sits must count too
    for (let i = from - 1; i < from + stride; i++) {
      a = Math.imul(a ^ (i < from ? row + 1 : words[i]), 0x9e3779b1);
      a = (a << 13) | (a >>> 19);
      b = Math.imul(b ^ a, 0x85ebca77); // remembers every past state of a, so one collision in a is not enough
      b = (b << 17) | (b >>> 15);
    }
  }
  return `${a >>> 0}:${b >>> 0}`;
}
