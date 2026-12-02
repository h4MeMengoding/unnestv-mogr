// Rounded pill with an accent dot and one line of text. Anchor (x, y) = bottom-left of the pill.
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { SAFE_RIGHT, fitFactor, pillPath, textWidth } from "./text";

const PILL_H = 72;
const TEXT = 36;
const DOT_R = 9;
const PAD_L = 34;
const GAP = 18;
const PAD_R = 34;
const TEXT_DX = PAD_L + DOT_R + GAP;

function fit(ctx: Ctx2D, p: CaptionParams) {
  const s = p.scale;
  return fitFactor([textWidth(ctx, p.font, 600, TEXT * s, p.lines[0]?.trim() ?? "")], SAFE_RIGHT - p.x - (TEXT_DX + PAD_R) * s);
}

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const d = p.duration;
  const s = p.scale;
  const text = p.lines[0]?.trim() ?? "";
  if (!text) return;
  const a = inOut(t, d, 0, 0.45);
  if (a <= 0) return;
  const k = s * fit(ctx, p).factor;
  const h = PILL_H * s;
  const top = p.y - h;
  const w = (TEXT_DX + PAD_R) * s + textWidth(ctx, p.font, 600, TEXT * k, text);

  ctx.save();
  // scale in from 90% around the left middle
  const sc = 0.9 + 0.1 * a;
  ctx.translate(p.x, p.y - h / 2);
  ctx.scale(sc, sc);
  ctx.translate(-p.x, -(p.y - h / 2));
  ctx.globalAlpha = a;
  ctx.fillStyle = p.background;
  pillPath(ctx, p.x, top, w, h);
  ctx.fill();
  ctx.fillStyle = p.accent;
  ctx.beginPath();
  ctx.arc(p.x + (PAD_L + DOT_R) * s, p.y - h / 2, DOT_R * s, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = a * inOut(t, d, 0.15);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  textWidth(ctx, p.font, 600, TEXT * k, text);
  ctx.fillText(text, p.x + TEXT_DX * s, p.y - h / 2);
  ctx.restore();
}

export const pillTag: Preset = {
  id: "pill-tag",
  name: "Pill Tag",
  description: "Rounded pill with a status dot and one short line.",
  fields: { lines: ["Text"] },
  defaults: {
    preset: "pill-tag",
    label: "",
    lines: ["Live from Semarang"],
    duration: 6,
    fps: 50,
    accent: "#EF4444",
    background: "#111827",
    font: "montserrat",
    scale: 1,
    x: 96,
    y: 984,
  },
  draw,
  fit,
};
