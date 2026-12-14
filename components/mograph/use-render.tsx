"use client";

import { useEffect, useRef, useState } from "react";
import type { ToastKind } from "../feedback";
import { track } from "../../lib/analytics";
import { uniqueNames } from "../../lib/mograph/bulk";
import { clipFileName } from "../../lib/mograph/render/ffmpeg-args";
import { PRESETS } from "../../lib/mograph/presets";
import { renderClip } from "../../lib/mograph/render/render-clip";
import { zipEntry, zipParts, type ZipEntry } from "../../lib/mograph/render/zip";
import type { CaptionParams } from "../../lib/mograph/types";
import { RenderScreen, WIPE_MS, type RenderProgress } from "./render-screen";

/** How long the finished screen stays before it closes by itself. */
const OUTRO_MS = 2700;

type Screen = { params: CaptionParams; file: { name: string; size: string } | null; closing: boolean };

const sizeText = (bytes: number) => (bytes < 1e9 ? `${(bytes / 1e6).toFixed(1)} MB` : `${(bytes / 1e9).toFixed(1)} GB`);

const isAbort = (e: unknown) => e instanceof DOMException && e.name === "AbortError";
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000); // give the download time to start
}

/**
 * Renders clips behind the full-page render screen and downloads the result: `render([clip])` gives a .mov,
 * `render(clips, "name.zip")` renders them one after another into one archive.
 * Resolves to whether a file was downloaded.
 * Put `screen` somewhere in the page. `onRendered` gets the clips that are in the downloaded file.
 */
export function useRender(toast: (kind: ToastKind, message: string) => void, onRendered: (clips: CaptionParams[]) => void) {
  const [screen, setScreen] = useState<Screen | null>(null);
  const progress = useRef<RenderProgress>({ phase: "prepare", ratio: 0, startedAt: 0, clip: 0, clips: 1 });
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
    timers.current = [window.setTimeout(() => setScreen(null), WIPE_MS)];
  }

  async function render(clips: CaptionParams[], zipName?: string) {
    const ac = new AbortController();
    abortRef.current = ac;
    progress.current = { phase: "prepare", ratio: 0, startedAt: performance.now(), clip: 0, clips: clips.length };
    const names = uniqueNames(clips.map(clipFileName));
    const done: CaptionParams[] = [];
    const entries: ZipEntry[] = [];
    const failed: string[] = [];
    let cause: unknown; // of a failed clip, without its file name
    const stats = {
      template: PRESETS[clips[0].preset].name,
      kind: zipName ? ("bulk" as const) : ("single" as const),
      clips: clips.length,
      duration: clips[0].duration,
      fps: clips[0].fps,
      cpu_threads: navigator.hardwareConcurrency,
    };
    const seconds = () => Math.round((performance.now() - progress.current.startedAt) / 100) / 10;
    track("render_started", stats);
    try {
      let blob: Blob | undefined;
      for (const [clip, params] of clips.entries()) {
        Object.assign(progress.current, { clip, ratio: 0 });
        setScreen({ params, file: null, closing: false });
        try {
          blob = await renderClip(params, {
            signal: ac.signal,
            onProgress: (phase, ratio) => Object.assign(progress.current, { phase, ratio }),
          });
          if (zipName) entries.push(await zipEntry(names[clip], blob));
          done.push(params);
        } catch (e) {
          // one bad clip does not cost the others in the archive
          if (isAbort(e) || !zipName) throw e;
          cause = e;
          failed.push(`${names[clip]} (${message(e)})`);
        }
      }
      if (ac.signal.aborted) throw ac.signal.reason;
      if (done.length === 0) throw new Error(failed[0]);
      if (zipName) blob = new Blob(zipParts(entries), { type: "application/zip" });
      const name = zipName ?? names[0];
      const size = sizeText(blob!.size);
      download(blob!, name);
      setScreen({ params: done.at(-1)!, file: { name, size }, closing: false });
      onRendered(done);
      track("render_finished", { ...stats, seconds: seconds(), failed_clips: failed.length });
      toast("success", `Done: ${name} (${zipName ? `${done.length} clips, ` : ""}${size})`);
      if (failed.length > 0) toast("error", `Not in the zip, because they failed: ${failed.join(", ")}`);
      timers.current = [window.setTimeout(close, OUTRO_MS)];
      return true;
    } catch (e) {
      if (isAbort(e)) {
        track("render_cancelled", { ...stats, seconds: seconds() });
        toast("info", "Render cancelled");
      } else {
        track("render_failed", { ...stats, seconds: seconds(), error: message(cause ?? e) });
        toast("error", `Render failed: ${message(e)}`);
      }
      close();
      return false;
    } finally {
      abortRef.current = null;
    }
  }

  return {
    render,
    rendering: screen !== null,
    screen: screen && (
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
    ),
  };
}
