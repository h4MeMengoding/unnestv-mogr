// Name over a thin accent underline, role below. No box. Anchor (x, y) = left end of the role baseline.
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { SAFE_RIGHT, fitFactor, hexToRgb, textWidth } from "./text";

const NAME = 64;
const ROLE = 32;
const LINE_H = 4;

function fit(ctx: Ctx2D, p: CaptionParams) {
  const s = p.scale;
  return fitFactor(
    [textWidth(ctx, p.font, 700, NAME * s, p.lines[0]?.trim() ?? ""), textWidth(ctx, p.font, 400, ROLE * s, p.label.trim())],
    SAFE_RIGHT - p.x,
  );
}

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const d = p.duration;
  const s = p.scale;
  const name = p.lines[0]?.trim() ?? "";
  const role = p.label.trim();
  if (!name && !role) return;
  const k = s * fit(ctx, p).factor;
  const lineY = p.y - 44 * s;
  const lineW = Math.max(textWidth(ctx, p.font, 700, NAME * k, name), textWidth(ctx, p.font, 400, ROLE * k, role), 120 * s);

  const lp = inOut(t, d, 0, 0.6);
  if (lp > 0) {
    ctx.fillStyle = p.accent;
    ctx.fillRect(p.x, lineY - LINE_H * s, lineW * lp, LINE_H * s);
  }

  const [r, g, b] = hexToRgb(p.background);
  ctx.save();
  // soft shadow in the background color keeps white text readable over bright footage
  ctx.shadowColor = `rgba(${r},${g},${b},0.5)`;
  ctx.shadowBlur = 16 * s;
  ctx.shadowOffsetY = 2 * s;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#ffffff";
  const rows = [
    { text: name, weight: 700 as const, size: NAME, base: lineY - 18 * s, start: 0.15 },
    { text: role, weight: 400 as const, size: ROLE, base: p.y, start: 0.3 },
  ];
  for (const row of rows) {
    const a = inOut(t, d, row.start);
    if (!row.text || a <= 0) continue;
    ctx.globalAlpha = a;
    textWidth(ctx, p.font, row.weight, row.size * k, row.text);
    ctx.fillText(row.text, p.x, row.base + 16 * s * (1 - a));
  }
  ctx.restore();
}

export const minimalLine: Preset = {
  id: "minimal-line",
  name: "Minimal Line",
  description: "Clean name and role with a growing accent underline, no box.",
  fields: { label: "Role", lines: ["Name"] },
  defaults: {
    preset: "minimal-line",
    label: "Content Creator",
    lines: ["Danang Giri Sadewa"],
    duration: 6,
    fps: 50,
    accent: "#FAB400",
    background: "#000000",
    font: "montserrat",
    scale: 1,
    x: 140,
    y: 960,
  },
  draw,
  fit,
};
