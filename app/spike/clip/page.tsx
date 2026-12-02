"use client";

// Throwaway manual check for renderClip (plan Task 5). Deleted in Task 9.
import { useState } from "react";
import { PRESETS } from "@/lib/mograph/presets";
import { renderClip } from "@/lib/mograph/render/render-clip";
import { clipFileName } from "@/lib/mograph/render/ffmpeg-args";

export default function ClipSpike() {
  const [log, setLog] = useState("");
  async function run() {
    const p = PRESETS["caption-berita"].defaults;
    const t0 = performance.now();
    const blob = await renderClip(p, { onProgress: () => {}, signal: new AbortController().signal });
    setLog(`ok ${Math.round(performance.now() - t0)} ms ${blob.size} bytes`);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = clipFileName(p);
    a.click();
  }
  return (
    <main style={{ padding: 24, fontFamily: "monospace" }}>
      <button id="run" onClick={() => run().catch((e) => setLog(`ERROR ${e}`))}>renderClip</button>
      <pre id="log">{log}</pre>
    </main>
  );
}
