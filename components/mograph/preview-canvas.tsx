"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, SquareSquare } from "lucide-react";
import { loadFont } from "../../lib/mograph/fonts";
import { PRESETS } from "../../lib/mograph/presets";
import { LIMITS, type CaptionParams } from "../../lib/mograph/types";
import { button } from "../../lib/ui";
import { GraphicBones } from "./graphic-bones";

const fmt = (t: number) => {
  const m = Math.floor(t / 60);
  return `${String(m).padStart(2, "0")}:${(t - m * 60).toFixed(2).padStart(5, "0")}`;
};

export const checker =
  "bg-[#2a2f33] bg-[conic-gradient(#3a4045_25%,#2a2f33_0_50%,#3a4045_0_75%,#2a2f33_0)] bg-[length:24px_24px]";

/** Premiere Pro's default safe margins: action safe 10%, title safe 20% of the frame (half on each side). */
export const SAFE_MARGINS = { action: 0.1, title: 0.2 };

/** Premiere-style guides: two 1 px white boxes, and a short tick across each title-safe edge at its middle. */
function SafeMargins() {
  const box = (m: number) => ({ inset: `${(m / 2) * 100}%` });
  const t = (SAFE_MARGINS.title / 2) * 100;
  const tick = "absolute bg-white -translate-x-1/2 -translate-y-1/2";
  return (
    <div data-testid="safe-margins" aria-hidden className="pointer-events-none absolute inset-0">
      <div className="absolute outline outline-1 -outline-offset-1 outline-white" style={box(SAFE_MARGINS.action)} />
      <div className="absolute outline outline-1 -outline-offset-1 outline-white" style={box(SAFE_MARGINS.title)} />
      <div className={`${tick} h-3 w-px`} style={{ left: "50%", top: `${t}%` }} />
      <div className={`${tick} h-3 w-px`} style={{ left: "50%", top: `${100 - t}%` }} />
      <div className={`${tick} h-px w-3`} style={{ left: `${t}%`, top: "50%" }} />
      <div className={`${tick} h-px w-3`} style={{ left: `${100 - t}%`, top: "50%" }} />
    </div>
  );
}

const clampTo = (v: number, r: { min: number; max: number }) => Math.round(Math.min(r.max, Math.max(r.min, v)));

/**
 * Live 1920×1080 preview drawn with the same draw() the render uses.
 * Dragging on it moves the graphic (onMove); text overflow is reported via onFit.
 */
