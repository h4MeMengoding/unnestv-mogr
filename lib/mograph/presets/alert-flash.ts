// Headline box that wipes in, with an accent label box rising from behind it. Loop: the label box flashes.
// Anchor (x, y) = bottom-left of the headline box.
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { base, capBase, clipped, cycle, labelOf, line, loopEnv, makeFit, text, type Row } from "./kit";
import { inkOn, textWidth } from "./text";

const LABEL_H = 46;
const HEAD_H = 80;
const LABEL = 24;
const HEAD = 40;
const PAD_L = 20;
const PAD = 28;

const rows = (p: CaptionParams): Row[] => [
  { text: line(p), weight: 700, size: HEAD },
  { text: labelOf(p), weight: 800, size: LABEL },
];
const fit = makeFit(rows, PAD, PAD);

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const head = line(p);
  const label = labelOf(p);
  if (!head && !label) return;
  const d = p.duration;
  const s = p.scale;
  const k = s * fit(ctx, p).factor;
  const headH = HEAD_H * s;
  const top = p.y - headH;

  const hA = inOut(t, d, 0, 0.6);
  if (head && hA > 0) {
    const w = (textWidth(ctx, p.font, 700, HEAD * k, head) + 2 * PAD * s) * hA;
    ctx.fillStyle = p.background;
    ctx.fillRect(p.x, top, w, headH);
    clipped(ctx, p.x, top, w, headH, () =>
      text(ctx, p, head, 700, HEAD * k, p.x + PAD * s - 30 * s * (1 - hA), capBase(top + headH / 2, HEAD * k), "#ffffff"),
    );
  }
  const lA = inOut(t, d, 0.25, 0.5);
  if (label && lA > 0) {
    const h = LABEL_H * s;
    const w = textWidth(ctx, p.font, 800, LABEL * k, label) + 2 * PAD_L * s;
    const y = top - h * lA;
    // rises from behind the headline box: clip to the space above it
    clipped(ctx, p.x, top - h, w, h, () => {
      ctx.fillStyle = p.accent;
      ctx.fillRect(p.x, y, w, h);
      const flash = loopEnv(t, d) * (0.5 - 0.5 * Math.cos(2 * Math.PI * cycle(t, 0.9)));
      if (flash > 0) {
        ctx.globalAlpha = 0.45 * flash;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(p.x, y, w, h);
        ctx.globalAlpha = 1;
      }
      text(ctx, p, label, 800, LABEL * k, p.x + PAD_L * s, capBase(y + h / 2, LABEL * k), inkOn(p.accent));
    });
  }
}

export const alertFlash: Preset = {
  id: "alert-flash",
  name: "Alert Flash",
  fields: { label: "Label", lines: ["Headline"] },
  defaults: base("alert-flash", { label: "LOREM", lines: ["Lorem ipsum dolor sit amet consectetur"], duration: 8 }),
  draw,
  fit,
};
