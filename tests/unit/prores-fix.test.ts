import { expect, test } from "vitest";
import { matchSliceEndAlpha, SLICE_W, takeProresFrame } from "@/lib/mograph/render/prores-fix";

test("the last alpha sample of every 128×16 slice equals the one before it", () => {
  const w = 300, h = 40; // 3 slices across (last one partial), 3 slice rows (last one partial)
  const px = new Uint16Array(w * h * 4);
  for (let i = 0; i < w * h; i++) px[i * 4 + 3] = i % 7; // alpha changes every pixel
  matchSliceEndAlpha(px, w, h);
  const a = (x: number, y: number) => px[(y * w + x) * 4 + 3];
  for (const y of [15, 31, 39]) // slice-row bottoms; the last row is clipped to the image
    for (const x of [SLICE_W - 1, 2 * SLICE_W - 1, w - 1]) // slice right edges; the last one is clipped
      expect(a(x, y), `${x},${y}`).toBe(a(x - 1, y));
  // nothing else changes
  expect(a(5, 5)).toBe((5 * w + 5) % 7);
  expect(a(SLICE_W - 1, 14)).toBe((14 * w + SLICE_W - 1) % 7);
});

function fakeMov() {
  const size = 8 + 148 + 10;
  const fr = new Uint8Array(size);
  new DataView(fr.buffer).setUint32(0, size);
  fr.set(Buffer.from("icpf"), 4);
  fr.set([0x00, 0x94, 0x00, 0x00], 8); // header size, version 0
  fr.set([0x02, 0x02, 0x02, 0x42], 8 + 14); // primaries, trc, matrix, alpha byte
  return new Uint8Array([...Buffer.from("\x00\x00\x00\x08wide\x00\x00\x00\xaemdat"), ...fr, ...Buffer.from("\x00\x00\x00\x08moov")]);
}

test("takes the frame out, with version 1, a clean alpha byte and bt709 colour codes", () => {
  const frame = takeProresFrame(fakeMov());
  expect(frame.length).toBe(166);
  expect(Array.from(frame.slice(8 + 2, 8 + 4))).toEqual([0, 1]);
  expect(Array.from(frame.slice(8 + 14, 8 + 18))).toEqual([1, 1, 1, 0x02]);
});

test("a missing or cut-off frame is an error, not a silently broken file", () => {
  expect(() => takeProresFrame(new Uint8Array(64))).toThrow(/no complete frame/);
  expect(() => takeProresFrame(fakeMov().slice(0, 100))).toThrow(/no complete frame/);
});
