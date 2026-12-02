import { FFmpeg } from "@ffmpeg/ffmpeg";
import { clamp01 } from "../easing";
import type { CaptionParams } from "../types";
import { buildArgs, frameCount, frameName } from "./ffmpeg-args";
import type { WorkerIn, WorkerOut } from "./frames.worker";

export type RenderPhase = "persiapan" | "gambar" | "encode";

const aborted = () => new DOMException("Render dibatalkan", "AbortError");

/** Render one clip to a ProRes 4444 .mov entirely in this browser. */
export async function renderClip(
  p: CaptionParams,
  opts: { onProgress(phase: RenderPhase, ratio: number): void; signal: AbortSignal },
): Promise<Blob> {
  const { onProgress, signal } = opts;
  const total = frameCount(p.duration, p.fps);
  const ff = new FFmpeg();
  let worker: Worker | undefined;
  try {
    if (signal.aborted) throw aborted();
    onProgress("persiapan", 0);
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

    worker = new Worker(new URL("./frames.worker.ts", import.meta.url), { type: "module" });
    const w = worker;
    await new Promise<void>((resolve, reject) => {
      let written = 0;
      let failed = false;
      const fail = (e: unknown) => {
        failed = true;
        reject(e);
      };
      signal.addEventListener("abort", () => fail(aborted()), { once: true });
      w.onerror = (e) => fail(new Error(e.message || "Worker gambar gagal"));
      w.onmessage = ({ data }: MessageEvent<WorkerOut>) => {
        if (failed) return;
        if (data.type === "error") return fail(new Error(data.message));
        if (data.type !== "frame") return;
        ff.writeFile(frameName(data.n), new Uint8Array(data.png)).then(() => {
          written++;
          onProgress("gambar", written / total);
          if (written === total) resolve();
        }, fail);
      };
      w.postMessage({ params: p, total } satisfies WorkerIn);
    });

    ff.on("progress", ({ progress }) => onProgress("encode", clamp01(progress)));
    const code = await ff.exec(buildArgs(p.fps), -1, { signal });
    if (code !== 0) throw new Error(`Encode gagal (kode ${code})`);
    // the class worker transfers a plain ArrayBuffer, so no copy is needed for the Blob
    const data = (await ff.readFile("out.mov", "binary", { signal })) as Uint8Array<ArrayBuffer>;
    // free the in-memory file system (PNGs + out.mov) before the Blob takes another copy
    ff.terminate();
    if (signal.aborted) throw aborted();
    onProgress("encode", 1);
    return new Blob([data], { type: "video/quicktime" });
  } catch (e) {
    throw signal.aborted ? aborted() : e;
  } finally {
    // terminating the ffmpeg worker frees its whole in-memory file system
    worker?.terminate();
    ff.terminate();
  }
}
