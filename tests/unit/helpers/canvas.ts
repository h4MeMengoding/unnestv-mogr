import { GlobalFonts, createCanvas, loadImage } from "@napi-rs/canvas";
import { FONTS } from "@/lib/mograph/fonts";
import type { FontId } from "@/lib/mograph/types";
import type { Ctx2D } from "@/lib/mograph/presets";

export const W = 1920;
export const H = 1080;

export function registerFont(id: FontId) {
  for (const w of [400, 600, 700] as const) {
    GlobalFonts.registerFromPath(`public${FONTS[id].url(w)}`, FONTS[id].family);
  }
}

export function frame(draw: (ctx: Ctx2D) => void) {
  const c = createCanvas(W, H);
  const ctx = c.getContext("2d");
  draw(ctx as unknown as Ctx2D);
  return { canvas: c, data: ctx.getImageData(0, 0, W, H).data };
}

/** Count pixels in a rectangle whose alpha passes the predicate. */
export function countAlpha(data: Uint8ClampedArray, x0: number, y0: number, x1: number, y1: number, pred: (a: number) => boolean) {
  let n = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (pred(data[(y * W + x) * 4 + 3])) n++;
  return n;
}

export function pixel(data: Uint8ClampedArray, x: number, y: number) {
  const i = (y * W + x) * 4;
  return [data[i], data[i + 1], data[i + 2], data[i + 3]];
}

/** Alpha channel downscaled to 240×135, for coarse visual comparison. */
export async function smallAlpha(src: Parameters<typeof loadImage>[0] | ReturnType<typeof createCanvas>) {
  const img = "getContext" in (src as object) ? (src as ReturnType<typeof createCanvas>) : await loadImage(src as Parameters<typeof loadImage>[0]);
  const c = createCanvas(240, 135);
  const ctx = c.getContext("2d");
  ctx.drawImage(img as never, 0, 0, 240, 135);
  const d = ctx.getImageData(0, 0, 240, 135).data;
  return Array.from({ length: 240 * 135 }, (_, i) => d[i * 4 + 3]);
}
