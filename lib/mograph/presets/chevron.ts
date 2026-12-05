// Accent square with three chevrons, then a box with name and role. Loop: the chevrons light up one after another.
// Anchor (x, y) = bottom-left of the square.
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { base, clipped, cycle, labelOf, line, loopEnv, makeFit, text, widest, type Row } from "./kit";
import { inkOn } from "./text";

const H = 120;
const NAME = 44;
const ROLE = 26;
const PAD = 30;

const rows = (p: CaptionParams): Row[] => [
  { text: line(p), weight: 700, size: NAME },
  { text: labelOf(p), weight: 600, size: ROLE },
];
const fit = makeFit(rows, H + PAD, PAD);

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const name = line(p);
  const role = labelOf(p);
  if (!name && !role) return;
  const d = p.duration;
  const s = p.scale;
  const sq = inOut(t, d, 0, 0.5);
  if (sq <= 0) return;
  const k = s * fit(ctx, p).factor;
  const h = H * s;
  const top = p.y - h;
  const x2 = p.x + h;

  const b = inOut(t, d, 0.2, 0.6);
  if (b > 0) {
    const w = (widest(ctx, p, k, rows(p)) + 2 * PAD * s) * b;
    ctx.fillStyle = p.background;
    ctx.fillRect(x2, top, w, h);
    clipped(ctx, x2, top, w, h, () => {
      const dx = -30 * s * (1 - b);
      text(ctx, p, name, 700, NAME * k, x2 + PAD * s + dx, top + 58 * s, "#ffffff");
      text(ctx, p, role, 600, ROLE * k, x2 + PAD * s + dx, top + 96 * s, p.accent);
    });
  }

  const cx = p.x + h / 2;
  const cy = top + h / 2;
  ctx.save();
  ctx.translate(cx, cy);
  const sc = 0.6 + 0.4 * sq;
  ctx.scale(sc, sc);
  ctx.globalAlpha = sq;
  ctx.fillStyle = p.accent;
  ctx.fillRect(-h / 2, -h / 2, h, h);
  ctx.strokeStyle = inkOn(p.accent);
  ctx.lineWidth = 6 * s;
  ctx.lineJoin = "miter";
  const env = loopEnv(t, d);
  const ph = cycle(t, 1.2);
  for (let i = 0; i < 3; i++) {
    const wave = (1 + Math.cos(2 * Math.PI * (ph - i / 3))) / 2;
    ctx.globalAlpha = sq * (1 - env * 0.7 * (1 - wave));
    const ox = (i - 1) * 20 * s;
    ctx.beginPath();
    ctx.moveTo(ox - 8 * s, -14 * s);
    ctx.lineTo(ox + 6 * s, 0);
    ctx.lineTo(ox - 8 * s, 14 * s);
    ctx.stroke();
  }
  ctx.restore();
}

export const chevron: Preset = {
  id: "chevron",
  name: "Chevron",
  fields: { label: "Role", lines: ["Name"] },
  defaults: base("chevron", { label: "Sed Do Eiusmod Tempor", lines: ["Lorem Ipsum Dolor"], duration: 8 }),
  draw,
  fit,
};
