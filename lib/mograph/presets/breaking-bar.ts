// Full-width strip: accent tag block + dark headline strip. Anchor (x, y) = bottom-left of the strip; it spans to W - x.
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { fitFactor, textWidth } from "./text";

const W = 1920;
const BAR_H = 84;
const PAD = 28;
const TAG = 34;
const HEAD = 40;

const stripWidth = (p: CaptionParams) => Math.max(W - 2 * p.x, 400 * p.scale);

function fit(ctx: Ctx2D, p: CaptionParams) {
  const s = p.scale;
  const w = textWidth(ctx, p.font, 700, TAG * s, p.label.trim()) + textWidth(ctx, p.font, 600, HEAD * s, p.lines[0]?.trim() ?? "");
  return fitFactor([w], stripWidth(p) - 4 * PAD * s);
}

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const d = p.duration;
  const s = p.scale;
  const label = p.label.trim();
  const head = p.lines[0]?.trim() ?? "";
  if (!label && !head) return;
  const k = s * fit(ctx, p).factor;
  const h = BAR_H * s;
  const top = p.y - h;
  const mid = p.y - h / 2;
  const tagW = label ? textWidth(ctx, p.font, 700, TAG * k, label) + 2 * PAD * s : 0;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";

  const stripW = stripWidth(p) * inOut(t, d, 0, 0.6);
  if (stripW <= 0) return;
  ctx.fillStyle = p.background;
  ctx.fillRect(p.x, top, stripW, h);

  const tagVis = tagW * inOut(t, d, 0.15, 0.45);
  if (tagVis > 0) {
    ctx.fillStyle = p.accent;
    ctx.fillRect(p.x, top, tagVis, h);
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(p.x, top, stripW, h);
  ctx.clip();
  if (label && tagVis > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(p.x, top, tagVis, h);
    ctx.clip();
    ctx.globalAlpha = inOut(t, d, 0.3);
    ctx.fillStyle = "#ffffff";
    textWidth(ctx, p.font, 700, TAG * k, label);
    ctx.fillText(label, p.x + PAD * s, mid);
    ctx.restore();
  }
  const a = inOut(t, d, 0.4);
  if (head && a > 0) {
    ctx.globalAlpha = a;
    ctx.fillStyle = "#ffffff";
    textWidth(ctx, p.font, 600, HEAD * k, head);
    ctx.fillText(head, p.x + tagW + PAD * s - 24 * s * (1 - a), mid);
  }
  ctx.restore();
}

export const breakingBar: Preset = {
  id: "breaking-bar",
  name: "Breaking Bar",
  description: "Full-width strip with a bold tag block and one headline line.",
  fields: { label: "Tag", lines: ["Headline"] },
  defaults: {
    preset: "breaking-bar",
    label: "BREAKING",
    lines: ["Headline text for the breaking news bar"],
    duration: 8,
    fps: 50,
    accent: "#D7262E",
    background: "#111827",
    font: "montserrat",
    scale: 1,
    x: 96,
    y: 1000,
  },
  draw,
  fit,
};
