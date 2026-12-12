"use client";

import { useEffect, useRef, useState } from "react";
import { loadFont } from "../../lib/mograph/fonts";
import { PRESETS } from "../../lib/mograph/presets";
import type { CaptionParams } from "../../lib/mograph/types";
import { GraphicBones } from "./graphic-bones";
import { checker } from "./preview-canvas";

/** Small 480×270 preview: paused mid-clip, plays while hovered. */
export function DesignThumb({ params }: { params: CaptionParams }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [hover, setHover] = useState(false);

  useEffect(() => {
    let live = true;
    loadFont(document.fonts, params.font)
      .catch(() => {})
      .then(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, [params.font]);

  useEffect(() => {
    if (!ready) return;
    const ctx = ref.current!.getContext("2d")!;
    const paint = (t: number) => {
      ctx.setTransform(0.25, 0, 0, 0.25, 0, 0);
      ctx.clearRect(0, 0, 1920, 1080);
      PRESETS[params.preset].draw(ctx, t, params);
    };
    if (!hover) return paint(params.duration / 2);
    let frame = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      paint(((now - t0) / 1000) % params.duration);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [ready, hover, params]);

  return (
    <div
      className={`relative overflow-hidden rounded-xl ${checker}`}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
    >
      <canvas ref={ref} width={480} height={270} className="block aspect-video w-full" aria-hidden />
      {!ready && <GraphicBones x={params.x} y={params.y} />}
    </div>
  );
}
