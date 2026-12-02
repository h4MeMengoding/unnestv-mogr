// Name tag measured from referensi/name-tag-danang.png and name-tag-martono.png (1920×1080):
// white box x 200–1001 y 739–824 with the name, 30 px gap, navy box y 854–905 with the role.
// Anchor (x, y) = bottom-left of the role box.
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { SAFE_RIGHT, fitFactor, fontString } from "./text";

const NAME = { size: 71, boxH: 86, baseline: 11, padL: 12, padR: 34 };
const ROLE = { size: 47, boxH: 52, baseline: 10, padL: 11, padR: 24 };
const GAP = 29;
const ACCENT_W = 5;

/** Ink-based box width: padding is measured from the visible glyphs, as in the reference. */
function boxOf(ctx: Ctx2D, p: CaptionParams, text: string, spec: typeof NAME, k: number) {
  ctx.font = fontString(p.font, 700, spec.size * k);
  const m = ctx.measureText(text);
  const inkL = m.actualBoundingBoxLeft;
  const width = inkL + m.actualBoundingBoxRight + (spec.padL + spec.padR) * p.scale;
  return { width, textOffset: spec.padL * p.scale + inkL };
}

function fit(ctx: Ctx2D, p: CaptionParams) {
  const widths = [p.lines[0] ?? "", p.label]
    .map((text, i) => (text.trim() ? boxOf(ctx, p, text, i ? ROLE : NAME, p.scale).width : 0));
  return fitFactor(widths, SAFE_RIGHT - p.x);
}

const mirror = (t: number, d: number, start: number) => inOut(t, d, start);

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const d = p.duration;
  const s = p.scale;
  const name = p.lines[0]?.trim() ? p.lines[0] : "";
  const role = p.label.trim() ? p.label : "";
  if (!name && !role) return;
  const { factor } = fit(ctx, p);
  const k = s * factor;

  const roleBottom = p.y;
  const roleTop = roleBottom - ROLE.boxH * s;
  const nameBottom = roleTop - GAP * s;
  const rows = [
    { text: name, spec: NAME, top: nameBottom - NAME.boxH * s, color: "#ffffff", ink: p.background, box: 0, txt: 0.2 },
    { text: role, spec: ROLE, top: roleTop, color: p.background, ink: "#ffffff", box: 0.1, txt: 0.3 },
  ];

  for (const r of rows) {
    if (!r.text) continue;
    const { width, textOffset } = boxOf(ctx, p, r.text, r.spec, k);
    const x0 = p.x;
    const h = r.spec.boxH * s;
    const boxP = mirror(t, d, r.box);
    if (boxP <= 0) continue;
    // wipe from the outer edge
    const visW = width * boxP;
    const vx = x0;
    ctx.fillStyle = r.color;
    ctx.fillRect(vx, r.top, visW, h);
    if (r.spec === NAME) {
      ctx.fillStyle = p.accent;
      ctx.fillRect(x0, r.top, Math.min(ACCENT_W * s, visW), h);
    }

    const txtP = mirror(t, d, r.txt);
    if (txtP <= 0) continue;
    ctx.save();
    ctx.beginPath();
    ctx.rect(vx, r.top, visW, h);
    ctx.clip();
    ctx.font = fontString(p.font, 700, r.spec.size * k);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.globalAlpha = txtP;
    ctx.fillStyle = r.ink;
    const dx = -30 * (1 - txtP) * s;
    ctx.fillText(r.text, x0 + textOffset + dx, r.top + h - r.spec.baseline * s);
    ctx.restore();
  }
}

export const nameTag: Preset = {
  id: "name-tag",
  name: "Name Tag",
  description: "Speaker name in a white box over a colored role box, wiping in from the left.",
  fields: { label: "Role", lines: ["Name"] },
  defaults: {
    preset: "name-tag",
    label: "Content Creator",
    lines: ["Danang Giri Sadewa"],
    duration: 6,
    fps: 50,
    accent: "#FAB400",
    background: "#0A3472",
    font: "montserrat",
    scale: 1,
    x: 200,
    y: 906,
  },
  draw,
  fit,
};
