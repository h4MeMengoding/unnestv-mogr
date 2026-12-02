// Small accent tag box next to a place box, sliding in staggered. Anchor (x, y) = bottom-left of the boxes.
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { SAFE_RIGHT, fitFactor, textWidth } from "./text";

const BOX_H = 60;
const TAG = { size: 28, pad: 20 };
const PLACE = { size: 32, pad: 24 };

function fit(ctx: Ctx2D, p: CaptionParams) {
  const s = p.scale;
  const w = textWidth(ctx, p.font, 700, TAG.size * s, p.label.trim()) + textWidth(ctx, p.font, 600, PLACE.size * s, p.lines[0]?.trim() ?? "");
  return fitFactor([w], SAFE_RIGHT - p.x - 2 * (TAG.pad + PLACE.pad) * s);
}

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const d = p.duration;
  const s = p.scale;
  const label = p.label.trim();
  const place = p.lines[0]?.trim() ?? "";
  if (!label && !place) return;
  const k = s * fit(ctx, p).factor;
  const h = BOX_H * s;
  const top = p.y - h;
  const mid = p.y - h / 2;
  const boxes = [
    { text: label, weight: 700 as const, spec: TAG, fill: p.accent, ink: "#111111", x: p.x, box: 0, txt: 0.25 },
    { text: place, weight: 600 as const, spec: PLACE, fill: p.background, ink: "#ffffff", x: 0, box: 0.12, txt: 0.35 },
  ];
  boxes[1].x = p.x + (label ? textWidth(ctx, p.font, 700, TAG.size * k, label) + 2 * TAG.pad * s : 0);

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  for (const b of boxes) {
    if (!b.text) continue;
    const w = textWidth(ctx, p.font, b.weight, b.spec.size * k, b.text) + 2 * b.spec.pad * s;
    const vis = w * inOut(t, d, b.box, 0.45);
    if (vis <= 0) continue;
    ctx.fillStyle = b.fill;
    ctx.fillRect(b.x, top, vis, h);
    const a = inOut(t, d, b.txt);
    if (a <= 0) continue;
    ctx.save();
    ctx.beginPath();
    ctx.rect(b.x, top, vis, h);
    ctx.clip();
    ctx.globalAlpha = a;
    ctx.fillStyle = b.ink;
    ctx.fillText(b.text, b.x + b.spec.pad * s - 16 * s * (1 - a), mid);
    ctx.restore();
  }
}

export const locationTag: Preset = {
  id: "location-tag",
  name: "Location Tag",
  description: "Accent tag box and a place box that slide in one after the other.",
  fields: { label: "Tag", lines: ["Place"] },
  defaults: {
    preset: "location-tag",
    label: "LOCATION",
    lines: ["Semarang, Central Java"],
    duration: 6,
    fps: 50,
    accent: "#FAB400",
    background: "#0A3472",
    font: "montserrat",
    scale: 1,
    x: 96,
    y: 980,
  },
  draw,
  fit,
};
