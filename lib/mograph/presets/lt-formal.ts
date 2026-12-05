// "LT Formal": matched frame by frame to a 1920×1080 50 fps ProRes export of the Premiere mogrt
// (KJ Lower Third #10). Every number below was measured from that video; see the comments for what each one is.
//
// Layout: white name box over a navy role box, both left-aligned. Box widths follow the text ink plus fixed
// padding. Anchor (x, y) = bottom-left of the role box. accent = name box, background = name text and role box.
//
// Motion (video frame numbers, 1-based at 50 fps, for the 5.8 s export):
// - name box wipes left to right, f12–f30; each name word slides in from the right and fades in, driven by
//   an After Effects "by words" range selector (WORDS_IN);
// - role box opens vertically from its center, f26–f50; role text appears at once on f41;
// - out: both boxes close vertically to their centers, f252–f276, while the words drop and fade by word
//   (WORDS_OUT). The out timing is pinned to the clip end, so a longer duration only lengthens the hold.
//
// "LT Formal 3" adds a third row (lines[1]) under the role. The mogrt has no third row, so it reuses the role
// row's style and gap and repeats the mogrt's own name-to-role stagger (EXTRA_DELAY) for its entrance; it
// leaves together with the other rows. The anchor stays the bottom-left of the lowest box.
import type { CaptionParams, Weight } from "../types";
import type { Ctx2D, Preset } from ".";
import { SAFE_RIGHT, fitFactor, fontString } from "./text";

const RATE = 50;
/** Length of the measured export; the out tables are placed relative to the end of the clip. */
const REF_FRAMES = 290;

// Progress tables, one value per video frame starting at frame index `at` (0-based). Measured, not fitted:
// the mogrt's curves are steep (After Effects bezier with ~100% influence) and slightly uneven.
const NAME_IN = { at: 11, v: [0, 0.0034, 0.0083, 0.0159, 0.0423, 0.0639, 0.0946, 0.1405, 0.22, 0.7799, 0.8593, 0.9053, 0.936, 0.9576, 0.9839, 0.9916, 0.9964, 0.9991, 1] };
const ROLE_IN = { at: 25, v: [0, 0.0013, 0.0038, 0.0064, 0.0113, 0.0256, 0.0355, 0.05, 0.066, 0.0896, 0.1705, 0.2465, 0.4998, 0.7536, 0.8318, 0.9103, 0.9347, 0.9516, 0.9671, 0.9773, 0.9896, 0.9947, 0.9973, 1] };
const NAME_OUT = { at: 251, v: [1, 0.9987, 0.9961, 0.9929, 0.9805, 0.9709, 0.9614, 0.947, 0.9283, 0.8719, 0.824, 0.7454, 0.5017, 0.2556, 0.1314, 0.0973, 0.0729, 0.0555, 0.0419, 0.0219, 0.0145, 0.0091, 0.0052, 0.0024, 0] };
const ROLE_OUT = { at: 251, v: [1, 0.9973, 0.9947, 0.9908, 0.9806, 0.9721, 0.9606, 0.9461, 0.9272, 0.8701, 0.8252, 0.746, 0.4998, 0.255, 0.1306, 0.0971, 0.074, 0.0559, 0.0416, 0.0221, 0.0152, 0.0101, 0.0064, 0.0038, 0] };
/** Range-selector position (0 → 1) for the name words coming in. */
const WORDS_IN = { at: 12, v: [0, 0.02, 0.045, 0.07, 0.0965, 0.1179, 0.1537, 0.1978, 0.2, 0.3038, 0.4995, 0.6954, 0.8003, 0.8023, 0.8455, 0.8812, 0.9109, 0.9358, 0.9756, 0.9915, 1] };
/** Range-selector position for the words leaving. Name values after f266 are extrapolated: the box is
 * under 15 px tall by then, too thin to measure. */
const NAME_WORDS_OUT = { at: 260, v: [0, 0.0039, 0.0209, 0.0413, 0.0653, 0.12, 0.16, 0.21, 0.27, 0.34, 0.42, 0.5, 0.6, 0.7, 0.8, 1] };
const ROLE_WORDS_OUT = { at: 259, v: [0, 0.0357, 0.1168, 0.2516, 0.5, 0.7634, 0.8832, 0.9643, 1] };
/** Role text pops in on this frame index. */
const ROLE_TEXT_AT = 40;
/** Third row entrance delay in frames: the mogrt's name-to-role stagger (f12 → f26). */
const EXTRA_DELAY = 14;

