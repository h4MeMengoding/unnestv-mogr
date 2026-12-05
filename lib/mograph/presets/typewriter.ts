// The name types itself into a box with a blinking accent cursor; the role fades in after. On exit the name deletes.
// Anchor (x, y) = bottom-left of the box.
import { clamp01, inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { base, clipped, cycle, labelOf, line, makeFit, rrect, text, widest, type Row } from "./kit";
import { textWidth } from "./text";

const H = 140;
const PAD = 36;
const CURSOR_ROOM = 20;
const NAME = 50;
const ROLE = 28;
const CUR = 4;

const rows = (p: CaptionParams): Row[] => [
  { text: line(p), weight: 700, size: NAME },
  { text: labelOf(p), weight: 600, size: ROLE },
];
const fit = makeFit(rows, PAD, PAD + CURSOR_ROOM);

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const name = line(p);
  const role = labelOf(p);
  if (!name && !role) return;
  const d = p.duration;
  const s = p.scale;
  const boxA = inOut(t, d, 0, 0.45);
  if (boxA <= 0) return;
  const k = s * fit(ctx, p).factor;
  const W = widest(ctx, p, k, rows(p)) + (2 * PAD + CURSOR_ROOM) * s;
  const h = H * s;
  const top = p.y - h;
  const w = W * boxA;
  const tx = p.x + PAD * s;

  const chars = [...name];
  const typing = Math.min(1.4, 0.06 * chars.length);
  const typed = Math.min(clamp01((t - 0.45) / Math.max(typing, 0.01)), clamp01((d - t - 0.45) / 0.6));
  const shown = chars.slice(0, Math.floor(chars.length * typed)).join("");

  ctx.fillStyle = p.background;
  rrect(ctx, p.x, top, w, h, 10 * s);
  ctx.fill();
  clipped(ctx, p.x, top, w, h, () => {
    const baseY = top + 70 * s;
    text(ctx, p, shown, 700, NAME * k, tx, baseY, "#ffffff");
    // solid while typing or deleting, blinking once the name is complete
    const blinkOn = typed < 1 || cycle(t, 1) < 0.55;
    if (name && blinkOn) {
      const cx = tx + (shown ? textWidth(ctx, p.font, 700, NAME * k, shown) : 0) + 6 * s;
      ctx.fillStyle = p.accent;
      ctx.fillRect(cx, baseY - 0.78 * NAME * k, CUR * s, 0.92 * NAME * k);
    }
    text(ctx, p, role, 600, ROLE * k, tx, top + 114 * s, p.accent, inOut(t, d, 0.45 + typing, 0.5));
  });
}

export const typewriter: Preset = {
  id: "typewriter",
  name: "Typewriter",
  fields: { label: "Role", lines: ["Name"] },
  defaults: base("typewriter", { label: "Adipiscing", lines: ["Lorem Ipsum Dolor"], duration: 8 }),
  draw,
  fit,
};
