// Favicon frames. Same shape and timing as the header's brand icon (brand-icon.tsx, globals.css): change them together.
import { clamp01, easeInOutCubic } from "./mograph/easing";

const FRAMES = 40;
export const FRAME_MS = 100; // 40 frames = the 4 s loop

/** 0 to 1 while the loop goes from `a` to `b`, back to 0 from `c` to `d`. */
const wipe = (p: number, a: number, b: number, c: number, d: number) =>
  easeInOutCubic(clamp01((p - a) / (b - a))) * (1 - easeInOutCubic(clamp01((p - c) / (d - c))));

export function brandSvg(p: number) {
  const bar = 12 * wipe(p, 0, 0.12, 0.9, 1);
  const line = 11 * wipe(p, 0.08, 0.24, 0.8, 0.92);
  const line2 = 7 * wipe(p, 0.14, 0.3, 0.76, 0.88);
  const n = (v: number) => +v.toFixed(2);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><rect width="20" height="20" rx="5" fill="#003c33"/><g fill="#edfce9">` +
    `<rect x="2" y="${n(10 - bar / 2)}" width="3" height="${n(bar)}" rx="1.5"/>` +
    `<rect x="7" y="5" width="${n(line)}" height="4" rx="1.5"/>` +
    `<rect x="7" y="11" width="${n(line2)}" height="4" rx="1.5" opacity=".65"/></g></svg>`
  );
}

const url = (p: number) => `data:image/svg+xml,${encodeURIComponent(brandSvg(p))}`;

/** A fixed set of URLs, because browsers store every favicon URL they see. */
export const FAVICONS = Array.from({ length: FRAMES }, (_, i) => url(i / FRAMES));

/** The finished pose, also in public/icon.svg. */
export const FAVICON_STILL = url(0.5);
