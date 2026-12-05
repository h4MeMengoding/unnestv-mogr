// Top-corner topic box: small accent topic, a title, and a thin progress line that fills over the hold.
// Anchor (x, y) = TOP-left of the box.
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { SAFE_TOP, base, holdProgress, labelOf, line, makeFit, text, widest, type Row } from "./kit";

const H = 104;
const PAD = 30;
const TOPIC = 22;
const TITLE = 36;
const BAR = 6;

const rows = (p: CaptionParams): Row[] => [
  { text: line(p), weight: 700, size: TITLE },
  { text: labelOf(p), weight: 800, size: TOPIC },
];
const fit = makeFit(rows, PAD, PAD);

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const title = line(p);
  const topic = labelOf(p);
  if (!title && !topic) return;
  const d = p.duration;
  const s = p.scale;
  const a = inOut(t, d, 0, 0.6);
  if (a <= 0) return;
  const k = s * fit(ctx, p).factor;
  const w = widest(ctx, p, k, rows(p)) + 2 * PAD * s;
  const h = H * s;
  const top = p.y - 20 * s * (1 - a);

  ctx.globalAlpha = a;
  ctx.fillStyle = p.background;
  ctx.fillRect(p.x, top, w, h);
  // track at low opacity, then the filled part
  ctx.globalAlpha = a * 0.2;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(p.x, top + h - BAR * s, w, BAR * s);
  ctx.globalAlpha = a;
  ctx.fillStyle = p.accent;
  ctx.fillRect(p.x, top + h - BAR * s, w * holdProgress(t, d), BAR * s);
  ctx.globalAlpha = 1;
  text(ctx, p, topic, 800, TOPIC * k, p.x + PAD * s, top + 40 * s, p.accent, a * inOut(t, d, 0.15));
  text(ctx, p, title, 700, TITLE * k, p.x + PAD * s, top + 80 * s, "#ffffff", a * inOut(t, d, 0.25));
}

export const topicProgress: Preset = {
  id: "topic-progress",
  name: "Topic Progress",
  fields: { label: "Topic", lines: ["Title"] },
  defaults: base("topic-progress", { label: "LOREM IPSUM", lines: ["Dolor sit amet consectetur"], duration: 10, y: SAFE_TOP }),
  draw,
  fit,
};
