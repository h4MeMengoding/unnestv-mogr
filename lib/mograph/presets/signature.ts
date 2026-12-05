// Box with the name over an accent underline that draws itself, role below. Loop: a white glint runs along the underline.
// Anchor (x, y) = bottom-left of the box.
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { base, clipped, cycle, labelOf, line, loopEnv, makeFit, text, widest, type Row } from "./kit";
import { textWidth } from "./text";

const H = 146;
const PAD = 34;
const NAME = 54;
const ROLE = 28;
const UL = 6;

const rows = (p: CaptionParams): Row[] => [
  { text: line(p), weight: 700, size: NAME },
  { text: labelOf(p), weight: 600, size: ROLE },
];
const fit = makeFit(rows, PAD, PAD);

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const name = line(p);
  const role = labelOf(p);
  if (!name && !role) return;
  const d = p.duration;
  const s = p.scale;
  const a = inOut(t, d, 0, 0.6);
  if (a <= 0) return;
  const k = s * fit(ctx, p).factor;
  const W = widest(ctx, p, k, rows(p)) + 2 * PAD * s;
  const h = H * s;
  const top = p.y - h;
  const w = W * a;
  const tx = p.x + PAD * s;

  ctx.fillStyle = p.background;
  ctx.fillRect(p.x, top, w, h);
  clipped(ctx, p.x, top, w, h, () => {
    const nA = inOut(t, d, 0.15);
    text(ctx, p, name, 700, NAME * k, tx - 24 * s * (1 - nA), top + 74 * s, "#ffffff", nA);
    const ulY = top + 92 * s;
    const nameW = name ? textWidth(ctx, p.font, 700, NAME * k, name) : 0;
    const ul = inOut(t, d, 0.35, 0.7);
    if (nameW > 0 && ul > 0) {
      ctx.fillStyle = p.accent;
      ctx.fillRect(tx, ulY, nameW * ul, UL * s);
      const env = loopEnv(t, d, 1.1);
      if (env > 0) {
        const seg = 70 * s;
        const gx = tx - seg + (nameW + seg) * cycle(t, 2.6);
        clipped(ctx, tx, ulY, nameW * ul, UL * s, () => {
          ctx.globalAlpha = env * 0.9;
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(gx, ulY, seg, UL * s);
          ctx.globalAlpha = 1;
        });
      }
    }
    text(ctx, p, role, 600, ROLE * k, tx, top + 128 * s, p.accent, inOut(t, d, 0.45));
  });
}

export const signature: Preset = {
  id: "signature",
  name: "Signature",
  fields: { label: "Role", lines: ["Name"] },
  defaults: base("signature", { label: "Sed Do Eiusmod Tempor", lines: ["Lorem Ipsum Dolor"], duration: 8 }),
  draw,
  fit,
};
