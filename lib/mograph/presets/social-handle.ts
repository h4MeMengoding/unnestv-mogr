// Accent circle with an "@" and a rounded pill holding the platform and handle. Loop: the circle hops now and then.
// Anchor (x, y) = bottom-left of the circle.
import { inOut } from "../easing";
import type { CaptionParams } from "../types";
import type { Ctx2D, Preset } from ".";
import { base, clipped, cycle, labelOf, line, loopEnv, makeFit, text, widest, type Row } from "./kit";
import { inkOn, pillPath, textWidth } from "./text";

const H = 84;
const GAP = 20;
const PAD_R = 34;
const PLATFORM = 20;
const HANDLE = 32;

const rows = (p: CaptionParams): Row[] => [
  { text: line(p), weight: 700, size: HANDLE },
  { text: labelOf(p), weight: 600, size: PLATFORM },
];
const fit = makeFit(rows, H + GAP, PAD_R);

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const handle = line(p);
  const platform = labelOf(p);
  if (!handle && !platform) return;
  const d = p.duration;
  const s = p.scale;
  const c = inOut(t, d, 0, 0.5);
  if (c <= 0) return;
  const k = s * fit(ctx, p).factor;
  const h = H * s;
  const r = h / 2;
  const cx = p.x + r;
  const cy = p.y - r;

  const b = inOut(t, d, 0.2, 0.6);
  if (b > 0) {
    const W = (H / 2 + GAP + PAD_R) * s + widest(ctx, p, k, rows(p));
    const w = Math.max(h, W * b + r);
    ctx.fillStyle = p.background;
    pillPath(ctx, p.x, p.y - h, w, h);
    ctx.fill();
    clipped(ctx, cx, p.y - h, w - r, h, () => {
      const tx = p.x + h + GAP * s - 20 * s * (1 - b);
      text(ctx, p, platform, 600, PLATFORM * k, tx, cy - 10 * s, p.accent);
      text(ctx, p, handle, 700, HANDLE * k, tx, cy + 26 * s, "#ffffff");
    });
  }

  const ph = cycle(t, 2.4);
  const hop = ph < 0.3 ? Math.sin((Math.PI * ph) / 0.3) : 0;
  const dy = -12 * s * hop * loopEnv(t, d);
  ctx.fillStyle = p.accent;
  ctx.beginPath();
  ctx.arc(cx, cy + dy, r * c, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.globalAlpha = inOut(t, d, 0.15, 0.5);
  textWidth(ctx, p.font, 800, 44 * s, "@");
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = inkOn(p.accent);
  ctx.fillText("@", cx, cy + dy + 14 * s);
  ctx.restore();
}

export const socialHandle: Preset = {
  id: "social-handle",
  name: "Social Handle",
  fields: { label: "Platform", lines: ["Handle"] },
  defaults: base("social-handle", { label: "Lorem", lines: ["@lorem_ipsum"], duration: 8 }),
  draw,
  fit,
};
