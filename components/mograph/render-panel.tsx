"use client";

import { useEffect, useRef, useState } from "react";
import { Download, X } from "lucide-react";
import type { ToastKind } from "../feedback";
import { clipFileName } from "../../lib/mograph/render/ffmpeg-args";
import { renderClip, type RenderPhase } from "../../lib/mograph/render/render-clip";
import type { CaptionParams } from "../../lib/mograph/types";
import { button } from "../../lib/ui";

// rough share of total time per phase, for one overall percentage
const SPAN: Record<RenderPhase, [number, number]> = { persiapan: [0, 0.05], gambar: [0.05, 0.6], encode: [0.6, 1] };
const LABEL: Record<RenderPhase, string> = { persiapan: "Menyiapkan encoder", gambar: "Menggambar frame", encode: "Encode ProRes 4444" };

export function RenderPanel({ params, toast }: { params: CaptionParams; toast: (kind: ToastKind, message: string) => void }) {
  const [state, setState] = useState<{ phase: RenderPhase; ratio: number; eta: number | null } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  // leaving the page must not leave a render running in the background
  useEffect(() => () => abortRef.current?.abort(), []);

  async function start() {
    const ac = new AbortController();
    abortRef.current = ac;
    const t0 = performance.now();
    setState({ phase: "persiapan", ratio: 0, eta: null });
    try {
      const blob = await renderClip(params, {
        signal: ac.signal,
        onProgress(phase, r) {
          const [a, b] = SPAN[phase];
          const ratio = a + (b - a) * r;
          const elapsed = (performance.now() - t0) / 1000;
          setState({ phase, ratio, eta: ratio > 0.1 ? (elapsed * (1 - ratio)) / ratio : null });
        },
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = clipFileName(params);
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000); // give the download time to start
      toast("success", `Selesai: ${a.download} (${(blob.size / 1e6).toFixed(1)} MB)`);
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") toast("info", "Render dibatalkan");
      else toast("error", `Render gagal: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      abortRef.current = null;
      setState(null);
    }
  }

  const pct = state ? Math.round(state.ratio * 100) : 0;
  return (
    <div className="space-y-4 p-4 sm:p-5">
      <p className="text-[13px] leading-5 text-[#69737c]">
        1920×1080 · {params.fps} fps · {params.duration} s · ProRes 4444 dengan alpha. Dirender di perangkat ini, tidak diunggah ke
        server.
      </p>
      {state && (
        <div aria-live="polite">
          <div className="flex justify-between text-[13px]">
            <span className="text-[#17171c]">{LABEL[state.phase]}</span>
            <span className="font-mono tabular-nums text-[#69737c]">
              {pct}%{state.eta != null && ` · sisa ~${Math.ceil(state.eta)} s`}
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#edf1f3]">
            <div className="h-full rounded-full bg-[#003c33] transition-[width]" style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button.controlPrimary} disabled={!!state} onClick={start}>
          <Download size={15} />
          Render .mov
        </button>
        {state && (
          <button type="button" className={button.control} onClick={() => abortRef.current?.abort()}>
            <X size={15} />
            Batal
          </button>
        )}
      </div>
    </div>
  );
}
