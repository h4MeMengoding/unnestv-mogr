// Small accent kicker box over a title box; the kicker slides in from the left, the title from the right.
// Anchor (x, y) = bottom-left of the title box.
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { base, capBase, labelOf, line, makeFit, text, type Row } from "./kit";
import { inkOn, textWidth } from "./text";

const KICK_H = 44;
const TITLE_H = 84;
const KICK = 22;
const TITLE = 44;
const PAD_K = 18;
const PAD_T = 28;

const rows = (p: CaptionParams): Row[] => [
  { text: line(p), weight: 700, size: TITLE },
  { text: labelOf(p), weight: 800, size: KICK },
];
const fit = makeFit(rows, PAD_T, PAD_T);

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const title = line(p);
  const kick = labelOf(p);
  if (!title && !kick) return;
  const d = p.duration;
  const s = p.scale;
  const k = s * fit(ctx, p).factor;
  const titleH = TITLE_H * s;
  const top = p.y - titleH;

  const tA = inOut(t, d, 0, 0.6);
  if (title && tA > 0) {
    const dx = 80 * s * (1 - tA);
    const w = textWidth(ctx, p.font, 700, TITLE * k, title) + 2 * PAD_T * s;
    ctx.globalAlpha = tA;
    ctx.fillStyle = p.background;
    ctx.fillRect(p.x + dx, top, w, titleH);
    ctx.globalAlpha = 1;
    text(ctx, p, title, 700, TITLE * k, p.x + dx + PAD_T * s, capBase(top + titleH / 2, TITLE * k), "#ffffff", tA);
  }
  const kA = inOut(t, d, 0.15, 0.6);
  if (kick && kA > 0) {
    const dx = -60 * s * (1 - kA);
    const h = KICK_H * s;
    const w = textWidth(ctx, p.font, 800, KICK * k, kick) + 2 * PAD_K * s;
    ctx.globalAlpha = kA;
    ctx.fillStyle = p.accent;
    ctx.fillRect(p.x + dx, top - h, w, h);
    ctx.globalAlpha = 1;
    text(ctx, p, kick, 800, KICK * k, p.x + dx + PAD_K * s, capBase(top - h / 2, KICK * k), inkOn(p.accent), kA);
  }
}

export const slideStack: Preset = {
  id: "slide-stack",
  name: "Slide Stack",
  fields: { label: "Kicker", lines: ["Title"] },
  defaults: base("slide-stack", { label: "LOREM IPSUM", lines: ["Lorem ipsum dolor sit amet elit"] }),
  draw,
  fit,
};
