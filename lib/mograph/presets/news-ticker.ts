// Full-width strip: accent label block, then a line that scrolls right to left and repeats.
// Anchor (x, y) = bottom-left of the strip.
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { base, capBase, clipped, labelOf, line, text } from "./kit";
import { fitFactor, inkOn, textWidth } from "./text";

const H = 64;
const STRIP_W = 1920 - 2 * 192; // title-safe width at the default x
const PAD = 24;
const LABEL = 26;
const TEXT = 30;
const SPEED = 150; // px per second
const GAP = 90;
// a line longer than this takes over 20 s to pass once; nobody reads that
const MAX_TEXT = 3000;

function fit(ctx: Ctx2D, p: CaptionParams) {
  const s = p.scale;
  const label = fitFactor([textWidth(ctx, p.font, 800, LABEL * s, labelOf(p))], (STRIP_W / 2 - 2 * PAD) * s);
  const tooLong = textWidth(ctx, p.font, 600, TEXT * s, line(p)) > MAX_TEXT * s;
  return { factor: label.factor, overflow: label.overflow || tooLong };
}

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const label = labelOf(p);
  const msg = line(p);
  if (!label && !msg) return;
  const d = p.duration;
  const s = p.scale;
  const a = inOut(t, d, 0, 0.7);
  if (a <= 0) return;
  const k = s * fit(ctx, p).factor;
  const h = H * s;
  const top = p.y - h;
  const mid = top + h / 2;
  const w = STRIP_W * s * a;
  const lw = label ? textWidth(ctx, p.font, 800, LABEL * k, label) + 2 * PAD * s : 0;

  ctx.fillStyle = p.background;
  ctx.fillRect(p.x, top, w, h);

  const b = inOut(t, d, 0.5, 0.5);
  const area = p.x + lw;
  if (msg && b > 0 && w > lw) {
    const size = TEXT * s; // ticker text keeps its size; only the label shrinks
    const tw = textWidth(ctx, p.font, 600, size, msg);
    const period = tw + GAP * s;
    const shift = (SPEED * s * Math.max(0, t - 0.5)) % period;
    clipped(ctx, area, top, p.x + w - area, h, () => {
      for (let x = area + 24 * s - shift; x < p.x + w; x += period) {
        text(ctx, p, msg, 600, size, x, capBase(mid, size), "#ffffff", b);
        ctx.globalAlpha = b;
        ctx.fillStyle = p.accent;
        ctx.beginPath();
        ctx.arc(x + tw + (GAP * s) / 2, mid, 5 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    });
  }
  if (label) {
    const bw = Math.min(lw, w);
    ctx.fillStyle = p.accent;
    ctx.fillRect(p.x, top, bw, h);
    clipped(ctx, p.x, top, bw, h, () => text(ctx, p, label, 800, LABEL * k, p.x + PAD * s, capBase(mid, LABEL * k), inkOn(p.accent)));
  }
}

export const newsTicker: Preset = {
  id: "news-ticker",
  name: "News Ticker",
  fields: { label: "Label", lines: ["Ticker"] },
  defaults: base("news-ticker", {
    label: "LOREM IPSUM",
    lines: ["Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore"],
    duration: 12,
  }),
  draw,
  fit,
};
