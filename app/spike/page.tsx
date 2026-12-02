"use client";

// Throwaway feasibility spike (plan Task 2). Deleted in Task 9.
import { useState } from "react";
import { FFmpeg } from "@ffmpeg/ffmpeg";

const ARGS = (fps: number) => [
  "-framerate", String(fps), "-i", "f%05d.png",
  "-vf", "scale=out_color_matrix=bt709:out_range=tv",
  "-c:v", "prores_ks", "-profile:v", "4444", "-pix_fmt", "yuva444p10le", "-alpha_bits", "16", "-vendor", "apl0",
  "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "out.mov",
];

export default function Spike() {
  const [log, setLog] = useState<string[]>([]);
  const add = (s: string) => setLog((l) => [...l, s]);

  async function run() {
    const ff = new FFmpeg();
    const mt = crossOriginIsolated && !location.search.includes("st");
    const base = `${location.origin}/ffmpeg/${mt ? "core-mt" : "core"}`;
    const t0 = performance.now();
    await ff.load({
      classWorkerURL: `${location.origin}/ffmpeg/class/worker.js`,
      coreURL: `${base}/ffmpeg-core.js`,
      wasmURL: `${base}/ffmpeg-core.wasm`,
      ...(mt ? { workerURL: `${base}/ffmpeg-core.worker.js` } : {}),
    });
    add(`load ${mt ? "mt" : "st"}: ${Math.round(performance.now() - t0)} ms`);

    let banner = "";
    ff.on("log", ({ message }) => { banner += message + "\n"; (window as unknown as { __last: string }).__last = message; });
    await ff.exec(["-hide_banner", "-encoders"]);
    add(`prores_ks tersedia: ${banner.includes("prores_ks")}`);

    const fps = 50, total = Number(new URLSearchParams(location.search).get("n") ?? 500);
    const canvas = new OffscreenCanvas(1920, 1080);
    const ctx = canvas.getContext("2d")!;
    let bytes = 0;
    const t1 = performance.now();
    for (let n = 0; n < total; n++) {
      ctx.clearRect(0, 0, 1920, 1080);
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      ctx.fillRect(100 + n * 3, 850, 600, 140);
      const png = new Uint8Array(await (await canvas.convertToBlob({ type: "image/png" })).arrayBuffer());
      bytes += png.length;
      await ff.writeFile(`f${String(n).padStart(5, "0")}.png`, png);
    }
    const t2 = performance.now();
    add(`gambar+png ${total} frame: ${Math.round(t2 - t1)} ms, total PNG ${(bytes / 1e6).toFixed(1)} MB`);

    const extra = (new URLSearchParams(location.search).get("x") ?? "").split(",").filter(Boolean);
    await ff.exec([...extra, ...ARGS(fps)]);
    const t3 = performance.now();
    const out = (await ff.readFile("out.mov")) as Uint8Array;
    add(`encode: ${Math.round(t3 - t2)} ms, out.mov ${(out.length / 1e6).toFixed(1)} MB`);
    add(`TOTAL: ${Math.round(t3 - t1)} ms; heap ${Math.round(((performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0) / 1e6)} MB`);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([out.slice().buffer], { type: "video/quicktime" }));
    a.download = "spike.mov";
    a.click();
    ff.terminate();
  }

  return (
    <main style={{ padding: 24, fontFamily: "monospace" }}>
      <button id="run" onClick={() => run().catch((e) => add(`ERROR ${e}`))}>Jalankan spike</button>
      <pre id="log">{log.join("\n")}</pre>
    </main>
  );
}
