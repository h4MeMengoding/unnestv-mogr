// Accent disc with the name's initials, ringed by a dashed circle, then a box with name and role.
// Loop: the dashed ring turns slowly. Anchor (x, y) = bottom-left of the ring's bounding square.
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { base, clipped, labelOf, line, makeFit, rrect, text, widest, type Row } from "./kit";
import { inkOn, textWidth } from "./text";

const R = 56;
const RING = 12;
const RING_W = 3;
const BOX_H = 100;
const NAME = 40;
const ROLE = 24;
const PAD = 28;
const TEXT_DX = R + RING + 14; // text starts this far right of the disc centre

const rows = (p: CaptionParams): Row[] => [
  { text: line(p), weight: 700, size: NAME },
  { text: labelOf(p), weight: 600, size: ROLE },
];
const outer = R + RING + RING_W / 2;
const fit = makeFit(rows, outer + TEXT_DX, PAD);

/** First letters of the first two words that start with a letter or digit, e.g. "Sandy Arief" → "SA". */
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^[\p{L}\p{N}]/u.test(w))
    .slice(0, 2)
    .map((w) => [...w][0].toUpperCase())
    .join("");

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const name = line(p);
  const role = labelOf(p);
  if (!name && !role) return;
  const d = p.duration;
  const s = p.scale;
  const c = inOut(t, d, 0, 0.6);
  if (c <= 0) return;
  const k = s * fit(ctx, p).factor;
  const cx = p.x + outer * s;
  const cy = p.y - outer * s;

  const b = inOut(t, d, 0.25, 0.7);
  if (b > 0) {
    const bh = BOX_H * s;
    const W = (TEXT_DX + PAD) * s + widest(ctx, p, k, rows(p));
    const w = W * b;
    ctx.fillStyle = p.background;
    rrect(ctx, cx, cy - bh / 2, w, bh, 14 * s);
    ctx.fill();
    clipped(ctx, cx, cy - bh / 2, w, bh, () => {
      const tx = cx + TEXT_DX * s - 24 * s * (1 - b);
      text(ctx, p, name, 700, NAME * k, tx, cy - 4 * s, "#ffffff");
      text(ctx, p, role, 600, ROLE * k, tx, cy + 32 * s, p.accent);
    });
  }

  ctx.fillStyle = p.accent;
  ctx.beginPath();
  ctx.arc(cx, cy, R * s * c, 0, Math.PI * 2);
  ctx.fill();
  const ini = initials(name);
  if (ini) {
    ctx.save();
    ctx.globalAlpha = inOut(t, d, 0.2, 0.5);
    textWidth(ctx, p.font, 800, 40 * s, ini);
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = inkOn(p.accent);
    ctx.fillText(ini, cx, cy + 14 * s);
    ctx.restore();
  }
  const ring = inOut(t, d, 0.2, 0.8);
  if (ring > 0) {
    const start = -Math.PI / 2 + 0.6 * t;
    ctx.save();
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = RING_W * s;
    ctx.setLineDash([10 * s, 8 * s]);
    ctx.beginPath();
    ctx.arc(cx, cy, (R + RING) * s, start, start + Math.PI * 2 * ring);
    ctx.stroke();
    ctx.restore();
  }
}

export const circleBadge: Preset = {
  id: "circle-badge",
  name: "Circle Badge",
  fields: { label: "Role", lines: ["Name"] },
  defaults: base("circle-badge", { label: "Consectetur Adipiscing", lines: ["Lorem Ipsum"], duration: 8 }),
  draw,
  fit,
};
