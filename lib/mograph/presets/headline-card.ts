// Card with an accent top bar that wipes across, a kicker and up to two headline lines rising in.
// Anchor (x, y) = bottom-left of the card.
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { base, clipped, labelOf, line, makeFit, text, widest, type Row } from "./kit";

const BAR = 8;
const PAD = 34;
const KICK = 24;
const LINE = 46;
const STEP = 58;

const rows = (p: CaptionParams): Row[] => [
  { text: labelOf(p), weight: 800, size: KICK },
  { text: line(p, 0), weight: 700, size: LINE },
  { text: line(p, 1), weight: 700, size: LINE },
];
const fit = makeFit(rows, PAD, PAD);

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const kick = labelOf(p);
  const lines = [line(p, 0), line(p, 1)].filter(Boolean);
  if (!kick && !lines.length) return;
  const d = p.duration;
  const s = p.scale;
  const a = inOut(t, d, 0, 0.6);
  if (a <= 0) return;
  const k = s * fit(ctx, p).factor;
  const w = widest(ctx, p, k, rows(p)) + 2 * PAD * s;
  const h = (BAR + 52 + STEP * Math.max(1, lines.length) + 28) * s;
  const top = p.y - h + 20 * s * (1 - a);

  ctx.globalAlpha = a;
  ctx.fillStyle = p.background;
  ctx.fillRect(p.x, top, w, h);
  ctx.globalAlpha = 1;
  ctx.fillStyle = p.accent;
  ctx.fillRect(p.x, top, w * inOut(t, d, 0.1, 0.7), BAR * s);
  text(ctx, p, kick, 800, KICK * k, p.x + PAD * s, top + (BAR + 44) * s, p.accent, a * inOut(t, d, 0.2));
  clipped(ctx, p.x, top + BAR * s, w, h - BAR * s, () =>
    lines.forEach((l, i) => {
      const r = inOut(t, d, 0.25 + 0.1 * i);
      text(ctx, p, l, 700, LINE * k, p.x + PAD * s, top + (BAR + 52 + STEP * (i + 1) - 6) * s + 26 * s * (1 - r), "#ffffff", r);
    }),
  );
}

export const headlineCard: Preset = {
  id: "headline-card",
  name: "Headline Card",
  fields: { label: "Kicker", lines: ["Line 1", "Line 2"] },
  defaults: base("headline-card", {
    label: "LOREM IPSUM",
    lines: ["Lorem ipsum dolor sit amet", "consectetur adipiscing elit"],
    duration: 8,
  }),
  draw,
  fit,
};
