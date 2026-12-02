// Draws every frame of a clip on an OffscreenCanvas and posts it back as PNG bytes.
import { loadFont } from "../fonts";
import { PRESETS } from "../presets";
import type { CaptionParams } from "../types";

export type WorkerIn = { params: CaptionParams; total: number };
export type WorkerOut =
  | { type: "frame"; n: number; png: ArrayBuffer }
  | { type: "done" }
  | { type: "error"; message: string };

const scope = self as unknown as DedicatedWorkerGlobalScope & { fonts: FontFaceSet };
const post = (msg: WorkerOut, transfer: Transferable[] = []) => scope.postMessage(msg, transfer);

scope.onmessage = async ({ data }: MessageEvent<WorkerIn>) => {
  try {
    const { params, total } = data;
    await loadFont(scope.fonts, params.font);
    const canvas = new OffscreenCanvas(1920, 1080);
    const ctx = canvas.getContext("2d")!;
    const draw = PRESETS[params.preset].draw;
    for (let n = 0; n < total; n++) {
      ctx.clearRect(0, 0, 1920, 1080);
      draw(ctx, n / params.fps, params);
      const png = await (await canvas.convertToBlob({ type: "image/png" })).arrayBuffer();
      post({ type: "frame", n, png }, [png]);
    }
    post({ type: "done" });
  } catch (e) {
    post({ type: "error", message: e instanceof Error ? e.message : String(e) });
  }
};
