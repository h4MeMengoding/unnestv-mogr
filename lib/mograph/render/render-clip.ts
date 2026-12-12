import { FFmpeg } from "@ffmpeg/ffmpeg";
import { laneCount } from "../capability";
import type { CaptionParams } from "../types";
import { buildArgs, frameCount } from "./ffmpeg-args";
import type { WorkerIn, WorkerOut } from "./frames.worker";
import { joinMov } from "./mov";
import { takeProresFrame } from "./prores-fix";

export type RenderPhase = "prepare" | "render";

/** ffmpeg.wasm loses a little stack on every exec() and dies at about 147, so a fresh one takes over before that. */
const MAX_EXECS = 100;

const aborted = () => new DOMException("Render cancelled", "AbortError");

/** One message in, one message out. */
const drawFrame = (worker: Worker, msg: WorkerIn) =>
  new Promise<Extract<WorkerOut, { type: "frame" }>>((resolve, reject) => {
    worker.onerror = (e) => reject(new Error(e.message || "Frame worker failed"));
    worker.onmessage = ({ data }: MessageEvent<WorkerOut>) =>
      data.type === "error" ? reject(new Error(data.message)) : resolve(data);
    worker.postMessage(msg);
  });

/** The 31 MB core, fetched once for all lanes: parallel requests for it make Chrome's disk cache fail. */
async function fetchCore(signal: AbortSignal) {
  const res = await fetch("/ffmpeg/core/ffmpeg-core.wasm", { signal });
  if (!res.ok) throw new Error(`Could not load the encoder (HTTP ${res.status})`);
  return URL.createObjectURL(await res.blob());
}

/**
 * Render one clip to a ProRes 4444 .mov entirely in this browser.
 * Several lanes run in parallel, each with its own draw worker and single-thread ffmpeg. A lane takes the next
 * frame, draws it and encodes it alone; ProRes frames do not depend on each other. A frame whose pixels were
 * seen before (most of the hold in most designs) reuses that frame's encoded bytes.
 * A lane that fails, usually for lack of memory, hands its frame back and stops; the render goes on with the rest.
 */
export async function renderClip(
  p: CaptionParams,
  opts: { onProgress(phase: RenderPhase, ratio: number): void; signal: AbortSignal },
): Promise<Blob> {
  const { onProgress, signal } = opts;
  if (signal.aborted) throw aborted();
  onProgress("prepare", 0);
  const total = frameCount(p.duration, p.fps);
  const args = buildArgs(p.fps);
  const encoders: FFmpeg[] = [];
  const workers: Worker[] = [];
  const encoded = new Map<string, Promise<Uint8Array<ArrayBuffer>>>(); // by pixel hash
  const hashes = new Array<string>(total); // by frame
  const todo = Array.from({ length: total }, (_, n) => n);
  let template: Uint8Array | undefined;
  let done = 0;
  let stopped = false;

  async function loadEncoder(wasmURL: string) {
    if (stopped) throw aborted(); // a lane that was still running when the render ended
    const ff = new FFmpeg();
    encoders.push(ff);
    // Core and class worker are served from public/ (same-origin for COEP; bundlers break the worker's import()).
    const base = `${location.origin}/ffmpeg`;
    await ff.load({ classWorkerURL: `${base}/class/worker.js`, coreURL: `${base}/core/ffmpeg-core.js`, wasmURL });
    return ff;
  }

  async function encode(ff: FFmpeg, raw: Uint16Array<ArrayBuffer>) {
    await ff.writeFile("frame.yuv", new Uint8Array(raw.buffer));
    const code = await ff.exec(args);
    if (code !== 0) throw new Error(`Encoding failed (code ${code})`);
    // the class worker transfers a plain ArrayBuffer
    const mov = (await ff.readFile("out.mov")) as Uint8Array<ArrayBuffer>;
    template ??= mov;
    return takeProresFrame(mov); // Apple/Premiere read the alpha only after this
  }

  async function lane(wasmURL: string) {
    const worker = new Worker(new URL("./frames.worker.ts", import.meta.url), { type: "module" });
    workers.push(worker);
    let ff: FFmpeg | undefined;
    let execs = 0;
    let n: number | undefined;
    let mine: { hash: string; frame: Promise<Uint8Array<ArrayBuffer>> } | undefined; // what this lane is encoding
    try {
      while (todo.length > 0) {
        if (!ff || execs === MAX_EXECS) {
          ff?.terminate();
          ff = await loadEncoder(wasmURL);
          execs = 0;
          continue; // other lanes moved on meanwhile
        }
        mine = undefined;
        n = todo.shift()!;
        let drawn = await drawFrame(worker, { params: p, n });
        if (!encoded.has(drawn.hash)) {
          // this worker sent these pixels before, but encoding them failed
          if (!drawn.raw) drawn = await drawFrame(worker, { params: p, n, needRaw: true });
          execs++;
          mine = { hash: drawn.hash, frame: encode(ff, drawn.raw!) };
          encoded.set(mine.hash, mine.frame);
          await mine.frame;
        }
        hashes[n] = drawn.hash;
        n = undefined;
        onProgress("render", ++done / total);
      }
    } catch (e) {
      if (mine && encoded.get(mine.hash) === mine.frame) encoded.delete(mine.hash);
      if (n !== undefined) todo.unshift(n);
      worker.terminate();
      ff?.terminate();
      throw e;
    }
  }

  let wasmURL = "";
  try {
    wasmURL = await fetchCore(signal);
    if (signal.aborted) throw aborted();
    const cancel = new Promise<never>((_, reject) => signal.addEventListener("abort", () => reject(aborted()), { once: true }));
    await Promise.race([Promise.allSettled(Array.from({ length: laneCount(navigator) }, () => lane(wasmURL))), cancel]);
    // Frames handed back after the other lanes were done, or every lane failed: one last lane, alone, gives the real error.
    if (todo.length > 0) await Promise.race([lane(wasmURL), cancel]);
    const frames = await Promise.all(hashes.map((h) => encoded.get(h)!));
    return new Blob(joinMov(template!, frames), { type: "video/quicktime" });
  } catch (e) {
    throw signal.aborted ? aborted() : e;
  } finally {
    stopped = true;
    for (const w of workers) w.terminate();
    for (const ff of encoders) ff.terminate();
    URL.revokeObjectURL(wasmURL);
  }
}
