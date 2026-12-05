// Name box over a smaller accent role box, both rising in. Loop: a diagonal light band passes over the boxes.
// Anchor (x, y) = bottom-left of the role box (of the name box when there is no role).
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { base, capBase, cycle, labelOf, line, loopEnv, makeFit, text, type Row } from "./kit";
import { inkOn, textWidth } from "./text";

const NAME_H = 84;
const ROLE_H = 52;
const NAME = 46;
const ROLE = 28;
const PAD = 28;

const rows = (p: CaptionParams): Row[] => [
  { text: line(p), weight: 700, size: NAME },
  { text: labelOf(p), weight: 700, size: ROLE },
];
const fit = makeFit(rows, PAD, PAD);

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const name = line(p);
  const role = labelOf(p);
  if (!name && !role) return;
  const d = p.duration;
  const s = p.scale;
  const a = inOut(t, d, 0, 0.6);
  if (a <= 0) return;
  const b = inOut(t, d, 0.12, 0.6);
  const k = s * fit(ctx, p).factor;
  const nameH = NAME_H * s;
  const roleH = role ? ROLE_H * s : 0;
  const nameTop = p.y - roleH - nameH;
  const nameW = name ? textWidth(ctx, p.font, 700, NAME * k, name) + 2 * PAD * s : 0;
  const roleW = role ? textWidth(ctx, p.font, 700, ROLE * k, role) + 2 * PAD * s : 0;
  const nDy = 30 * s * (1 - a);
  const rDy = 30 * s * (1 - b);

  ctx.save();
  if (nameW) {
    ctx.globalAlpha = a;
    ctx.fillStyle = p.background;
    ctx.fillRect(p.x, nameTop + nDy, nameW, nameH);
  }
  if (roleW) {
    ctx.globalAlpha = b;
    ctx.fillStyle = p.accent;
    ctx.fillRect(p.x, nameTop + nameH + rDy, roleW, roleH);
  }
  const env = loopEnv(t, d);
  const ph = cycle(t - 1, 3.5);
  if (env > 0 && ph < 0.4) {
    const u = ph / 0.4;
    const span = nameH + roleH;
    const bw = 120 * s;
    const W = Math.max(nameW, roleW);
    const bx = p.x - bw - span + (W + bw + 2 * span) * u;
    // source-atop keeps the band on the boxes drawn so far
    ctx.globalCompositeOperation = "source-atop";
    ctx.globalAlpha = 0.22 * env * Math.sin(Math.PI * u);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(bx + span, nameTop);
    ctx.lineTo(bx + span + bw, nameTop);
    ctx.lineTo(bx + bw, nameTop + span + 40 * s);
    ctx.lineTo(bx, nameTop + span + 40 * s);
    ctx.closePath();
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
  }
  ctx.globalAlpha = 1;
  text(ctx, p, name, 700, NAME * k, p.x + PAD * s, capBase(nameTop + nDy + nameH / 2, NAME * k), "#ffffff", a * inOut(t, d, 0.2));
  text(ctx, p, role, 700, ROLE * k, p.x + PAD * s, capBase(nameTop + nameH + rDy + roleH / 2, ROLE * k), inkOn(p.accent), b * inOut(t, d, 0.3));
  ctx.restore();
}

export const lightSweep: Preset = {
  id: "light-sweep",
  name: "Light Sweep",
  fields: { label: "Role", lines: ["Name"] },
  defaults: base("light-sweep", { label: "Consectetur Adipiscing", lines: ["Lorem Ipsum Dolor Sit"], duration: 8 }),
  draw,
  fit,
};
