// Draws every frame of a clip on an OffscreenCanvas and posts it back as PNG bytes.
// Uses a float16 canvas + 16-bit PNG when the browser supports it, so dark gradients fading to
// transparent keep their precision (8-bit canvases band them). Frames in motion are motion-blurred.
import { loadFont } from "../fonts";
import { PRESETS } from "../presets";
import type { Ctx2D } from "../presets";
import type { CaptionParams } from "../types";
import { sampleTimes } from "./motion-blur";
import { encodePng16Half } from "./png16";
import { matchSliceEndAlpha } from "./prores-fix";

/** Draw frames start, start + step, … below total. */
export type WorkerIn = { params: CaptionParams; total: number; start: number; step: number };
export type WorkerOut =
  | { type: "frame"; n: number; png: ArrayBuffer }
  | { type: "done" }
  | { type: "error"; message: string };

const W = 1920;
const H = 1080;
const scope = self as unknown as DedicatedWorkerGlobalScope & { fonts: FontFaceSet };
const post = (msg: WorkerOut, transfer: Transferable[] = []) => scope.postMessage(msg, transfer);

function makeCanvas() {
  const canvas = new OffscreenCanvas(W, H);
  const ctx = canvas.getContext("2d", { colorType: "float16" } as CanvasRenderingContext2DSettings)!;
  const attrs = (ctx as unknown as { getContextAttributes?(): { colorType?: string } }).getContextAttributes?.();
  const deep = attrs?.colorType === "float16";
  return { canvas, ctx, deep };
}

scope.onmessage = async ({ data }: MessageEvent<WorkerIn>) => {
  try {
    const { params, total, start, step } = data;
    await loadFont(scope.fonts, params.font);
    const out = makeCanvas();
    const scratch = makeCanvas();
    const { draw, motionBlur = true } = PRESETS[params.preset];
    const paint = (ctx: Ctx2D, t: number) => {
      ctx.save();
      draw(ctx, t, params);
      ctx.restore();
    };

    for (let n = start; n < total; n += step) {
      const times = motionBlur ? sampleTimes(n, params.fps, params.duration) : [n / params.fps];
      const ctx = out.ctx;
      ctx.clearRect(0, 0, W, H);
      if (times.length === 1) paint(ctx, times[0]);
      else {
        // average the sub-frames: premultiplied sum of each at 1/N
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 1 / times.length;
        for (const t of times) {
          scratch.ctx.clearRect(0, 0, W, H);
          paint(scratch.ctx, t);
          ctx.drawImage(scratch.canvas, 0, 0);
        }
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
      }

      let png: ArrayBuffer;
      if (out.deep) {
        const img = ctx.getImageData(0, 0, W, H, { pixelFormat: "rgba-float16" } as ImageDataSettings);
        const data = img.data as unknown as { buffer: ArrayBuffer; byteOffset: number; length: number };
        const bits = new Uint16Array(data.buffer, data.byteOffset, data.length);
        matchSliceEndAlpha(bits, W, H);
        png = (await encodePng16Half(bits, W, H)).buffer as ArrayBuffer;
      } else {
        const img = ctx.getImageData(0, 0, W, H);
        matchSliceEndAlpha(img.data, W, H);
        ctx.putImageData(img, 0, 0);
        png = await (await out.canvas.convertToBlob({ type: "image/png" })).arrayBuffer();
      }
      post({ type: "frame", n, png }, [png]);
    }
    post({ type: "done" });
  } catch (e) {
    post({ type: "error", message: e instanceof Error ? e.message : String(e) });
  }
};
