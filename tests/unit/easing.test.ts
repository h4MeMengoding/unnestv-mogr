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
