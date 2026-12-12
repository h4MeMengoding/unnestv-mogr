// Joins separately encoded ProRes frames into one .mov. ffmpeg.wasm writes a one-frame .mov per unique frame;
// its header serves as the template here, and only durations and sample tables are rewritten.

const CONTAINERS = ["moov", "trak", "edts", "mdia", "minf", "stbl"];
const view = (d: Uint8Array) => new DataView(d.buffer, d.byteOffset, d.byteLength);

function boxes(d: Uint8Array) {
  const out: { type: string; body: Uint8Array }[] = [];
  for (let i = 0; i + 8 <= d.length; ) {
    const size = view(d).getUint32(i);
    if (size < 8 || i + size > d.length) throw new Error("Unexpected .mov structure");
    out.push({ type: String.fromCharCode(...d.subarray(i + 4, i + 8)), body: d.subarray(i + 8, i + size) });
    i += size;
  }
  return out;
}

function find(d: Uint8Array, ...path: string[]): Uint8Array {
  for (const type of path) {
    const hit = boxes(d).find((b) => b.type === type);
    if (!hit) throw new Error(`Unexpected .mov structure: no ${type}`);
    d = hit.body;
  }
  return d;
}

function box(type: string, ...parts: Uint8Array[]) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 8));
  view(out).setUint32(0, out.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  let o = 8;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

function u32s(...values: number[]) {
  const out = new Uint8Array(values.length * 4);
  values.forEach((v, i) => view(out).setUint32(i * 4, v));
  return out;
}

/**
 * `template`: any one-frame .mov from ffmpeg. `frames`: one ProRes packet per output frame, in order; repeat the
 * same array for a held frame. Returns the parts of the finished file, ready for `new Blob(parts)`.
 */
export function joinMov(template: Uint8Array, frames: Uint8Array<ArrayBuffer>[]): Uint8Array<ArrayBuffer>[] {
  const ftyp = box("ftyp", find(template, "ftyp"));
  const moov = find(template, "moov");
  const delta = view(find(moov, "trak", "mdia", "minf", "stbl", "stts")).getUint32(12);
  const mediaScale = view(find(moov, "trak", "mdia", "mdhd")).getUint32(12);
  const movieScale = view(find(moov, "mvhd")).getUint32(12);
  const mediaDuration = frames.length * delta;
  const movieDuration = Math.ceil((mediaDuration * movieScale) / mediaScale);

  const offsets: number[] = [];
  let end = ftyp.length + 8;
  for (const f of frames) {
    offsets.push(end);
    end += f.length;
  }
  if (end > 0xffffffff) throw new Error("The clip is over 4 GB. Make it shorter or lower the fps");

  const withDuration = (body: Uint8Array, at: number, value: number) => {
    const out = body.slice();
    view(out).setUint32(at, value);
    return out;
  };
  const rebuild = (d: Uint8Array): Uint8Array[] =>
    boxes(d).map(({ type, body }) => {
      if (CONTAINERS.includes(type)) return box(type, ...rebuild(body));
      switch (type) {
        case "mvhd": return box(type, withDuration(body, 16, movieDuration));
        case "tkhd": return box(type, withDuration(body, 20, movieDuration));
        case "elst": return box(type, withDuration(body, 8, movieDuration));
        case "mdhd": return box(type, withDuration(body, 16, mediaDuration));
        case "stts": return box(type, u32s(0, 1, frames.length, delta));
        case "stsc": return box(type, u32s(0, 1, 1, 1, 1)); // one frame per chunk
        case "stsz": return box(type, u32s(0, 0, frames.length), u32s(...frames.map((f) => f.length)));
        case "stco": return box(type, u32s(0, frames.length, ...offsets));
        default: return box(type, body);
      }
    });

  const mdat = box("mdat");
  view(mdat).setUint32(0, end - ftyp.length);
  return [ftyp, mdat, ...frames, box("moov", ...rebuild(moov))];
}
