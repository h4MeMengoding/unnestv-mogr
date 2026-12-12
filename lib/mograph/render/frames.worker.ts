// Draws one frame per message on an OffscreenCanvas and posts it back as raw yuva444p10le for ffmpeg.
// Uses a float16 canvas when the browser supports it, so dark gradients fading to transparent
// keep their precision (8-bit canvases band them). Frames in motion are motion-blurred.
import { loadFont } from "../fonts";
import { PRESETS } from "../presets";
import type { Ctx2D } from "../presets";
import type { CaptionParams } from "../types";
import { sampleTimes } from "./motion-blur";
import { hashPixels, toYuva444p10 } from "./pixels";
import { matchSliceEndAlpha } from "./prores-fix";

/** `needRaw`: send the pixels even if this worker sent them before. */
export type WorkerIn = { params: CaptionParams; n: number; needRaw?: boolean };
export type WorkerOut =
  /** `raw` is left out when this worker has already sent a frame with the same hash. */
  | { type: "frame"; hash: string; raw?: Uint16Array<ArrayBuffer> }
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

const out = makeCanvas();
const scratch = makeCanvas();
const sent = new Set<string>();

function drawFrame(params: CaptionParams, n: number) {
  const { draw, motionBlur = true } = PRESETS[params.preset];
  const paint = (ctx: Ctx2D, t: number) => {
    ctx.save();
    draw(ctx, t, params);
    ctx.restore();
  };
  const times = motionBlur ? sampleTimes(n, params.fps, params.duration) : [n / params.fps];
  const ctx = out.ctx;
  ctx.clearRect(0, 0, W, H);
  if (times.length === 1) return paint(ctx, times[0]);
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

/** The frame's pixels, straight alpha, as 32-bit words. */
function readPixels() {
  const settings = out.deep ? ({ pixelFormat: "rgba-float16" } as ImageDataSettings) : undefined;
  const { buffer, byteOffset, byteLength } = out.ctx.getImageData(0, 0, W, H, settings).data;
  matchSliceEndAlpha(out.deep ? new Uint16Array(buffer, byteOffset, byteLength / 2) : new Uint8Array(buffer, byteOffset, byteLength), W, H);
  return new Uint32Array(buffer, byteOffset, byteLength / 4);
}

scope.onmessage = async ({ data: { params, n, needRaw } }: MessageEvent<WorkerIn>) => {
  try {
    await loadFont(scope.fonts, params.font);
    drawFrame(params, n);
    const words = readPixels();
    const hash = hashPixels(words, W, H);
    if (sent.has(hash) && !needRaw) return post({ type: "frame", hash });
    sent.add(hash);
    const raw = toYuva444p10(words, W, H);
    post({ type: "frame", hash, raw }, [raw.buffer]);
  } catch (e) {
    post({ type: "error", message: e instanceof Error ? e.message : String(e) });
  }
};
