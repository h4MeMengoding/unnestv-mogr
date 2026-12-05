// Box whose accent outline draws itself around it; name and role fade in. Loop: a white segment chases round the outline.
// Anchor (x, y) = bottom-left of the outline.
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { base, cycle, labelOf, line, loopEnv, makeFit, text, widest, type Row } from "./kit";

const H = 140;
const OFF = 8; // outline distance from the box
const STROKE = 4;
const EDGE = OFF + STROKE / 2;
const PAD = 36;
const NAME = 48;
const ROLE = 28;
const SEG = 120;

const rows = (p: CaptionParams): Row[] => [
  { text: line(p), weight: 700, size: NAME },
  { text: labelOf(p), weight: 600, size: ROLE },
];
const fit = makeFit(rows, EDGE + PAD, PAD + EDGE);

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const name = line(p);
  const role = labelOf(p);
  if (!name && !role) return;
  const d = p.duration;
  const s = p.scale;
  const o = inOut(t, d, 0, 0.9);
  if (o <= 0) return;
  const k = s * fit(ctx, p).factor;
  const w = widest(ctx, p, k, rows(p)) + 2 * PAD * s;
  const h = H * s;
  const bx = p.x + EDGE * s;
  const by = p.y - EDGE * s - h;

  const a = inOut(t, d, 0.1, 0.6);
  if (a > 0) {
    ctx.globalAlpha = a;
    ctx.fillStyle = p.background;
    ctx.fillRect(bx, by, w, h);
    ctx.globalAlpha = 1;
    text(ctx, p, name, 700, NAME * k, bx + PAD * s, by + 66 * s, "#ffffff", a * inOut(t, d, 0.25));
    text(ctx, p, role, 600, ROLE * k, bx + PAD * s, by + 110 * s, p.accent, a * inOut(t, d, 0.35));
  }

  const rx = bx - OFF * s;
  const ry = by - OFF * s;
  const rw = w + 2 * OFF * s;
  const rh = h + 2 * OFF * s;
  const perim = 2 * (rw + rh);
  ctx.save();
  ctx.lineWidth = STROKE * s;
  ctx.lineJoin = "miter";
  ctx.strokeStyle = p.accent;
  ctx.setLineDash([perim * o, perim]);
  ctx.strokeRect(rx, ry, rw, rh);
  const env = loopEnv(t, d, 1.2);
  if (env > 0) {
    const seg = SEG * s;
    ctx.globalAlpha = env;
    ctx.strokeStyle = "#ffffff";
    ctx.setLineDash([seg, perim - seg]);
    ctx.lineDashOffset = -perim * cycle(t, 2.8);
    ctx.strokeRect(rx, ry, rw, rh);
  }
  ctx.restore();
}

export const outlineTrace: Preset = {
  id: "outline-trace",
  name: "Outline Trace",
  fields: { label: "Role", lines: ["Name"] },
  defaults: base("outline-trace", { label: "Consectetur Adipiscing", lines: ["Lorem Ipsum"], duration: 8 }),
  draw,
  fit,
};
