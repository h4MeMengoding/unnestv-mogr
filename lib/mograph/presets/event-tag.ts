// Accent date block that flips open, then an event row on the background colour over a white place row.
// Anchor (x, y) = bottom-left of the date block.
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { base, capBase, clipped, labelOf, line, text } from "./kit";
import { SAFE_RIGHT, fitFactor, inkOn, textWidth } from "./text";

const ROW1 = 72;
const ROW2 = 50;
const H = ROW1 + ROW2;
const DATE = 34;
const EVENT = 38;
const PLACE = 26;
const PAD_D = 24;
const PAD = 28;

function fit(ctx: Ctx2D, p: CaptionParams) {
  const s = p.scale;
  const date = textWidth(ctx, p.font, 800, DATE * s, labelOf(p));
  const row = Math.max(textWidth(ctx, p.font, 700, EVENT * s, line(p, 0)), textWidth(ctx, p.font, 600, PLACE * s, line(p, 1)));
  // date block and rows sit side by side
  return fitFactor([date + row], SAFE_RIGHT - p.x - (2 * PAD_D + 2 * PAD) * s);
}

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const date = labelOf(p);
  const event = line(p, 0);
  const place = line(p, 1);
  if (!date && !event && !place) return;
  const d = p.duration;
  const s = p.scale;
  const k = s * fit(ctx, p).factor;
  const h = H * s;
  const top = p.y - h;
  const dw = date ? textWidth(ctx, p.font, 800, DATE * k, date) + 2 * PAD_D * s : 0;
  const x2 = p.x + dw;

  const rows = [
    { text: event, h: ROW1 * s, y: top, weight: 700 as const, size: EVENT, fill: p.background, ink: "#ffffff", start: 0.25 },
    { text: place, h: ROW2 * s, y: top + ROW1 * s, weight: 600 as const, size: PLACE, fill: "#ffffff", ink: p.background, start: 0.35 },
  ];
  for (const r of rows) {
    const a = inOut(t, d, r.start, 0.6);
    if (!r.text || a <= 0) continue;
    const w = (textWidth(ctx, p.font, r.weight, r.size * k, r.text) + 2 * PAD * s) * a;
    ctx.fillStyle = r.fill;
    ctx.fillRect(x2, r.y, w, r.h);
    clipped(ctx, x2, r.y, w, r.h, () =>
      text(ctx, p, r.text, r.weight, r.size * k, x2 + PAD * s - 30 * s * (1 - a), capBase(r.y + r.h / 2, r.size * k), r.ink),
    );
  }
  const flip = inOut(t, d, 0, 0.5);
  if (date && flip > 0) {
    const mid = top + h / 2;
    ctx.save();
    ctx.translate(0, mid);
    ctx.scale(1, flip);
    ctx.translate(0, -mid);
    ctx.fillStyle = p.accent;
    ctx.fillRect(p.x, top, dw, h);
    text(ctx, p, date, 800, DATE * k, p.x + PAD_D * s, capBase(mid, DATE * k), inkOn(p.accent));
    ctx.restore();
  }
}

export const eventTag: Preset = {
  id: "event-tag",
  name: "Event Tag",
  fields: { label: "Date", lines: ["Event", "Place"] },
  defaults: base("event-tag", { label: "LOREM", lines: ["Lorem Ipsum Dolor Sit Amet", "Consectetur Adipiscing Elit"] }),
  draw,
  fit,
};
