// Rounded card with an accent edge, name and role. Loop: a soft light band sweeps across the card.
// Anchor (x, y) = bottom-left of the card.
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { base, cycle, labelOf, line, loopEnv, makeFit, rrect, text, widest, type Row } from "./kit";

const H = 150;
const EDGE = 10;
const PAD_L = 34;
const PAD_R = 44;
const NAME = 52;
const ROLE = 30;

const rows = (p: CaptionParams): Row[] => [
  { text: line(p), weight: 700, size: NAME },
  { text: labelOf(p), weight: 600, size: ROLE },
];
const fit = makeFit(rows, EDGE + PAD_L, PAD_R);

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const name = line(p);
  const role = labelOf(p);
  if (!name && !role) return;
  const d = p.duration;
  const s = p.scale;
  const a = inOut(t, d, 0, 0.6);
  if (a <= 0) return;
  const k = s * fit(ctx, p).factor;
  const w = (EDGE + PAD_L + PAD_R) * s + widest(ctx, p, k, rows(p));
  const h = H * s;
  const top = p.y - h + 24 * s * (1 - a);

  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = p.background;
  rrect(ctx, p.x, top, w, h, 16 * s);
  ctx.fill();
  // everything until the text stays inside the card's rounded shape
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = p.accent;
  ctx.fillRect(p.x, top, EDGE * s, h);
  const env = loopEnv(t, d);
  const ph = cycle(t - 1, 3.2);
  if (env > 0 && ph < 0.45) {
    const u = ph / 0.45;
    const bw = 150 * s;
    const lean = h * 0.4;
    const bx = p.x - bw - lean + (w + bw + 2 * lean) * u;
    ctx.globalAlpha = a * env * 0.16 * Math.sin(Math.PI * u);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(bx + lean, top);
    ctx.lineTo(bx + lean + bw, top);
    ctx.lineTo(bx + bw, top + h);
    ctx.lineTo(bx, top + h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  const tx = p.x + (EDGE + PAD_L) * s;
  const nA = inOut(t, d, 0.15);
  const rA = inOut(t, d, 0.25);
  text(ctx, p, name, 700, NAME * k, tx - 30 * s * (1 - nA), top + 72 * s, "#ffffff", a * nA);
  text(ctx, p, role, 600, ROLE * k, tx - 30 * s * (1 - rA), top + 118 * s, p.accent, a * rA);
  ctx.restore();
}

export const cardShimmer: Preset = {
  id: "card-shimmer",
  name: "Card Shimmer",
  fields: { label: "Role", lines: ["Name"] },
  defaults: base("card-shimmer", { label: "Consectetur Adipiscing", lines: ["Lorem Ipsum Dolor Sit"], duration: 8 }),
  draw,
  fit,
};