export function PreviewCanvas({
  params,
  onFit,
  onMove,
  paused = false,
}: {
  params: CaptionParams;
  /** Stop drawing, e.g. while the render screen covers the preview and needs the CPU. */
  paused?: boolean;
  onFit?: (overflow: boolean) => void;
  onMove?: (pos: { x: number; y: number }) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const paramsRef = useRef(params);
  const tRef = useRef(0);
  const dragRef = useRef<{ px: number; py: number; x: number; y: number; scale: number } | null>(null);
  const scrubRef = useRef<HTMLInputElement>(null);
  const clockRef = useRef<HTMLSpanElement>(null);
  const [playing, setPlaying] = useState(true);
  const [dark, setDark] = useState(false);
  const [safe, setSafe] = useState(true);
  const [loadedFont, setLoadedFont] = useState<string | null>(null);
  paramsRef.current = params;

  useEffect(() => {
    let live = true;
    loadFont(document.fonts, params.font)
      .catch(() => {}) // the browser falls back to another font; render reports a real failure
      .then(() => live && setLoadedFont(params.font));
    return () => {
      live = false;
    };
  }, [params.font]);

  const ready = loadedFont === params.font;

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx && ready) onFit?.(PRESETS[params.preset].fit(ctx, params).overflow);
  }, [params, ready, onFit]);

  useEffect(() => {
    if (!ready || paused) return;
    const ctx = canvasRef.current!.getContext("2d")!;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const p = paramsRef.current;
      if (playing) tRef.current = (tRef.current + (now - last) / 1000) % p.duration;
      tRef.current = Math.min(tRef.current, p.duration);
      last = now;
      // scrubber and clock are updated directly: a React render per frame competes with drawing
      if (scrubRef.current) scrubRef.current.value = String(tRef.current);
      if (clockRef.current) clockRef.current.textContent = `${fmt(tRef.current)} / ${p.duration.toFixed(2).padStart(5, "0")}`;
      ctx.clearRect(0, 0, 1920, 1080);
      PRESETS[p.preset].draw(ctx, tRef.current, p);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, ready, paused]);

  return (
    <div>
      <div className={`relative overflow-hidden rounded-xl border border-[#e1e5e8] ${dark ? "bg-[#101417]" : checker}`}>
        <canvas
          ref={canvasRef}
          width={1920}
          height={1080}
          aria-label="Preview, drag to move"
          className={`block aspect-video w-full touch-none ${onMove ? "cursor-move" : ""}`}
          onPointerDown={(e) => {
            if (!onMove) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            const scale = 1920 / e.currentTarget.getBoundingClientRect().width;
            dragRef.current = { px: e.clientX, py: e.clientY, x: params.x, y: params.y, scale };
          }}
          onPointerMove={(e) => {
            const d = dragRef.current;
            if (!d || !onMove) return;
            onMove({
              x: clampTo(d.x + (e.clientX - d.px) * d.scale, LIMITS.x),
              y: clampTo(d.y + (e.clientY - d.py) * d.scale, LIMITS.y),
            });
          }}
          onPointerUp={() => (dragRef.current = null)}
          onPointerCancel={() => (dragRef.current = null)}
        />
        {loadedFont === null && <GraphicBones x={params.x} y={params.y} />}
        {safe && <SafeMargins />}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          aria-label={playing ? "Pause" : "Play"}
          title={playing ? "Pause" : "Play"}
          onClick={() => setPlaying(!playing)}
          className={button.secondary}
        >
          {playing ? <Pause size={15} /> : <Play size={15} />}
        </button>
        <input
          type="range"
          aria-label="Playhead"
          min={0}
          ref={scrubRef}
          max={params.duration}
          step={0.01}
          defaultValue={0}
          onChange={(e) => {
            setPlaying(false);
            tRef.current = Number(e.target.value);
          }}
          className="min-w-0 flex-1 accent-[#003c33]"
        />
        <span ref={clockRef} className="shrink-0 font-mono text-[12px] tabular-nums text-[#69737c]">
          {fmt(0)} / {params.duration.toFixed(2).padStart(5, "0")}
        </span>
        <button
          type="button"
          aria-label="Safe margins"
          aria-pressed={safe}
          title="Safe margins"
          onClick={() => setSafe(!safe)}
          className={`${button.secondary} ${safe ? "!bg-[#e6efed] !border-[#003c33]" : ""}`}
        >
          <SquareSquare size={15} />
        </button>
        <div role="group" aria-label="Preview background" className="flex shrink-0 rounded-lg border border-[#e1e5e8] p-0.5">
          {[
            { on: false, label: "Transparent background", swatch: "bg-[#2a2f33] bg-[conic-gradient(#5a6268_25%,#2a2f33_0_50%,#5a6268_0_75%,#2a2f33_0)] bg-[length:8px_8px]" },
            { on: true, label: "Dark background", swatch: "bg-[#101417]" },
          ].map((o) => (
            <button
              key={o.label}
              type="button"
              aria-label={o.label}
              aria-pressed={dark === o.on}
              title={o.label}
              onClick={() => setDark(o.on)}
              className={`grid h-8 w-8 place-items-center rounded-md ${dark === o.on ? "bg-[#e6efed]" : "hover:bg-[#f4f6f7]"}`}
            >
              <span className={`block h-4 w-4 rounded-[3px] ring-1 ring-[#c9d0d5] ${o.swatch}`} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
