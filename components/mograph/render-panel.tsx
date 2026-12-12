"use client";

import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import type { ToastKind } from "../feedback";
import { clipFileName } from "../../lib/mograph/render/ffmpeg-args";
import { renderClip } from "../../lib/mograph/render/render-clip";
import type { CaptionParams } from "../../lib/mograph/types";
import { button } from "../../lib/ui";
import { RenderScreen, WIPE_MS, type RenderProgress } from "./render-screen";

/** How long the finished screen stays before it closes by itself. */
const OUTRO_MS = 2700;

type Screen = { params: CaptionParams; file: { name: string; size: string } | null; closing: boolean };

export function RenderPanel({
  params,
  toast,
  onRendering,
}: {
  params: CaptionParams;
  toast: (kind: ToastKind, message: string) => void;
  /** The screen covers the page: true while it is up. */
  onRendering: (on: boolean) => void;
}) {
  const [screen, setScreen] = useState<Screen | null>(null);
  const progress = useRef<RenderProgress>({ phase: "prepare", ratio: 0, startedAt: 0 });
  const abortRef = useRef<AbortController | null>(null);
  const timers = useRef<number[]>([]);
  // leaving the page must not leave a render running in the background
  useEffect(
    () => () => {
      abortRef.current?.abort();
      timers.current.forEach(clearTimeout);
    },
    [],
  );

  function close() {
    timers.current.forEach(clearTimeout);
    setScreen((s) => s && { ...s, closing: true });
    timers.current = [
      window.setTimeout(() => {
        setScreen(null);
        onRendering(false);
      }, WIPE_MS),
    ];
  }

  async function start() {
    const ac = new AbortController();
    abortRef.current = ac;
    progress.current = { phase: "prepare", ratio: 0, startedAt: performance.now() };
    setScreen({ params, file: null, closing: false });
    onRendering(true);
    try {
      const blob = await renderClip(params, {
        signal: ac.signal,
        onProgress(phase, ratio) {
          progress.current.phase = phase;
          progress.current.ratio = ratio;
        },
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = clipFileName(params);
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000); // give the download time to start
      const size = `${(blob.size / 1e6).toFixed(1)} MB`;
      setScreen({ params, file: { name: a.download, size }, closing: false });
      toast("success", `Done: ${a.download} (${size})`);
      timers.current = [window.setTimeout(close, OUTRO_MS)];
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") toast("info", "Render cancelled");
      else toast("error", `Render failed: ${e instanceof Error ? e.message : String(e)}`);
      close();
    } finally {
      abortRef.current = null;
    }
  }

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <p className="text-[13px] leading-5 text-[#69737c]">
        1920×1080 · {params.fps} fps · {params.duration} s · ProRes 4444 with alpha. Rendered on this device, nothing is
        uploaded.
      </p>
      <button type="button" className={button.controlPrimary} disabled={!!screen} onClick={start}>
        <Download size={15} />
        Render .mov
      </button>
      {screen && (
        <RenderScreen
          params={screen.params}
          progress={progress}
          file={screen.file}
          closing={screen.closing}
          onDismiss={() => {
            if (abortRef.current) abortRef.current.abort();
            else if (!screen.closing) close();
          }}
        />
      )}
    </div>
  );
}
