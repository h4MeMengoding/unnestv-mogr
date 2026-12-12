import { expect, test } from "vitest";
import { hashPixels, toYuva444p10 } from "@/lib/mograph/render/pixels";

const half = (...v: number[]) => new Uint32Array(new Float16Array(v).buffer);
const bytes = (...v: number[]) => new Uint32Array(new Uint8Array(v).buffer);
/** [Y, U, V, A] of every pixel. */
const planes = (d: Uint16Array) => {
  const n = d.length / 4;
  return Array.from({ length: n }, (_, i) => [d[i], d[i + n], d[i + 2 * n], d[i + 3 * n]]);
};

test("converts to bt709 limited-range 10-bit, with full-range alpha", () => {
  const px = [0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 1, 1, 0, 0, 0.2, 0, 1, 0, 1, 0, 0, 1, 1];
  const expected = [
    [64, 512, 512, 0], // transparent
    [940, 512, 512, 1023], // white
    [64, 512, 512, 1023], // black
    [250, 409, 960, 205], // red, 20 % opaque
    [691, 167, 105, 1023], // green
    [127, 960, 471, 1023], // blue
  ];
  expect(planes(toYuva444p10(half(...px), 3, 2))).toEqual(expected);
  // the 8-bit fallback gives the same result
  expect(planes(toYuva444p10(bytes(...px.map((v) => Math.round(v * 255))), 3, 2))).toEqual(expected);
});

test("clamps out-of-range floats", () => {
  expect(planes(toYuva444p10(half(-0.1, -1, -2, 2, 1.2, 5, Infinity, NaN), 2, 1))).toEqual([
    [64, 512, 512, 1023],
    [940, 512, 512, 0],
  ]);
});

test("the hash is equal only for equal pixels", () => {
  const w = 4, h = 4;
  const base = new Uint32Array(w * h * 2);
  base[5] = 7;
  const seen = new Set([hashPixels(base, w, h), hashPixels(new Uint32Array(w * h * 2), w, h)]);
  expect(hashPixels(base.slice(), w, h)).toBe(hashPixels(base, w, h));
  // every single-bit change, in any word, gives a new hash; so does moving the same row down
  for (let i = 0; i < base.length; i++)
    for (let bit = 0; bit < 32; bit++) {
      const d = base.slice();
      d[i] ^= 1 << bit;
      seen.add(hashPixels(d, w, h));
    }
  expect(seen.size).toBe(2 + base.length * 32);
  const moved = new Uint32Array(w * h * 2);
  moved[5 + w * 2] = 7;
  expect(hashPixels(moved, w, h)).not.toBe(hashPixels(base, w, h));
});
