// Compact badge for a top corner: accent top edge, small label, one line. Anchor (x, y) = TOP-left of the box.
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { SAFE_RIGHT, fitFactor, textWidth } from "./text";

const EDGE = 4;
const PAD = 18;
const LABEL = 22;
const TEXT = 30;

function fit(ctx: Ctx2D, p: CaptionParams) {
  const s = p.scale;
  return fitFactor(
    [textWidth(ctx, p.font, 700, LABEL * s, p.label.trim()), textWidth(ctx, p.font, 600, TEXT * s, p.lines[0]?.trim() ?? "")],
    SAFE_RIGHT - p.x - 2 * PAD * s,
  );
}

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const d = p.duration;
  const s = p.scale;
  const label = p.label.trim();
  const text = p.lines[0]?.trim() ?? "";
  if (!label && !text) return;
  const a = inOut(t, d, 0, 0.45);
  if (a <= 0) return;
  const k = s * fit(ctx, p).factor;
  const w = Math.max(textWidth(ctx, p.font, 700, LABEL * k, label), textWidth(ctx, p.font, 600, TEXT * k, text)) + 2 * PAD * s;
  const rows = [
    label && { text: label, weight: 700 as const, size: LABEL, color: p.accent, h: 30 },
    text && { text, weight: 600 as const, size: TEXT, color: "#ffffff", h: 36 },
  ].filter((r) => !!r);
  const h = (EDGE + 16 + rows.reduce((sum, r) => sum + r.h, 0) + 14) * s;
  const top = p.y - 20 * s * (1 - a); // drops in from above

  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = p.background;
  ctx.fillRect(p.x, top, Math.max(w, 160 * s), h);
  ctx.fillStyle = p.accent;
  ctx.fillRect(p.x, top, Math.max(w, 160 * s), EDGE * s);
  ctx.globalAlpha = a * inOut(t, d, 0.15);
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  let y = top + (EDGE + 16) * s;
  for (const r of rows) {
    ctx.fillStyle = r.color;
    textWidth(ctx, p.font, r.weight, r.size * k, r.text);
    ctx.fillText(r.text, p.x + PAD * s, y);
    y += r.h * s;
  }
  ctx.restore();
}

export const cornerBadge: Preset = {
  id: "corner-badge",
  name: "Corner Badge",
  description: "Compact top-corner badge with a label and one line, for live or channel tags.",
  fields: { label: "Label", lines: ["Text"] },
  defaults: {
    preset: "corner-badge",
    label: "LIVE",
    lines: ["UNNES TV"],
    duration: 6,
    fps: 50,
    accent: "#EF4444",
    background: "#111827",
    font: "montserrat",
    scale: 1,
    x: 96,
    y: 72,
  },
  draw,
  fit,
};
