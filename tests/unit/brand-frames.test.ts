import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { brandSvg, FAVICON_STILL, FAVICONS } from "@/lib/brand-frames";

test("loop starts and ends empty and holds the finished pose", () => {
  expect(brandSvg(0)).toContain('height="0"');
  expect(brandSvg(1)).toBe(brandSvg(0));
  expect(FAVICONS[20]).toBe(FAVICON_STILL);
  expect(new Set(FAVICONS).size).toBeGreaterThan(10);
});

test("the static icon file is the finished pose", () => {
  expect(readFileSync("public/icon.svg", "utf8").trim()).toBe(brandSvg(0.5));
});
