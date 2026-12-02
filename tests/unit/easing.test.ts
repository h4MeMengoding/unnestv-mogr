import { expect, test } from "vitest";
import { clamp01, easeInOutCubic, easeOutQuart } from "@/lib/mograph/easing";

test("easeOutQuart hits its end points and quarter-power curve", () => {
  expect(easeOutQuart(0)).toBe(0);
  expect(easeOutQuart(1)).toBe(1);
  expect(easeOutQuart(0.5)).toBe(0.9375);
});

test("easeInOutCubic is symmetric around the midpoint", () => {
  expect(easeInOutCubic(0.5)).toBe(0.5);
  expect(easeInOutCubic(0.25)).toBe(0.0625);
  expect(easeInOutCubic(1)).toBe(1);
});

test("clamp01 limits to [0, 1]", () => {
  expect(clamp01(-1)).toBe(0);
  expect(clamp01(2)).toBe(1);
  expect(clamp01(0.3)).toBe(0.3);
});

test("cubicBezier matches CSS timing at the ends and is monotonic", async () => {
  const { cubicBezier, smoothOut } = await import("@/lib/mograph/easing");
  const linear = cubicBezier(0, 0, 1, 1);
  const ease = cubicBezier(0.25, 0.1, 0.25, 1); // CSS "ease"
  expect(linear(0.37)).toBeCloseTo(0.37, 5);
  expect(ease(0)).toBe(0);
  expect(ease(1)).toBe(1);
  expect(ease(0.5)).toBeCloseTo(0.8024, 3); // value browsers use for ease at 50%
  let prev = 0;
  for (let i = 1; i <= 100; i++) {
    const v = smoothOut(i / 100);
    expect(v).toBeGreaterThanOrEqual(prev);
    prev = v;
  }
  expect(smoothOut(1)).toBe(1);
});
