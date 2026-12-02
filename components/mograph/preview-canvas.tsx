"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { loadFont } from "../../lib/mograph/fonts";
import { PRESETS } from "../../lib/mograph/presets";
import type { CaptionParams } from "../../lib/mograph/types";
import { button } from "../../lib/ui";

const fmt = (t: number) => {
  const m = Math.floor(t / 60);
  return `${String(m).padStart(2, "0")}:${(t - m * 60).toFixed(2).padStart(5, "0")}`;
};

const checker =
  "bg-[#2a2f33] bg-[conic-gradient(#3a4045_25%,#2a2f33_0_50%,#3a4045_0_75%,#2a2f33_0)] bg-[length:24px_24px]";

/** Live 1920×1080 preview drawn with the same draw() the render uses. Reports text overflow via onFit. */
export function PreviewCanvas({
  params,
  onFit,
}: {
  params: CaptionParams;
  onFit?: (overflow: boolean) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const paramsRef = useRef(params);
  const tRef = useRef(0);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [dark, setDark] = useState(false);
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
    if (!ready) return;
    const ctx = canvasRef.current!.getContext("2d")!;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const p = paramsRef.current;
      if (playing) {
        tRef.current = (tRef.current + (now - last) / 1000) % p.duration;
        setT(tRef.current);
      }
      tRef.current = Math.min(tRef.current, p.duration);
      last = now;
      ctx.clearRect(0, 0, 1920, 1080);
      PRESETS[p.preset].draw(ctx, tRef.current, p);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, ready]);

  return (
    <div>
      <div className={`overflow-hidden rounded-xl border border-[#e1e5e8] ${dark ? "bg-[#101417]" : checker}`}>
        <canvas ref={canvasRef} width={1920} height={1080} className="block aspect-video w-full" />
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          aria-label={playing ? "Jeda" : "Putar"}
          onClick={() => setPlaying(!playing)}
          className={button.secondary}
        >
          {playing ? <Pause size={15} /> : <Play size={15} />}
        </button>
        <input
          type="range"
          aria-label="Posisi waktu"
          min={0}
          max={params.duration}
          step={0.01}
          value={Math.min(t, params.duration)}
          onChange={(e) => {
            setPlaying(false);
            tRef.current = Number(e.target.value);
            setT(tRef.current);
          }}
          className="min-w-0 flex-1 accent-[#003c33]"
        />
        <span className="shrink-0 font-mono text-[12px] tabular-nums text-[#69737c]">
          {fmt(Math.min(t, params.duration))} / {params.duration.toFixed(2).padStart(5, "0")}
        </span>
        <button type="button" onClick={() => setDark(!dark)} className={button.secondary}>
          {dark ? "Kotak" : "Gelap"}
        </button>
      </div>
    </div>
  );
}
