// Accent bar grows from its middle, then the name and role boxes slide out from behind it.
// Anchor (x, y) = bottom-left of the bar.
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { base, capBase, clipped, labelOf, line, makeFit, text, type Row } from "./kit";
import { textWidth } from "./text";

const BAR = 10;
const NAME_H = 84;
const ROLE_H = 54;
const NAME = 48;
const ROLE = 28;
const PAD = 28;

const rows = (p: CaptionParams): Row[] => [
  { text: line(p), weight: 700, size: NAME },
  { text: labelOf(p), weight: 600, size: ROLE },
];
const fit = makeFit(rows, BAR + PAD, PAD);

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const name = line(p);
  const role = labelOf(p);
  if (!name && !role) return;
  const d = p.duration;
  const s = p.scale;
  const barA = inOut(t, d, 0, 0.5);
  if (barA <= 0) return;
  const k = s * fit(ctx, p).factor;
  const nameH = NAME_H * s;
  const roleH = ROLE_H * s;
  const top = p.y - nameH - roleH;
  const bx = p.x + BAR * s;

  const nA = inOut(t, d, 0.2, 0.7);
  if (name && nA > 0) {
    const w = (textWidth(ctx, p.font, 700, NAME * k, name) + 2 * PAD * s) * nA;
    ctx.fillStyle = p.background;
    ctx.fillRect(bx, top, w, nameH);
    clipped(ctx, bx, top, w, nameH, () =>
      text(ctx, p, name, 700, NAME * k, bx + PAD * s - 40 * s * (1 - nA), capBase(top + nameH / 2, NAME * k), "#ffffff"),
    );
  }
  const rA = inOut(t, d, 0.35, 0.7);
  if (role && rA > 0) {
    const w = (textWidth(ctx, p.font, 600, ROLE * k, role) + 2 * PAD * s) * rA;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(bx, top + nameH, w, roleH);
    clipped(ctx, bx, top + nameH, w, roleH, () =>
      text(ctx, p, role, 600, ROLE * k, bx + PAD * s - 40 * s * (1 - rA), capBase(top + nameH + roleH / 2, ROLE * k), p.background),
    );
  }
  const bh = (nameH + roleH) * barA;
  ctx.fillStyle = p.accent;
  ctx.fillRect(p.x, top + (nameH + roleH - bh) / 2, BAR * s, bh);
}

export const splitReveal: Preset = {
  id: "split-reveal",
  name: "Split Reveal",
  fields: { label: "Role", lines: ["Name"] },
  defaults: base("split-reveal", { label: "Sed Do Eiusmod Tempor", lines: ["Lorem Ipsum Dolor Amet"] }),
  draw,
  fit,
};
