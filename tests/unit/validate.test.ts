import { expect, test } from "vitest";
import { PRESETS } from "@/lib/mograph/presets";
import { isCaptionParams, templateName } from "@/lib/mograph/validate";

const params = PRESETS["caption-berita"].defaults;

test("every design's defaults are valid params", () => {
  for (const p of Object.values(PRESETS)) expect(isCaptionParams(p.defaults), p.id).toBe(true);
});

test("isCaptionParams checks every field", () => {
  for (const bad of [
    { preset: "x" }, { label: 1 }, { lines: [] }, { lines: ["a", "b", "c"] }, { lines: [1] }, { lines: ["x".repeat(201)] },
    { duration: 1 }, { duration: 31 }, { fps: 24 }, { accent: "#fff" }, { background: "zzzzzzz" },
    { font: "comic" }, { scale: 0.5 }, { scale: 1.7 }, { x: -1 }, { x: 1921 }, { y: NaN }, { y: 1081 }, { x: 10.5 },
  ]) expect(isCaptionParams({ ...params, ...bad }), JSON.stringify(bad)).toBe(false);
  expect(isCaptionParams(null)).toBe(false);
  expect(isCaptionParams("x")).toBe(false);
});

test("templateName trims and limits to 1–60 characters", () => {
  expect(templateName("  Berita A ")).toBe("Berita A");
  expect(templateName("   ")).toBeNull();
  expect(templateName("x".repeat(61))).toBeNull();
  expect(templateName(5)).toBeNull();
});
