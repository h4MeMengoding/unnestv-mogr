import { FFmpeg } from "@ffmpeg/ffmpeg";
import { clamp01 } from "../easing";
import type { CaptionParams } from "../types";
import { buildArgs, frameCount, frameName } from "./ffmpeg-args";
import { patchProresHeaders } from "./prores-fix";
import type { WorkerIn, WorkerOut } from "./frames.worker";

export type RenderPhase = "prepare" | "draw" | "encode";

const aborted = () => new DOMException("Render cancelled", "AbortError");

/** Render one clip to a ProRes 4444 .mov entirely in this browser. */
export async function renderClip(
  p: CaptionParams,
  opts: { onProgress(phase: RenderPhase, ratio: number): void; signal: AbortSignal },
): Promise<Blob> {
  const { onProgress, signal } = opts;
  const total = frameCount(p.duration, p.fps);
  const ff = new FFmpeg();
  const workers: Worker[] = [];
  try {
    if (signal.aborted) throw aborted();
    onProgress("prepare", 0);
    // Core and class worker are served from public/ (same-origin for COEP; bundlers break the worker's import()).
    const mt = crossOriginIsolated;
    const base = `${location.origin}/ffmpeg/${mt ? "core-mt" : "core"}`;
    await ff.load(
      {
        classWorkerURL: `${location.origin}/ffmpeg/class/worker.js`,
        coreURL: `${base}/ffmpeg-core.js`,
        wasmURL: `${base}/ffmpeg-core.wasm`,
        ...(mt ? { workerURL: `${base}/ffmpeg-core.worker.js` } : {}),
      },
      { signal },
    );

    // frames are independent, so several workers draw and PNG-encode them in parallel (frame n goes to worker n % count)
    const count = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 2));
    for (let k = 0; k < count; k++) workers.push(new Worker(new URL("./frames.worker.ts", import.meta.url), { type: "module" }));
    await new Promise<void>((resolve, reject) => {
      let written = 0;
      let failed = false;
      const fail = (e: unknown) => {
        failed = true;
        reject(e);
      };
      signal.addEventListener("abort", () => fail(aborted()), { once: true });
      workers.forEach((w, k) => {
        w.onerror = (e) => fail(new Error(e.message || "Frame worker failed"));
        w.onmessage = ({ data }: MessageEvent<WorkerOut>) => {
          if (failed) return;
          if (data.type === "error") return fail(new Error(data.message));
          if (data.type !== "frame") return;
          ff.writeFile(frameName(data.n), new Uint8Array(data.png)).then(() => {
            written++;
            onProgress("draw", written / total);
            if (written === total) resolve();
          }, fail);
        };
        w.postMessage({ params: p, total, start: k, step: count } satisfies WorkerIn);
      });
    });

    ff.on("progress", ({ progress }) => onProgress("encode", clamp01(progress)));
    const code = await ff.exec(buildArgs(p.fps), -1, { signal });
    if (code !== 0) throw new Error(`Encoding failed (code ${code})`);
    // the class worker transfers a plain ArrayBuffer, so no copy is needed for the Blob
    const data = (await ff.readFile("out.mov", "binary", { signal })) as Uint8Array<ArrayBuffer>;
    // free the in-memory file system (PNGs + out.mov) before the Blob takes another copy
    ff.terminate();
    if (signal.aborted) throw aborted();
    patchProresHeaders(data, total); // Apple/Premiere read the alpha only after this
    onProgress("encode", 1);
    return new Blob([data], { type: "video/quicktime" });
  } catch (e) {
    throw signal.aborted ? aborted() : e;
  } finally {
    // terminating the ffmpeg worker frees its whole in-memory file system
    for (const w of workers) w.terminate();
    ff.terminate();
  }
}