/** Slide distance of a word at selector amount 1, in px at scale 1. */
const SLIDE_IN = 127.5;
/** Drop distance of a leaving word at selector amount 1. */
const DROP_NAME = 65;
const DROP_ROLE = 31;

/** Sub-pixel left edge of both boxes and bottom edge of the role box relative to the integer anchor. */
const ANCHOR_DX = 0.18;
const ANCHOR_DY = 0.16;

// From the mogrt's text documents: name = Montserrat ExtraBold, role = Montserrat Bold with Faux Bold (drawn here
// as a stroke in the text color), both with Optical kerning. Canvas has only the font's own (metric) kerning, so
// size, tracking and word spacing were fitted to the reference frame instead. padL/padR are measured from Chrome's
// ink bounds so that, for the reference text, the text origin and box edges land where they are in the video.
const NAME: Row = { weight: 800, stroke: 0, size: 93.14, spacing: -1.2, wordSpacing: 0, boxH: 110.61, baseline: 12.85, padL: 14.57, padR: 53.47 };
const ROLE: Row = { weight: 700, stroke: 1.609, size: 62.31, spacing: 0.5, wordSpacing: 1.875, boxH: 69.2, baseline: 14.66, padL: 13.74, padR: 33.92 };
const GAP = 36.61;

interface Row {
  weight: Weight;
  /** Faux bold stroke width, px at scale 1. */
  stroke: number;
  size: number;
  spacing: number;
  wordSpacing: number;
  boxH: number;
  baseline: number;
  padL: number;
  padR: number;
}
const ROLE_TEXT = "#EFEFEF";

type Table = { at: number; v: number[] };

