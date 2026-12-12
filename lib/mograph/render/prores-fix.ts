// Workarounds for FFmpeg 5.1's prores_ks (the version inside ffmpeg.wasm) so Apple's ProRes
// decoder (QuickTime, Final Cut, Premiere on macOS) reads the alpha channel. Fixed upstream in
// FFmpeg 7 (commits aa7ccd0, 6d35911, 9109273); remove this file once ffmpeg.wasm ships that.

/** prores_ks slice width in px: 8 macroblocks of 16 px. Slices are 16 px high. */
export const SLICE_W = 128;
const SLICE_H = 16;

/**
 * FFmpeg 5.1 drops the final alpha run of a slice when it has length 0, i.e. when the slice's
 * last alpha sample differs from the one before it. Apple's decoder then rejects the frame.
 * Making that sample equal its left neighbour keeps the run non-empty. RGBA pixels, alpha at +3.
 */
export function matchSliceEndAlpha(px: Uint16Array | Uint8Array, w: number, h: number) {
  for (let y0 = 0; y0 < h; y0 += SLICE_H) {
    const y = Math.min(y0 + SLICE_H - 1, h - 1);
    for (let x0 = 0; x0 < w; x0 += SLICE_W) {
      const x = Math.min(x0 + SLICE_W - 1, w - 1);
      if (x === 0) continue;
      const i = (y * w + x) * 4 + 3;
      px[i] = px[i - 4];
    }
  }
}

const ICPF = [0x69, 0x63, 0x70, 0x66];

/**
 * Takes the ProRes frame out of a one-frame .mov and fixes its header: bitstream version 1 (version 0
 * means "no alpha" to Apple), alpha byte without the stray 0x40 bit, and bt709 colour codes instead
 * of "unspecified". Throws if there is no complete frame.
 */
export function takeProresFrame(mov: Uint8Array<ArrayBuffer>): Uint8Array<ArrayBuffer> {
  const view = new DataView(mov.buffer, mov.byteOffset, mov.byteLength);
  for (let i = 4; i + 4 <= mov.length; i++) {
    if (!ICPF.every((b, k) => mov[i + k] === b)) continue;
    const start = i - 4;
    const size = view.getUint32(start);
    if (size < 8 + 18 || start + size > mov.length) break;
    const frame = mov.slice(start, start + size);
    const h = 8; // frame header, after the size and "icpf"
    frame[h + 2] = 0;
    frame[h + 3] = 1;
    frame[h + 14] = frame[h + 15] = frame[h + 16] = 1;
    frame[h + 17] &= 0x0f;
    return frame;
  }
  throw new Error("ProRes fix: no complete frame in the encoder output");
}
