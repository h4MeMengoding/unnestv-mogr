import { FONTS } from "../fonts";
import type { FontId, Weight } from "../types";
import type { Ctx2D } from ".";

export const MIN_FIT = 0.7;

/** Title-safe right edge (5% of 1920): text never runs past it before shrinking. */
export const SAFE_RIGHT = 1920 - 96;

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

/** Width of `text` at the given weight and size; also leaves ctx.font set to it. */
export function textWidth(ctx: Ctx2D, font: FontId, weight: Weight, size: number, text: string) {
  ctx.font = fontString(font, weight, size);
  return text ? ctx.measureText(text).width : 0;
}

export function pillPath(ctx: Ctx2D, x: number, y: number, w: number, h: number) {
  const r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(x + r, y + h);
  ctx.arc(x + r, y + r, r, Math.PI / 2, (3 * Math.PI) / 2);
  ctx.closePath();
}

/** Dark or white text, whichever reads better on `hex` (WCAG relative luminance). */
export function inkOn(hex: string) {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // contrast vs white (1.05 / (l + 0.05)) beats contrast vs #111111 above this luminance split
  return l > 0.179 ? "#111111" : "#ffffff";
}
