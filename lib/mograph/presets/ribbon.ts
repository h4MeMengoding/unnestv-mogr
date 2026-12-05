// Two slanted ribbons (name on the background colour, role on the accent) slide in from the left with an accent sliver.
// Anchor (x, y) = bottom-left corner of the role ribbon.
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { base, capBase, labelOf, line, makeFit, text, type Row } from "./kit";
import { inkOn, textWidth } from "./text";

const SLANT = 0.35; // horizontal shift per pixel of height
const NAME_H = 78;
const ROLE_H = 50;
const GAP = 6;
const NAME = 42;
const ROLE = 26;
const PAD = 30;
const SLIVER = 14;

const rows = (p: CaptionParams): Row[] => [
  { text: line(p), weight: 700, size: NAME },
  { text: labelOf(p), weight: 700, size: ROLE },
];
// the name ribbon starts furthest right: role height + gap of slant, plus the sliver
const fit = makeFit(rows, SLANT * (ROLE_H + GAP + NAME_H) + SLIVER + PAD, PAD);

function slanted(ctx: Ctx2D, x: number, bottom: number, w: number, h: number) {
  ctx.beginPath();
  ctx.moveTo(x, bottom);
  ctx.lineTo(x + w, bottom);
  ctx.lineTo(x + w + SLANT * h, bottom - h);
  ctx.lineTo(x + SLANT * h, bottom - h);
  ctx.closePath();
}

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const name = line(p);
  const role = labelOf(p);
  if (!name && !role) return;
  const d = p.duration;
  const s = p.scale;
  const k = s * fit(ctx, p).factor;
  const roleH = ROLE_H * s;
  const nameH = NAME_H * s;

  const rA = inOut(t, d, 0.15, 0.6);
  if (role && rA > 0) {
    const w = textWidth(ctx, p.font, 700, ROLE * k, role) + 2 * PAD * s;
    const x = p.x - 120 * s * (1 - rA);
    ctx.globalAlpha = rA;
    ctx.fillStyle = p.accent;
    slanted(ctx, x, p.y, w, roleH);
    ctx.fill();
    ctx.globalAlpha = 1;
    text(ctx, p, role, 700, ROLE * k, x + SLANT * roleH * 0.5 + PAD * s, capBase(p.y - roleH / 2, ROLE * k), inkOn(p.accent), rA);
  }
  const nA = inOut(t, d, 0, 0.6);
  if (name && nA > 0) {
    const bottom = p.y - roleH - GAP * s;
    const x0 = p.x + SLANT * (roleH + GAP * s) - 120 * s * (1 - nA);
    const w = textWidth(ctx, p.font, 700, NAME * k, name) + (SLIVER + 2 * PAD) * s;
    ctx.globalAlpha = nA;
    ctx.fillStyle = p.background;
    slanted(ctx, x0, bottom, w, nameH);
    ctx.fill();
    ctx.fillStyle = p.accent;
    slanted(ctx, x0, bottom, SLIVER * s, nameH);
    ctx.fill();
    ctx.globalAlpha = 1;
    text(ctx, p, name, 700, NAME * k, x0 + SLANT * nameH * 0.5 + (SLIVER + PAD) * s, capBase(bottom - nameH / 2, NAME * k), "#ffffff", nA);
  }
}

export const ribbon: Preset = {
  id: "ribbon",
  name: "Ribbon",
  fields: { label: "Role", lines: ["Name"] },
  defaults: base("ribbon", { label: "Sed Do Eiusmod Tempor", lines: ["Lorem Ipsum"] }),
  draw,
  fit,
};
