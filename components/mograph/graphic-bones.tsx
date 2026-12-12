import type { CaptionParams } from "../../lib/mograph/types";

/** Two bars where the design's graphic will appear, shown until its font has loaded and it can be drawn. */
export function GraphicBones({ x, y }: Pick<CaptionParams, "x" | "y">) {
  // y is the graphic's bottom edge, or its top edge for designs in the upper half
  const top = y < 540;
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute flex aspect-[6/1] w-[30%] gap-[10%] ${top ? "flex-col" : "flex-col justify-end"}`}
      style={{ left: `${(x / 1920) * 100}%`, ...(top ? { top: `${(y / 1080) * 100}%` } : { bottom: `${(1 - y / 1080) * 100}%` }) }}
    >
      <span className="h-[52%] w-full bg-white/20" />
      <span className="h-[34%] w-3/5 bg-white/20" />
    </div>
  );
}
