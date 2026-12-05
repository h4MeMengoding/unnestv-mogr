// An accent rule sweeps across; the name box rises above it and the role box drops below it.
// Anchor (x, y) = bottom-left of the role box (of the rule when there is no role).
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { base, capBase, clipped, labelOf, line, makeFit, text, widest, type Row } from "./kit";

const BAR = 8;
const NAME_H = 86;
const ROLE_H = 54;
const NAME = 46;
const ROLE = 28;
const PAD = 26;

const rows = (p: CaptionParams): Row[] => [
  { text: line(p), weight: 700, size: NAME },
  { text: labelOf(p), weight: 600, size: ROLE },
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
  const k = s * fit(ctx, p).factor;
  const w = widest(ctx, p, k, rows(p)) + 2 * PAD * s;
  const roleH = role ? ROLE_H * s : 0;
  const barTop = p.y - roleH - BAR * s;

  const nA = inOut(t, d, 0.25, 0.6);
  if (name && nA > 0) {
    const full = NAME_H * s;
    const h = full * nA;
    ctx.fillStyle = p.background;
    ctx.fillRect(p.x, barTop - h, w, h);
    clipped(ctx, p.x, barTop - h, w, h, () =>
      text(ctx, p, name, 700, NAME * k, p.x + PAD * s, capBase(barTop - full / 2, NAME * k) + full * 0.6 * (1 - nA), "#ffffff"),
    );
  }
  const rA = inOut(t, d, 0.35, 0.6);
  if (role && rA > 0) {
    const y0 = barTop + BAR * s;
    const h = roleH * rA;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(p.x, y0, w, h);
    clipped(ctx, p.x, y0, w, h, () =>
      text(ctx, p, role, 600, ROLE * k, p.x + PAD * s, capBase(y0 + roleH / 2, ROLE * k) - roleH * 0.6 * (1 - rA), p.background),
    );
  }
  ctx.fillStyle = p.accent;
  ctx.fillRect(p.x, barTop, w * a, BAR * s);
}

export const stackedBars: Preset = {
  id: "stacked-bars",
  name: "Stacked Bars",
  fields: { label: "Role", lines: ["Name"] },
  defaults: base("stacked-bars", { label: "Consectetur Adipiscing", lines: ["Lorem Ipsum Dolor"] }),
  draw,
  fit,
};
