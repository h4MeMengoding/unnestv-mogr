// Box framed by four accent corner brackets that fly in. Loop: the brackets breathe inward and back.
// Anchor (x, y) = bottom-left of the bottom-left bracket.
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { base, cycle, labelOf, line, loopEnv, makeFit, text, widest, type Row } from "./kit";

const H = 140;
const PAD = 40;
const NAME = 50;
const ROLE = 28;
const ARM = 30;
const TH = 6;
const GAP = 14;

const rows = (p: CaptionParams): Row[] => [
  { text: line(p), weight: 700, size: NAME },
  { text: labelOf(p), weight: 600, size: ROLE },
];
const fit = makeFit(rows, GAP + PAD, PAD + GAP);

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const name = line(p);
  const role = labelOf(p);
  if (!name && !role) return;
  const d = p.duration;
  const s = p.scale;
  const br = inOut(t, d, 0, 0.7);
  if (br <= 0) return;
  const k = s * fit(ctx, p).factor;
  const w = widest(ctx, p, k, rows(p)) + 2 * PAD * s;
  const h = H * s;
  const g = GAP * s;
  const bx = p.x + g;
  const by = p.y - g - h;

  const boxA = inOut(t, d, 0.1, 0.6);
  if (boxA > 0) {
    ctx.globalAlpha = boxA;
    ctx.fillStyle = p.background;
    ctx.fillRect(bx, by, w, h);
    ctx.globalAlpha = 1;
    text(ctx, p, name, 700, NAME * k, bx + PAD * s, by + 66 * s, "#ffffff", boxA * inOut(t, d, 0.2));
    text(ctx, p, role, 600, ROLE * k, bx + PAD * s, by + 112 * s, p.accent, boxA * inOut(t, d, 0.3));
  }

  // breathing only pulls the brackets inward, so their rest position is the outermost edge
  const breathe = 5 * s * loopEnv(t, d) * (1 - Math.cos(2 * Math.PI * cycle(t, 1.8))) / 2;
  const out = 60 * s * (1 - br) - breathe;
  const arm = ARM * s;
  const th = TH * s;
  const L = bx - g - out;
  const R = bx + w + g + out;
  const T = by - g - out;
  const B = by + h + g + out;
  ctx.globalAlpha = br;
  ctx.fillStyle = p.accent;
  for (const [cx, sx] of [[L, 1], [R, -1]] as const)
    for (const [cy, sy] of [[T, 1], [B, -1]] as const) {
      ctx.fillRect(sx > 0 ? cx : cx - arm, sy > 0 ? cy : cy - th, arm, th);
      ctx.fillRect(sx > 0 ? cx : cx - th, sy > 0 ? cy : cy - arm, th, arm);
    }
  ctx.globalAlpha = 1;
}

export const brackets: Preset = {
  id: "brackets",
  name: "Brackets",
  fields: { label: "Role", lines: ["Name"] },
  defaults: base("brackets", { label: "Consectetur", lines: ["Lorem Ipsum Dolor Sit"], duration: 8 }),
  draw,
  fit,
};
