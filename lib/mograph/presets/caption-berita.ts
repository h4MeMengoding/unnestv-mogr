// Port of referensi/render_caption.py (design C). Offsets are relative to the bar's bottom-left anchor.
import { clamp01, easeInOutCubic, easeOutQuart } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { ascent, fitFactor, fontString, hexToRgb } from "./text";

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
  return fitFactor(widths, W - 2 * p.margin - TEXT_DX * p.scale);
}

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const d = p.duration;
  const leave = easeInOutCubic(clamp01((d - t) / 0.5));

  const gA = easeInOutCubic(clamp01(t / 0.7)) * leave;
  if (gA > 0) {
    const [r, g, b] = hexToRgb(p.background);
    // one flat row at a time: canvas gradients are dithered, and that noise bloats ProRes files several times over
    for (let y = GRADIENT.top; y <= GRADIENT.bottom; y++) {
      const a = (GRADIENT.alpha * gA * (y - GRADIENT.top)) / (GRADIENT.bottom - GRADIENT.top);
      ctx.fillStyle = `rgba(${r},${g},${b},${a})`;
      ctx.fillRect(0, y, W, 1);
    }
  }

  const s = p.scale;
  const right = p.position === "right";
  const center = p.position === "center";
  const anchorY = H - (p.margin - 28);
  const barX = right ? W - p.margin - BAR_W * s : p.margin;

  const barH = BAR_H * s * easeOutQuart(clamp01(t / 0.55)) * leave;
  if (!center && barH > 0) {
    ctx.fillStyle = p.accent;
    ctx.fillRect(barX, anchorY - barH, BAR_W * s, barH);
  }

  const list = parts(p);
  if (!list.length) return;
  const { factor } = fit(ctx, p);
  const textX = center ? W / 2 : right ? W - p.margin - TEXT_DX * s : p.margin + TEXT_DX * s;

  ctx.save();
  if (!center) {
    ctx.beginPath();
    // text slides out from behind the bar
    if (right) ctx.rect(0, 0, barX, H);
    else ctx.rect(barX + BAR_W * s, 0, W, H);
    ctx.clip();
  }
  ctx.textAlign = center ? "center" : right ? "right" : "left";
  ctx.textBaseline = "alphabetic";
  const n = list.length;
  list.forEach((part, i) => {
    const pIn = easeOutQuart(clamp01((t - 0.12 - 0.09 * i) / 0.6));
    const pOut = easeInOutCubic(clamp01((d - t - 0.03 * (n - 1 - i)) / 0.4));
    const a = pIn * pOut;
    if (a <= 0) return;
    const dx = (-60 * (1 - pIn) - 30 * (1 - pOut)) * s * (right ? -1 : 1);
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
  defaults: {
    preset: "caption-berita",
    label: "UNNES UPDATE",
    lines: ["Judul caption baris satu", "baris dua"],
    duration: 8,
    fps: 50,
    accent: "#FAB400",
    background: "#000A1E",
    font: "montserrat",
    position: "left",
    scale: 1,
    margin: 110,
  },
  draw,
  fit,
};
