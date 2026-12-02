// Quote mark, 1–2 quote lines and the speaker on a translucent panel. Anchor (x, y) = left end of the speaker baseline.
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { SAFE_RIGHT, fitFactor, textWidth } from "./text";

const LINE = { size: 46, step: 60 };
const SPEAKER = 30;
const MARK = 140;
const PAD = 48;

const speakerText = (p: CaptionParams) => (p.label.trim() ? `— ${p.label.trim()}` : "");
const quoteLines = (p: CaptionParams) => p.lines.map((l) => l.trim()).filter(Boolean);

function fit(ctx: Ctx2D, p: CaptionParams) {
  const s = p.scale;
  const widths = [...quoteLines(p).map((l) => textWidth(ctx, p.font, 600, LINE.size * s, l)), textWidth(ctx, p.font, 400, SPEAKER * s, speakerText(p))];
  return fitFactor(widths, SAFE_RIGHT - p.x - PAD * s);
}

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const d = p.duration;
  const s = p.scale;
  const lines = quoteLines(p);
  const speaker = speakerText(p);
  if (!lines.length && !speaker) return;
  const k = s * fit(ctx, p).factor;
  const n = lines.length;
  const lastBase = speaker ? p.y - 56 * s : p.y;
  const bases = lines.map((_, i) => lastBase - (n - 1 - i) * LINE.step * s);
  const markBase = (n ? bases[0] - LINE.size * s : lastBase - SPEAKER * s) + 34 * s;
  const maxW = Math.max(...lines.map((l) => textWidth(ctx, p.font, 600, LINE.size * k, l)), textWidth(ctx, p.font, 400, SPEAKER * k, speaker));

  const pa = inOut(t, d, 0, 0.4);
  if (pa <= 0) return;
  // globalAlpha, not an rgba() string: rgba alpha is rounded to 8 bits
  ctx.fillStyle = p.background;
  ctx.globalAlpha = 0.82 * pa;
  const panelTop = markBase - 110 * s;
  ctx.fillRect(p.x - PAD * s, panelTop, maxW + 2 * PAD * s, p.y + 30 * s - panelTop);
  ctx.globalAlpha = 1;

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const items = [
    { text: "“", weight: 700 as const, size: MARK, base: markBase, color: p.accent, start: 0.1 },
    ...lines.map((text, i) => ({ text, weight: 600 as const, size: LINE.size, base: bases[i], color: "#ffffff", start: 0.2 + 0.1 * i })),
    { text: speaker, weight: 400 as const, size: SPEAKER, base: p.y, color: p.accent, start: 0.2 + 0.1 * n },
  ];
  for (const it of items) {
    const a = inOut(t, d, it.start);
    if (!it.text || a <= 0) continue;
    ctx.globalAlpha = a;
    ctx.fillStyle = it.color;
    textWidth(ctx, p.font, it.weight, it.size * (it.size === MARK ? s : k), it.text);
    ctx.fillText(it.text, p.x, it.base + 18 * s * (1 - a));
  }
  ctx.globalAlpha = 1;
}

export const quote: Preset = {
  id: "quote",
  name: "Quote",
  description: "Large quote mark, up to two quote lines and the speaker on a soft panel.",
  fields: { label: "Speaker", lines: ["Quote line 1", "Quote line 2"] },
  defaults: {
    preset: "quote",
    label: "Prof. Dr. S Martono, M.Si.",
    lines: ["Education must prepare students", "for a changing world."],
    duration: 8,
    fps: 50,
    accent: "#FAB400",
    background: "#000A1E",
    font: "montserrat",
    scale: 1,
    x: 140,
    y: 940,
  },
  draw,
  fit,
};