/** Linear sample of a per-frame table at fractional frame index f; clamps to the first and last value. */
function sample(tab: Table, f: number) {
  const i = f - tab.at;
  const n = tab.v.length - 1;
  if (i <= 0) return tab.v[0];
  if (i >= n) return tab.v[n];
  const k = Math.floor(i);
  return tab.v[k] + (tab.v[k + 1] - tab.v[k]) * (i - k);
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

function setFont(ctx: Ctx2D, p: CaptionParams, row: Row, k: number) {
  ctx.font = fontString(p.font, row.weight, row.size * k);
  ctx.letterSpacing = `${row.spacing * k}px`;
  ctx.wordSpacing = `${row.wordSpacing * k}px`;
}

/** Box width from the ink of the text, plus where the text origin sits inside the box. */
function layout(ctx: Ctx2D, p: CaptionParams, text: string, row: Row, k: number) {
  setFont(ctx, p, row, k);
  const m = ctx.measureText(text);
  const pad = p.scale; // padding scales with the design, not with the shrink-to-fit factor
  const width = m.actualBoundingBoxLeft + m.actualBoundingBoxRight + (row.padL + row.padR) * pad;
  return { width, origin: row.padL * pad + m.actualBoundingBoxLeft };
}

function fit(ctx: Ctx2D, p: CaptionParams) {
  const widths = [p.lines[0] ?? "", p.label, p.lines[1] ?? ""].map((text, i) =>
    text.trim() ? layout(ctx, p, text, i ? ROLE : NAME, p.scale).width : 0,
  );
  return fitFactor(widths, SAFE_RIGHT - p.x);
}

/** Draw the words of one row inside the clip, each with its own offset and opacity. */
function drawWords(
  ctx: Ctx2D,
  p: CaptionParams,
  row: Row,
  k: number,
  text: string,
  x: number,
  y: number,
  color: string,
  state: (i: number, n: number) => { dx: number; dy: number; alpha: number },
) {
  setFont(ctx, p, row, k);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = row.stroke * k;
  ctx.lineJoin = "miter";
  const words = text.split(" ");
  let prefix = "";
  words.forEach((w, i) => {
    const wx = x + (prefix ? ctx.measureText(prefix + " ").width : 0);
    prefix = prefix ? `${prefix} ${w}` : w;
    if (!w) return;
    const s = state(i, words.length);
    if (s.alpha <= 0) return;
    ctx.globalAlpha = s.alpha;
    ctx.fillText(w, wx + s.dx, y + s.dy);
    if (row.stroke > 0) ctx.strokeText(w, wx + s.dx, y + s.dy);
  });
  ctx.globalAlpha = 1;
}

/** Amount (0 → 1) for word i of n under an After Effects "by words" range selector at position s. */
const amount = (s: number, i: number, n: number) => clamp01(s * n - i);

function draw(ctx: Ctx2D, t: number, p: CaptionParams) {
  const name = p.lines[0]?.trim() ? p.lines[0] : "";
  const role = p.label.trim() ? p.label : "";
  const extra = p.lines[1]?.trim() ? p.lines[1] : "";
  if (!name && !role && !extra) return;
  const s = p.scale;
  const k = s * fit(ctx, p).factor;
  const f = t * RATE;
  const fOut = f - (p.duration * RATE - REF_FRAMES);
  const left = p.x + ANCHOR_DX * s;
  const lowest = p.y + ANCHOR_DY * s;
  const roleBottom = extra ? lowest - (ROLE.boxH + GAP) * s : lowest;
  const roleTop = roleBottom - ROLE.boxH * s;
  const nameBottom = roleTop - GAP * s;
  const nameTop = nameBottom - NAME.boxH * s;

  if (name) {
    const { width, origin } = layout(ctx, p, name, NAME, k);
    const wipe = sample(NAME_IN, f);
    const close = sample(NAME_OUT, fOut);
    const h = NAME.boxH * s * close;
    const top = (nameTop + nameBottom) / 2 - h / 2;
    if (wipe > 0 && h > 0) {
      ctx.save();
      ctx.fillStyle = p.accent;
      ctx.fillRect(left, top, width * wipe, h);
      // Text only where the box is, weighted by its edge coverage. clip() would snap the edges to whole pixels.
      ctx.globalCompositeOperation = "source-atop";
      const sIn = sample(WORDS_IN, f);
      const sOut = sample(NAME_WORDS_OUT, fOut);
      drawWords(ctx, p, NAME, k, name, left + origin, nameBottom - NAME.baseline * s, p.background, (i, n) => {
        const a = 1 - amount(sIn, i, n);
        const b = amount(sOut, i, n);
        return { dx: SLIDE_IN * k * a, dy: DROP_NAME * k * b, alpha: (1 - a) * (1 - b) };
      });
      ctx.restore();
    }
  }

  if (role) drawRoleRow(ctx, p, k, role, left, roleBottom, f, fOut);
  if (extra) drawRoleRow(ctx, p, k, extra, left, lowest, f - EXTRA_DELAY, fOut);
}

/** A navy row in the role style that opens from its vertical center; f is shifted for a delayed row. */
function drawRoleRow(ctx: Ctx2D, p: CaptionParams, k: number, text: string, left: number, bottom: number, f: number, fOut: number) {
  const s = p.scale;
  const { width, origin } = layout(ctx, p, text, ROLE, k);
  const h = ROLE.boxH * s * Math.min(sample(ROLE_IN, f), sample(ROLE_OUT, fOut));
  const top = bottom - (ROLE.boxH * s) / 2 - h / 2;
  if (h <= 0) return;
  ctx.save();
  ctx.fillStyle = p.background;
  ctx.fillRect(left, top, width, h);
  ctx.globalCompositeOperation = "source-atop";
  if (f >= ROLE_TEXT_AT) {
    const sOut = sample(ROLE_WORDS_OUT, fOut);
    drawWords(ctx, p, ROLE, k, text, left + origin, bottom - ROLE.baseline * s, ROLE_TEXT, (i, n) => {
      const b = amount(sOut, i, n);
      return { dx: 0, dy: DROP_ROLE * k * b, alpha: 1 - b };
    });
  }
  ctx.restore();
}

export const ltFormal: Preset = {
  id: "lt-formal",
  name: "Name & Title",
  fields: { label: "Title", lines: ["Name"] },
  defaults: {
    preset: "lt-formal",
    label: "Lorem Ipsum",
    lines: ["Lorem Ipsum Dolor Sit"],
    duration: 5.8,
    fps: 50,
    accent: "#FEFEFE",
    background: "#0A3473",
    font: "montserrat",
    scale: 0.77,
    x: 194,
    y: 968,
  },
  draw,
  fit,
  // The reference export has hard edges on every frame, including the 700 px/frame wipe.
  motionBlur: false,
  pinned: true,
};

export const ltFormal3: Preset = {
  ...ltFormal,
  id: "lt-formal-3",
  name: "Name, Title & Institution",
  fields: { label: "Title", lines: ["Name", "Institution"] },
  defaults: {
    ...ltFormal.defaults,
    preset: "lt-formal-3",
    label: "Consectetur Adipiscing Elit Sed Do",
    lines: ["Lorem Ipsum Dolor, Sit Amet", "Eiusmod Tempor Incididunt"],
    scale: 0.67,
  },
  pinned: true,
};
