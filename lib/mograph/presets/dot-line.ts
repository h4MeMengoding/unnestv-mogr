// Box with a vertical accent line on its left, name and role beside it. Loop: a dot glides up and down the line.
// Anchor (x, y) = bottom-left of the box.
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { base, clipped, cycle, labelOf, line, loopEnv, makeFit, text, widest, type Row } from "./kit";

const H = 140;
const LINE_X = 30;
const LINE_W = 4;
const INSET = 26;
const DOT = 8;
const TEXT_X = 62;
const PAD_R = 36;
const NAME = 48;
const ROLE = 28;

const rows = (p: CaptionParams): Row[] => [
  { text: line(p), weight: 700, size: NAME },
  { text: labelOf(p), weight: 600, size: ROLE },
];
const fit = makeFit(rows, TEXT_X, PAD_R);

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const name = line(p);
  const role = labelOf(p);
  if (!name && !role) return;
  const d = p.duration;
  const s = p.scale;
  const a = inOut(t, d, 0, 0.6);
  if (a <= 0) return;
  const k = s * fit(ctx, p).factor;
  const W = (TEXT_X + PAD_R) * s + widest(ctx, p, k, rows(p));
  const h = H * s;
  const top = p.y - h;
  const w = W * a;

  ctx.fillStyle = p.background;
  ctx.fillRect(p.x, top, w, h);
  clipped(ctx, p.x, top, w, h, () => {
    const lx = p.x + LINE_X * s;
    const y0 = top + INSET * s;
    const len = h - 2 * INSET * s;
    const grow = inOut(t, d, 0.2, 0.6);
    ctx.fillStyle = p.accent;
    ctx.fillRect(lx, y0, LINE_W * s, len * grow);
    const dotA = inOut(t, d, 0.4, 0.5);
    if (dotA > 0) {
      // rests mid-line; the loop swings it between the ends
      const swing = (0.5 - 0.5 * Math.cos(2 * Math.PI * cycle(t, 2.2))) - 0.5;
      const dy = y0 + len * (0.5 + swing * loopEnv(t, d));
      ctx.globalAlpha = dotA;
      ctx.beginPath();
      ctx.arc(lx + (LINE_W / 2) * s, dy, DOT * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    const tx = p.x + TEXT_X * s;
    const nA = inOut(t, d, 0.2);
    const rA = inOut(t, d, 0.3);
    text(ctx, p, name, 700, NAME * k, tx - 24 * s * (1 - nA), top + 68 * s, "#ffffff", nA);
    text(ctx, p, role, 600, ROLE * k, tx - 24 * s * (1 - rA), top + 110 * s, p.accent, rA);
  });
}

export const dotLine: Preset = {
  id: "dot-line",
  name: "Dot Line",
  fields: { label: "Role", lines: ["Name"] },
  defaults: base("dot-line", { label: "Consectetur Adipiscing Elit", lines: ["Lorem Ipsum"], duration: 8 }),
  draw,
  fit,
};
