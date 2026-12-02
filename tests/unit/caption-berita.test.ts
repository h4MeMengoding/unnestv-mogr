import { readFileSync } from "node:fs";
import { beforeAll, expect, test } from "vitest";
import { PRESETS } from "@/lib/mograph/presets";
import { fitFactor } from "@/lib/mograph/presets/text";
import type { CaptionParams } from "@/lib/mograph/types";
import { countAlpha, frame, registerFont, smallAlpha, W, H } from "./helpers/canvas";

const preset = PRESETS["caption-berita"];
const params = (over: Partial<CaptionParams> = {}): CaptionParams => ({ ...preset.defaults, ...over });

beforeAll(() => registerFont("montserrat"));

test("fitFactor shrinks to fit but never below 70%", () => {
  expect(fitFactor([500], 1000)).toEqual({ factor: 1, overflow: false });
  expect(fitFactor([1250], 1000)).toEqual({ factor: 0.8, overflow: false });
  expect(fitFactor([2000], 1000)).toEqual({ factor: 0.7, overflow: true });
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

test("matches the render_caption.py frame within tolerance", async () => {
  const p = params({ label: "UNNES UPDATE", lines: ["UNNES Perkuat Peran Pendidikan", "di Era Teknologi"], duration: 10.5 });
  const { canvas } = frame((ctx) => preset.draw(ctx, 2.6, p));
  const ours = await smallAlpha(canvas);
  const ref = await smallAlpha(readFileSync("referensi/caption-berita-t20.png"));
  const mad = ours.reduce((s, a, i) => s + Math.abs(a - ref[i]), 0) / ours.length;
  expect(mad).toBeLessThanOrEqual(6);
});

test("empty label and empty second line leave no gap or crash", () => {
  const { data } = frame((ctx) => preset.draw(ctx, 3, params({ label: "", lines: ["Satu", ""] })));
  expect(countAlpha(data, 145, 894, 1000, 944, (a) => a === 255)).toBeGreaterThan(0);
  expect(countAlpha(data, 145, 949, 1000, 994, (a) => a === 255)).toBe(0);
});

test("fit reports overflow only for text that cannot fit", () => {
  const ctx = frame(() => {}).canvas.getContext("2d") as never;
  expect(preset.fit(ctx, params({ lines: ["x".repeat(200)] }))).toEqual({ factor: 0.7, overflow: true });
  expect(preset.fit(ctx, params({ label: "A", lines: ["Pendek"] }))).toEqual({ factor: 1, overflow: false });
});

test("position right mirrors the bar to the right edge", () => {
  const { data } = frame((ctx) => preset.draw(ctx, 3, params({ position: "right" })));
  expect(countAlpha(data, 1800, 900, 1810, 990, (a) => a === 255)).toBeGreaterThan(0);
  expect(countAlpha(data, 110, 900, 120, 990, (a) => a === 255)).toBe(0);
});

test("background gradient is flat per row (no dithering noise that bloats ProRes files)", () => {
  const { data } = frame((ctx) => preset.draw(ctx, 3, params()));
  for (const y of [720, 800, 900, 1050]) {
    const row = new Set<string>();
    for (let x = 1000; x < 1900; x++) row.add(Array.from(data.slice((y * W + x) * 4, (y * W + x) * 4 + 4)).join());
    expect(row.size, `row ${y}`).toBe(1);
  }
});
