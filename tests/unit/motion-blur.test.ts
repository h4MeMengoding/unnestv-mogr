import { expect, test } from "vitest";
import { MOTION_WINDOW, SAMPLES, sampleTimes } from "@/lib/mograph/render/motion-blur";

test("frames during the in/out animation get a trailing 180° shutter of SAMPLES times", () => {
  const ts = sampleTimes(10, 50, 8); // t = 0.2 s
  expect(ts).toHaveLength(SAMPLES);
  expect(Math.max(...ts)).toBeCloseTo(0.2, 9);
  expect(Math.min(...ts)).toBeGreaterThanOrEqual(0.2 - 0.5 / 50);
});

test("held frames in the middle are drawn once", () => {
  expect(sampleTimes(200, 50, 8)).toEqual([4]);
});

test("the first frame only samples t = 0, so it stays fully transparent", () => {
  expect(new Set(sampleTimes(0, 25, 8))).toEqual(new Set([0]));
});

test("the out animation near the end is blurred too", () => {
  expect(sampleTimes(399, 50, 8)).toHaveLength(SAMPLES);
  expect(sampleTimes(Math.floor((8 - MOTION_WINDOW - 0.1) * 50), 50, 8)).toHaveLength(1);
});
