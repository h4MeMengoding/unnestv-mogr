import { FONTS } from "../fonts";
import type { FontId, Weight } from "../types";
import type { Ctx2D } from ".";

export const MIN_FIT = 0.7;

/** Shrink factor so the widest text fits maxWidth, floored at 70%. */
export function fitFactor(widths: number[], maxWidth: number): { factor: number; overflow: boolean } {
  const widest = Math.max(0, ...widths);
  const factor = widest > maxWidth ? Math.max(MIN_FIT, maxWidth / widest) : 1;
  return { factor, overflow: widest * factor > maxWidth };
}

export const fontString = (font: FontId, weight: Weight, size: number) => `${weight} ${size}px "${FONTS[font].family}"`;

/** Distance from the top of the em box to the baseline, like Pillow's default "la" anchor. */
export function ascent(ctx: Ctx2D, text: string) {
  const m = ctx.measureText(text);
  return m.fontBoundingBoxAscent || m.actualBoundingBoxAscent;
}

export function hexToRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
}
