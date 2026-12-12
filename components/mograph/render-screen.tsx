"use client";

import { useEffect, useRef, type RefObject } from "react";
import { FONTS, loadFont } from "../../lib/mograph/fonts";
import { PRESETS } from "../../lib/mograph/presets";
import { clipFileName } from "../../lib/mograph/render/ffmpeg-args";
import type { RenderPhase } from "../../lib/mograph/render/render-clip";
import type { CaptionParams } from "../../lib/mograph/types";
import { BrandWordmark } from "./brand-icon";

/** `ratio` is the progress of clip number `clip` (from 0) out of `clips`. */
export type RenderProgress = { phase: RenderPhase; ratio: number; startedAt: number; clip: number; clips: number };

const timeLeft = (s: number) => (s < 90 ? `${Math.ceil(s)} s left` : `${Math.round(s / 60)} min left`);

/** How long the wipe in and out takes; matches .render-screen in globals.css. */
export const WIPE_MS = 450;

/** Percent, file name and time left. Drawn twice: light on the empty bar, dark on its gold fill. */
function BarText({ className }: { className: string }) {
  return (
    <div className={`absolute inset-0 flex items-center gap-4 px-5 sm:gap-7 sm:px-8 ${className}`}>
      <span data-text="percent" className="w-[2.6em] shrink-0 text-3xl font-extrabold tabular-nums tracking-[-0.03em] sm:text-5xl">
        0%
      </span>
      <span data-text="name" className="min-w-0 flex-1 truncate text-sm font-bold sm:text-xl" />
      <span data-text="left" className="shrink-0 text-sm font-semibold tabular-nums sm:text-base" />
    </div>
  );
}

/**
 * Full-page screen shown while a clip renders: the clip plays in step with the render above one thick bar
 * that fills with gold. At the end the gold rises over the whole page and the MOGR wordmark draws on it.
 * Progress comes in through a ref and is drawn once per animation frame, so it costs the render no React updates.
 */
export function RenderScreen({
  params,
  progress,
  file,
  closing,
  onDismiss,
}: {
  params: CaptionParams;
  progress: RefObject<RenderProgress>;
  /** Set once the clip is ready. */
  file: { name: string; size: string } | null;
  closing: boolean;
  /** Cancel while rendering, close afterwards. */
  onDismiss: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const stageRef = useRef<HTMLCanvasElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const shownRef = useRef(0); // overall progress on screen; carries on from clip to clip
  const done = file !== null;

  useEffect(() => {
    const dialog = dialogRef.current!;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!dialog.open) dialog.showModal();
    dialog.focus(); // not the Cancel button: a stray space or enter must not stop the render
    loadFont(document.fonts, "montserrat").catch(() => {}); // the screen's own lettering; a fallback font is fine
    return () => {
      dialog.close();
      opener?.focus();
    };
  }, []);

  useEffect(() => {
    if (done || closing) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const { draw } = PRESETS[params.preset];
    const stage = stageRef.current!.getContext("2d")!;
    const bar = barRef.current!;
    const write = (name: string, text: string) =>
      bar.querySelectorAll(`[data-text="${name}"]`).forEach((e) => {
        if (e.textContent !== text) e.textContent = text;
      });
    let request = 0;
    let last = performance.now();
    let painted = -1;
    let paintedAt = -Infinity;
    let slowness = 16; // average time between ticks; high when the browser draws without a GPU

    const tick = (now: number) => {
      const { phase, startedAt, clip, clips } = progress.current;
      const ratio = (clip + progress.current.ratio) / clips;
      // follows the real ratio smoothly; frames finish in bursts
      let shown = shownRef.current;
      shown = still || ratio - shown < 0.0005 ? ratio : shown + (ratio - shown) * (1 - Math.exp((last - now) / 180));
      shownRef.current = shown;
      slowness += (now - last - slowness) * 0.1;
      last = now;

      request = requestAnimationFrame(tick);
      // 30 fps is smooth enough here, and 8 fps leaves the CPU to the render when drawing is slow
      if (now - paintedAt < (slowness > 22 ? 120 : 30)) return;
      paintedAt = now;

      const t = (still ? 0.5 : Math.min(1, Math.max(0, shown * clips - clip))) * params.duration;
      if (t !== painted) {
        painted = t;
        stage.setTransform(2 / 3, 0, 0, 2 / 3, 0, 0);
        stage.clearRect(0, 0, 1920, 1080);
        stage.save();
        draw(stage, t, params);
        stage.restore();
      }
      bar.style.setProperty("--fill", `${shown * 100}%`);
      const percent = Math.floor(shown * 100);
      bar.setAttribute("aria-valuenow", String(percent));
      write("percent", `${percent}%`);
      write("name", `${clips > 1 ? `${clip + 1} of ${clips}: ` : ""}${clipFileName(params)}`);
      const left = (((now - startedAt) / 1000) * (1 - ratio)) / ratio;
      write("left", phase === "prepare" && clip === 0 ? "Starting" : ratio > 0.1 || clip > 0 ? timeLeft(left) : "");
    };
    loadFont(document.fonts, params.font)
      .catch(() => {}) // the render itself reports a font that fails to load
      .then(() => {
        if (request !== -1) request = requestAnimationFrame(tick);
      });
    return () => {
      cancelAnimationFrame(request);
      request = -1;
    };
  }, [params, progress, done, closing]);

  return (
    <dialog
      ref={dialogRef}
      tabIndex={-1}
      aria-label={done ? "Render finished" : "Rendering"}
      data-closing={closing || undefined}
      onCancel={(e) => {
        e.preventDefault();
        onDismiss();
      }}
      onClick={done ? onDismiss : undefined}
      style={{ fontFamily: `"${FONTS.montserrat.family}", sans-serif` }}
      className="render-screen fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 text-white outline-none backdrop:bg-transparent"
    >
      <div className="render-wipe absolute inset-0 bg-[#f7ca17]" />
      <div className="render-wipe render-wipe-2 absolute inset-0 flex flex-col bg-[#3b4246]">
        <div className="grid min-h-0 flex-1 place-items-center [container-type:size]">
          {/* flat grey: light enough for navy boxes, dark enough for white text */}
          <canvas
            ref={stageRef}
            width={1280}
            height={720}
            aria-hidden
            className="aspect-video w-[min(100cqw,calc(100cqh*16/9))] bg-[#4a5257]"
          />
        </div>
        <div className="flex h-[var(--bar)] shrink-0">
          <div
            ref={barRef}
            role="progressbar"
            aria-label="Render progress"
            aria-valuemin={0}
            aria-valuemax={100}
            className="relative min-w-0 flex-1 overflow-hidden bg-[#003c33]"
          >
            <BarText className="text-white" />
            <BarText
              className="bg-[#f7ca17] text-[#00231e] [clip-path:inset(0_calc(100%-var(--fill,0%))_0_0)]"
            />
          </div>
          <button
            type="button"
            disabled={done}
            onClick={onDismiss}
            className="shrink-0 bg-[#00231e] px-5 text-sm font-bold outline-none hover:bg-[#9b3434] focus-visible:underline sm:px-9 sm:text-base"
          >
            Cancel
          </button>
        </div>

        {file && (
          <div
            role="status"
            className="render-gold absolute inset-0 flex flex-col items-center justify-center gap-8 bg-[#f7ca17] px-6 text-center text-[#00231e]"
          >
            <BrandWordmark className="brand-once h-auto w-[min(72vw,560px)]" />
            <div className="render-file">
              <p className="break-all text-lg font-bold sm:text-xl">{file.name}</p>
              <p className="mt-1 text-sm font-semibold">{file.size}, saved to your downloads</p>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
