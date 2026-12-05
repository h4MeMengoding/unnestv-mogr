// Rounded box with five accent level bars beside the name and role. Loop: the bars bounce like an audio meter.
// Anchor (x, y) = bottom-left of the box.
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { base, labelOf, line, loopEnv, makeFit, rrect, text, widest, type Row } from "./kit";

const H = 120;
const PAD_L = 30;
const BAR_W = 8;
const BAR_GAP = 7;
const BARS = 5;
const BARS_W = BARS * BAR_W + (BARS - 1) * BAR_GAP;
const TEXT_X = PAD_L + BARS_W + 26;
const PAD_R = 34;
const NAME = 42;
const ROLE = 26;
const MIN_H = 12;
const MAX_H = 56;
const FREQ = [1.3, 1.9, 1.1, 2.4, 1.6];
const PHASE = [0, 1.7, 3.1, 0.8, 2.4];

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
  const a = inOut(t, d, 0, 0.5);
  if (a <= 0) return;
  const k = s * fit(ctx, p).factor;
  const w = (TEXT_X + PAD_R) * s + widest(ctx, p, k, rows(p));
  const h = H * s;
  const top = p.y - h;
  const mid = top + h / 2;

  ctx.save();
  const sc = 0.9 + 0.1 * a;
  ctx.translate(p.x, mid);
  ctx.scale(sc, sc);
  ctx.translate(-p.x, -mid);
  ctx.globalAlpha = a;
  ctx.fillStyle = p.background;
  rrect(ctx, p.x, top, w, h, 18 * s);
  ctx.fill();

  const env = loopEnv(t, d, 0.7);
  ctx.globalAlpha = a * inOut(t, d, 0.2);
  ctx.fillStyle = p.accent;
  for (let i = 0; i < BARS; i++) {
    const f = FREQ[i];
    const level = 0.5 + 0.3 * Math.sin(2 * Math.PI * f * t + PHASE[i]) + 0.2 * Math.sin(2 * Math.PI * 2.3 * f * t + 2 * PHASE[i]);
    const lv = 0.35 + env * (level - 0.35); // bars rest at a third while the box enters and leaves
    const bh = (MIN_H + (MAX_H - MIN_H) * lv) * s;
    rrect(ctx, p.x + (PAD_L + i * (BAR_W + BAR_GAP)) * s, mid - bh / 2, BAR_W * s, bh, (BAR_W / 2) * s);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const nA = inOut(t, d, 0.25);
  const rA = inOut(t, d, 0.35);
  text(ctx, p, name, 700, NAME * k, p.x + TEXT_X * s - 20 * s * (1 - nA), mid - 6 * s, "#ffffff", a * nA);
  text(ctx, p, role, 600, ROLE * k, p.x + TEXT_X * s - 20 * s * (1 - rA), mid + 32 * s, p.accent, a * rA);
  ctx.restore();
}

export const equalizer: Preset = {
  id: "equalizer",
  name: "Equalizer",
  fields: { label: "Role", lines: ["Name"] },
  defaults: base("equalizer", { label: "Consectetur Adipiscing Elit", lines: ["Lorem Ipsum"], duration: 8 }),
  draw,
  fit,
};
