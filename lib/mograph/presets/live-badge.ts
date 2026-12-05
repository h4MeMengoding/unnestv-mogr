// Top-corner badge: accent tag with a dot, then one line on the background colour. Loop: the dot sends out pulses.
// Anchor (x, y) = TOP-left of the badge.
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { SAFE_TOP, base, capBase, clipped, cycle, labelOf, line, loopEnv, text } from "./kit";
import { SAFE_RIGHT, fitFactor, inkOn, textWidth } from "./text";

const H = 56;
const DOT = 8;
const PAD_L = 20;
const GAP = 12;
const PAD_R = 22;
const PAD = 24;
const LABEL = 26;
const TEXT = 28;

const tagExtra = PAD_L + 2 * DOT + GAP + PAD_R;

function fit(ctx: Ctx2D, p: CaptionParams) {
  const s = p.scale;
  // the two boxes sit side by side, so their text widths add up
  const w = textWidth(ctx, p.font, 800, LABEL * s, labelOf(p)) + textWidth(ctx, p.font, 600, TEXT * s, line(p));
  return fitFactor([w], SAFE_RIGHT - p.x - (tagExtra + 2 * PAD) * s);
}

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const tag = labelOf(p);
  const msg = line(p);
  if (!tag && !msg) return;
  const d = p.duration;
  const s = p.scale;
  const a = inOut(t, d, 0, 0.5);
  if (a <= 0) return;
  const k = s * fit(ctx, p).factor;
  const h = H * s;
  const mid = p.y + h / 2;
  const tagW = tag ? tagExtra * s + textWidth(ctx, p.font, 800, LABEL * k, tag) : 0;
  const ink = inkOn(p.accent);

  const b = inOut(t, d, 0.2, 0.6);
  if (msg && b > 0) {
    const x2 = p.x + tagW;
    const w = (textWidth(ctx, p.font, 600, TEXT * k, msg) + 2 * PAD * s) * b;
    ctx.fillStyle = p.background;
    ctx.fillRect(x2, p.y, w, h);
    clipped(ctx, x2, p.y, w, h, () => text(ctx, p, msg, 600, TEXT * k, x2 + PAD * s - 30 * s * (1 - b), capBase(mid, TEXT * k), "#ffffff"));
  }
  if (tag) {
    ctx.save();
    const sc = 0.85 + 0.15 * a;
    ctx.translate(p.x, mid);
    ctx.scale(sc, sc);
    ctx.translate(-p.x, -mid);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.accent;
    ctx.fillRect(p.x, p.y, tagW, h);
    const cx = p.x + (PAD_L + DOT) * s;
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(cx, mid, DOT * s, 0, Math.PI * 2);
    ctx.fill();
    const env = loopEnv(t, d, 0.7);
    if (env > 0) {
      const ph = cycle(t, 1.2);
      ctx.globalAlpha = a * env * (1 - ph);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.arc(cx, mid, DOT * s * (1 + 1.5 * ph), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = a;
    }
    text(ctx, p, tag, 800, LABEL * k, p.x + (PAD_L + 2 * DOT + GAP) * s, capBase(mid, LABEL * k), ink);
    ctx.restore();
  }
}

export const liveBadge: Preset = {
  id: "live-badge",
  name: "Live Badge",
  fields: { label: "Tag", lines: ["Text"] },
  defaults: base("live-badge", { label: "LOREM", lines: ["Lorem ipsum dolor sit amet elit"], duration: 8, y: SAFE_TOP }),
  draw,
  fit,
};
