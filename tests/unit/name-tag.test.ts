import { beforeAll, expect, test } from "vitest";
import { PRESETS } from "@/lib/mograph/presets";
import type { CaptionParams } from "@/lib/mograph/types";
import { countAlpha, frame, pixel, registerFont, W, H } from "./helpers/canvas";

const preset = PRESETS["name-tag"];
const params = (over: Partial<CaptionParams> = {}): CaptionParams => ({ ...preset.defaults, ...over });

beforeAll(() => registerFont("montserrat"));

test("is its own preset with the reference defaults", () => {
  expect(preset.id).toBe("name-tag");
  expect(preset.defaults).toMatchObject({ label: "Konten Kreator", lines: ["Danang Giri Sadewa"], duration: 6, margin: 200, background: "#0A3472" });
});

test("draw is deterministic", () => {
  const a = frame((ctx) => preset.draw(ctx, 3, params())).data;
  const b = frame((ctx) => preset.draw(ctx, 3, params())).data;
  expect(Buffer.from(a).equals(Buffer.from(b))).toBe(true);
});

test("first and last frame are fully transparent", () => {
  const p = params();
  for (const t of [0, p.duration]) {
    const { data } = frame((ctx) => preset.draw(ctx, t, p));
    expect(countAlpha(data, 0, 0, W, H, (a) => a > 0)).toBe(0);
  }
});

test("white name box and navy role box sit where the reference has them", () => {
  const { data } = frame((ctx) => preset.draw(ctx, 3, params()));
  // white box padding area left of the first letter (reference x 200–1001, y 739–824)
  expect(pixel(data, 208, 745)).toEqual([255, 255, 255, 255]);
  expect(pixel(data, 980, 745)).toEqual([255, 255, 255, 255]);
  // navy box (reference x 200–621, y 854–905), sampled in the padding
  const [r, g, b, a] = pixel(data, 204, 858);
  expect(a).toBe(255);
  expect(Math.abs(r - 0x0a) + Math.abs(g - 0x34) + Math.abs(b - 0x72)).toBeLessThanOrEqual(6);
  // 30 px gap between the boxes stays transparent
  expect(countAlpha(data, 300, 830, 600, 850, (x) => x > 0)).toBe(0);
});

test("accent bar marks the left edge of the name box", () => {
  const { data } = frame((ctx) => preset.draw(ctx, 3, params()));
  expect(pixel(data, 201, 780)).toEqual([0xfa, 0xb4, 0x00, 255]);
});

test("empty role draws no navy box", () => {
  const { data } = frame((ctx) => preset.draw(ctx, 3, params({ label: "" })));
  expect(countAlpha(data, 0, 830, W, H, (a) => a > 0)).toBe(0);
});

test("a very long name reports overflow", () => {
  const ctx = frame(() => {}).canvas.getContext("2d") as never;
  expect(preset.fit(ctx, params({ lines: ["Nama ".repeat(24)] })).overflow).toBe(true);
  expect(preset.fit(ctx, params()).overflow).toBe(false);
});

test("position right aligns the stack to the right margin", () => {
  const { data } = frame((ctx) => preset.draw(ctx, 3, params({ position: "right" })));
  expect(countAlpha(data, 1700, 745, 1715, 760, (a) => a === 255)).toBeGreaterThan(0);
  expect(countAlpha(data, 200, 745, 215, 760, (a) => a > 0)).toBe(0);
});
