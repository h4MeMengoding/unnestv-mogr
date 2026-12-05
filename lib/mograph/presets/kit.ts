// Small shared pieces for the designs: text rows, shapes, loop timing and default params.
// Rules every design follows (see CLAUDE.md): partial transparency only through globalAlpha, flat fills only (no canvas
// gradients), nothing drawn at t = 0 or t = duration, and the same picture for the same t.
import { clamp01, inOut } from "../easing";
import { UNNES } from "../palettes";
import type { CaptionParams, PresetId, Weight } from "../types";
import type { Ctx2D } from ".";
import { SAFE_RIGHT, fitFactor, textWidth } from "./text";

export const line = (p: CaptionParams, i = 0) => p.lines[i]?.trim() ?? "";
export const labelOf = (p: CaptionParams) => p.label.trim();

export interface Row {
  text: string;
  weight: Weight;
  size: number;
}

/**
 * fit() for designs whose text starts `indent` px right of x and needs `after` px of shape past its end
 * (both unscaled). Text shrinks together until the widest row fits the title-safe right edge.
 */
export function makeFit(rows: (p: CaptionParams) => Row[], indent = 0, after = 0) {
  return (ctx: Ctx2D, p: CaptionParams) => {
    const s = p.scale;
    const widths = rows(p).map((r) => textWidth(ctx, p.font, r.weight, r.size * s, r.text));
    return fitFactor(widths, SAFE_RIGHT - p.x - (indent + after) * s);
  };
}

/** Widest of the rows at text scale k. Leaves ctx.font set to the last row. */
export const widest = (ctx: Ctx2D, p: CaptionParams, k: number, rows: Row[]) =>
  Math.max(0, ...rows.map((r) => textWidth(ctx, p.font, r.weight, r.size * k, r.text)));

/** Baseline that puts capital letters visually centred on `mid` (Montserrat-like cap height ≈ 0.7 em). */
export const capBase = (mid: number, size: number) => mid + 0.35 * size;

/** Left-aligned text at `alpha` × the current globalAlpha. */
export function text(ctx: Ctx2D, p: CaptionParams, str: string, weight: Weight, size: number, x: number, base: number, color: string, alpha = 1) {
  if (!str || alpha <= 0) return;
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * alpha;
  textWidth(ctx, p.font, weight, size, str);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = color;
  ctx.fillText(str, x, base);
  ctx.globalAlpha = prev;
}

/** Rounded-rectangle path (arcTo, so it works on every canvas). */
export function rrect(ctx: Ctx2D, x: number, y: number, w: number, h: number, r: number) {
  const q = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + q, y);
  ctx.arcTo(x + w, y, x + w, y + h, q);
  ctx.arcTo(x + w, y + h, x, y + h, q);
  ctx.arcTo(x, y + h, x, y, q);
  ctx.arcTo(x, y, x + w, y, q);
  ctx.closePath();
}

/** Run `paint` clipped to a rectangle. */
export function clipped(ctx: Ctx2D, x: number, y: number, w: number, h: number, paint: () => void) {
  if (w <= 0 || h <= 0) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  paint();
  ctx.restore();
}

/** Phase 0→1 that repeats every `period` seconds. */
export const cycle = (t: number, period: number) => (((t / period) % 1) + 1) % 1;

/**
 * Strength of a mid-clip loop: 0 until the entrance has settled, 1 through the hold, 0 again before the exit starts.
 * Loops are multiplied by it, so they fade in and out instead of popping.
 */
export const loopEnv = (t: number, d: number, settle = 0.9) => inOut(t, d, settle, 0.5);

/** 0→1 over the hold, between the end of the entrance and the start of the exit. */
export const holdProgress = (t: number, d: number, enter = 1, leave = 1) => clamp01((t - enter) / Math.max(0.01, d - enter - leave));

/** Params shared by the newer designs: UNNES colours, Montserrat, bottom-left on Premiere's title-safe corner. */
export function base(id: PresetId, over: Partial<CaptionParams> & Pick<CaptionParams, "lines">): CaptionParams {
  return {
    preset: id,
    label: "",
    duration: 6,
    fps: 50,
    accent: UNNES.gold,
    background: UNNES.navy,
    font: "montserrat",
    scale: 1,
    x: 192,
    y: 972,
    ...over,
  };
}

/** Title-safe top edge, the default y of designs anchored at their top-left. */
export const SAFE_TOP = 108;
