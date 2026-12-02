// Port of referensi/render_caption.py (design C). Anchor (x, y) = bottom-left of the accent bar.
import { clamp01, easeInOutCubic, smoothOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { SAFE_RIGHT, ascent, fitFactor, fontString } from "./text";

const W = 1920;
const H = 1080;
const BAR_W = 10;
const BAR_H = 141;
const TEXT_DX = 35;
const LABEL = { size: 26, top: 857 - 998 };
const LINE = { size: 44, top: 894 - 998, step: 55 };
const GRADIENT = { top: 700, bottom: H - 1, alpha: 220 / 255 };

interface Part {
  text: string;
  weight: 700 | 600;
  size: number;
  top: number;
  color: string;
}

function parts(p: CaptionParams): Part[] {
  const out: Part[] = [];
  if (p.label.trim()) out.push({ text: p.label, weight: 700, size: LABEL.size, top: LABEL.top, color: p.accent });
  p.lines
    .filter((l) => l.trim())
    .forEach((text, k) => out.push({ text, weight: 600, size: LINE.size, top: LINE.top + LINE.step * k, color: "#ffffff" }));
  return out;
}

function fit(ctx: Ctx2D, p: CaptionParams) {
  const widths = parts(p).map((part) => {
    ctx.font = fontString(p.font, part.weight, part.size * p.scale);
    return ctx.measureText(part.text).width;
  });
  return fitFactor(widths, SAFE_RIGHT - p.x - TEXT_DX * p.scale);
}

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const d = p.duration;
  const leave = easeInOutCubic(clamp01((d - t) / 0.5));

  const gA = easeInOutCubic(clamp01(t / 0.7)) * leave;
  if (gA > 0) {
    // one flat row at a time: canvas gradients are dithered, and that noise bloats ProRes files several times over.
    // Alpha goes through globalAlpha because rgba() strings are rounded to 8 bits even on a float16 canvas.
    ctx.fillStyle = p.background;
    for (let y = GRADIENT.top; y <= GRADIENT.bottom; y++) {
      ctx.globalAlpha = (GRADIENT.alpha * gA * (y - GRADIENT.top)) / (GRADIENT.bottom - GRADIENT.top);
      ctx.fillRect(0, y, W, 1);
    }
    ctx.globalAlpha = 1;
  }

  const s = p.scale;
  const anchorY = p.y;
  const barX = p.x;

  const barH = BAR_H * s * smoothOut(clamp01(t / 0.7)) * leave;
  if (barH > 0) {
    ctx.fillStyle = p.accent;
    ctx.fillRect(barX, anchorY - barH, BAR_W * s, barH);
  }

  const list = parts(p);
  if (!list.length) return;
  const { factor } = fit(ctx, p);
  const textX = p.x + TEXT_DX * s;

  ctx.save();
  ctx.beginPath();
  // text slides out from behind the bar
  ctx.rect(barX + BAR_W * s, 0, W, H);
  ctx.clip();
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const n = list.length;
  list.forEach((part, i) => {
    const pIn = smoothOut(clamp01((t - 0.12 - 0.09 * i) / 0.75));
    const pOut = easeInOutCubic(clamp01((d - t - 0.03 * (n - 1 - i)) / 0.4));
    const a = pIn * pOut;
    if (a <= 0) return;
    const dx = (-60 * (1 - pIn) - 30 * (1 - pOut)) * s;
    ctx.font = fontString(p.font, part.weight, part.size * s * factor);
    ctx.globalAlpha = a;
    ctx.fillStyle = part.color;
    ctx.fillText(part.text, textX + dx, anchorY + part.top * s + ascent(ctx, part.text));
  });
  ctx.restore();
}

export const captionBerita: Preset = {
  id: "caption-berita",
  name: "Caption Berita",
  description: "News caption: accent bar, label and two lines over a soft bottom gradient.",
  fields: { label: "Label", lines: ["Line 1", "Line 2"] },
  defaults: {
    preset: "caption-berita",
    label: "NEWS UPDATE",
    lines: ["Caption headline, line one", "and line two"],
    duration: 8,
    fps: 50,
    accent: "#FAB400",
    background: "#000A1E",
    font: "montserrat",
    scale: 1,
    x: 110,
    y: 998,
  },
  draw,
  fit,
};
