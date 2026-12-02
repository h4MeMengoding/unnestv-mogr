// Skeletons mirror the grid, spacing and panel order of the view they stand in
// for (desktop and mobile), so the page does not jump on load. Compose a page
// skeleton from these pieces using the same wrappers as the loaded page.

import type { ReactNode } from "react";
import { chartHeights } from "./chart";

type Tone = "light" | "dark" | "terminal";

const tones: Record<Tone, string> = {
  light: "bg-[#edf1f3]",
  dark: "bg-white/15",
  terminal: "bg-[#1f3a33]",
};

export function Bone({
  className = "",
  tone = "light",
}: {
  className?: string;
  tone?: Tone;
}) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-md motion-reduce:animate-none ${tones[tone]} ${className}`}
    />
  );
}

export function Loading({
  label,
  className = "space-y-4 sm:space-y-6",
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={`Loading ${label}`}
      className={className}
    >
      {children}
    </div>
  );
}

/** Mirrors `Metric` (default size on sm+, `dense` on mobile). */
export function MetricSkeleton({
  accent = false,
  dense = false,
  className = "",
}: {
  accent?: boolean;
  dense?: boolean;
  className?: string;
}) {
  const tone: Tone = accent ? "dark" : "light";
  return (
    <div
      className={`min-w-0 rounded-2xl border ${dense ? "min-h-[104px] p-3" : "min-h-[142px] p-4 sm:min-h-[180px] sm:p-5"} ${accent ? "border-[#003c33] bg-[#003c33]" : "border-[#e1e5e8] bg-white"} ${className}`}
    >
      <div className="flex items-start justify-between gap-2">
        <Bone tone={tone} className={dense ? "h-2.5 w-14" : "h-3 w-24"} />
        {!dense && (
          <Bone tone={tone} className="size-8 shrink-0 rounded-full" />
        )}
      </div>
      <Bone
        tone={tone}
        className={
          dense
            ? `mt-3 h-6 ${accent ? "w-32" : "w-14"}`
            : "mt-4 h-8 w-32 sm:mt-3 sm:h-9 sm:w-36"
        }
      />
      <Bone
        tone={tone}
        className={
          dense ? `mt-2 h-2.5 ${accent ? "w-40" : "w-full"}` : "mt-3 h-3 w-36"
        }
      />
    </div>
  );
}

/** Mirrors `Chart`: top rule, y-axis ticks, dashed grid and time axis. */
export function ChartSkeleton({
  size = "default",
}: {
  size?: keyof typeof chartHeights;
}) {
  return (
    <div
      className={`flex flex-col border-t border-[#e8ebed] pt-3 sm:pt-4 ${chartHeights[size]}`}
    >
      <div className="flex min-h-0 flex-1 gap-2">
        <div className="flex w-7 shrink-0 flex-col justify-between py-1">
          {Array.from({ length: 4 }, (_, index) => (
            <Bone key={index} className="h-2 w-6" />
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          {["top-[6%]", "top-[37%]", "top-[68%]", "bottom-0"].map((at) => (
            <div
              key={at}
              className={`absolute inset-x-0 ${at} border-t border-dashed border-[#e3e7ea]`}
            />
          ))}
          <svg
            aria-hidden="true"
            viewBox="0 0 100 40"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full animate-pulse text-[#dfe5e8] motion-reduce:animate-none"
          >
            <polyline
              points="0,26 12,22 24,24 36,15 48,18 60,12 72,16 84,10 100,13"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>
      </div>
      <div className="ml-9 mt-2 flex justify-between">
        {Array.from({ length: 5 }, (_, index) => (
          <Bone key={index} className="h-2 w-8" />
        ))}
      </div>
    </div>
  );
}

/** Mirrors `Detail` rows: stacked on mobile, label/value split on sm+. */
export function DetailRowsSkeleton({ count }: { count: number }) {
  const widths = ["w-20", "w-28", "w-16", "w-32", "w-24", "w-20", "w-28"];
  return (
    <div className="px-4 py-2">
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="flex flex-col gap-1.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
        >
          <Bone className="h-3 w-24" />
          <Bone className={`h-3.5 ${widths[index % widths.length]}`} />
        </div>
      ))}
    </div>
  );
}

/** Mirrors `DataTable`. */
export function TableSkeleton({ count }: { count: number }) {
  const messages = ["w-3/4", "w-1/2", "w-2/3", "w-5/6", "w-3/5"];
  return (
    <>
      <div className="divide-y divide-[#e5e7eb] sm:hidden">
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className="space-y-2 px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <Bone className="h-2.5 w-14" />
              <Bone className="h-2.5 w-20" />
            </div>
            <Bone className={`h-3 ${messages[index % messages.length]}`} />
          </div>
        ))}
      </div>
      <div className="hidden sm:block">
        <div className="flex gap-6 bg-[#f6f7f7] px-4 py-2.5">
          <Bone className="h-2.5 w-14 bg-[#e3e8ea]" />
          <Bone className="h-2.5 w-20 bg-[#e3e8ea]" />
          <Bone className="h-2.5 w-16 bg-[#e3e8ea]" />
        </div>
        <div className="divide-y divide-[#e5e7eb]">
          {Array.from({ length: count }, (_, row) => (
            <div key={row} className="flex items-center gap-6 px-4 py-3">
              <Bone className="h-3 w-14 shrink-0" />
              <Bone className="h-3 w-20 shrink-0" />
              <Bone
                className={`h-3 max-w-xl flex-1 ${messages[row % messages.length]}`}
              />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
