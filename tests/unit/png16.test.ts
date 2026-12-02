import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import { encodePng16 } from "@/lib/mograph/render/png16";

/** Decode a PNG with ffmpeg into big-endian RGBA64 words. */
function decode(png: Uint8Array, w: number, h: number) {
  const dir = mkdtempSync(join(tmpdir(), "png16-"));
  writeFileSync(join(dir, "a.png"), png);
  const raw = execFileSync("ffmpeg", ["-v", "error", "-i", join(dir, "a.png"), "-f", "rawvideo", "-pix_fmt", "rgba64be", "-"]);
  expect(raw.length).toBe(w * h * 8);
  return Array.from({ length: w * h * 4 }, (_, i) => raw.readUInt16BE(i * 2));
}

test("encodes float RGBA (straight alpha) to a 16-bit PNG that ffmpeg reads back exactly", async () => {
  const w = 3, h = 2;
  const px = new Float32Array([
    0, 0, 0, 0,  1, 1, 1, 1,  0.5, 0.25, 0.125, 0.0123,
    0, 0.0392, 0.1176, 0.00211,  1, 0, 0, 0.5,  0.2, 0.4, 0.6, 0.8,
  ]);
  const out = decode(await encodePng16(px, w, h), w, h);
  expect(out).toEqual(Array.from(px, (v) => Math.round(v * 65535)));
});

test("clamps out-of-range floats", async () => {
  const out = decode(await encodePng16(new Float32Array([-0.1, 1.2, 0.5, 2]), 1, 1), 1, 1);
  expect(out).toEqual([0, 65535, 32768, 65535]);
});

test("encodePng16Half reads raw half-float bits (rgba-float16 buffer) with the same result", async () => {
  const { encodePng16Half } = await import("@/lib/mograph/render/png16");
  const vals = [0, 1, 0.5, 0.0123, 0.00211, -0.25, 1.5, 0.11768, 6e-6, 0.999];
  const half = new Float16Array([...vals, 0, 0]); // 3 pixels
  const out = decode(await encodePng16Half(new Uint16Array(half.buffer), 3, 1), 3, 1);
  expect(out).toEqual(Array.from(half, (v) => (v <= 0 ? 0 : v >= 1 ? 65535 : Math.round(v * 65535))));
});
