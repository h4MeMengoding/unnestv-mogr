"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { headingFont } from "../lib/ui";

export function Panel({
  title,
  meta,
  children,
  className = "",
}: {
  title: string;
  meta?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`min-w-0 overflow-hidden rounded-[18px] border border-[#e1e5e8] bg-white shadow-[0_4px_16px_rgba(20,34,45,0.025)] ${className}`}
    >
      <div className="flex min-h-12 items-center justify-between gap-3 border-b border-[#e8ebed] px-4 sm:px-5">
        <h2 className="text-base font-semibold tracking-[-0.02em]">{title}</h2>
        {meta && <span className="text-[13px] text-[#69737c]">{meta}</span>}
      </div>
      {children}
    </section>
  );
}

/** Label/value pair. Wrap in a <dl>. */
export function Detail({
  label,
  value,
  compact = false,
  stacked = false,
}: {
  label: string;
  value: ReactNode;
  compact?: boolean;
  stacked?: boolean;
}) {
  return (
    <div
      className={`${stacked ? "flex-col gap-1 p-4 sm:p-5" : "flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3"} ${compact ? "py-1.5 text-xs" : stacked ? "text-[13px]" : "py-2.5 text-[13px]"}`}
    >
      <dt
        className={`${stacked ? "max-w-full" : "max-w-full sm:max-w-[46%]"} text-[#75758a]`}
      >
        {label}
      </dt>
      <dd
        className={`min-w-0 font-mono text-[13px] font-medium text-[#17171c] ${stacked ? "max-w-full truncate text-left" : "w-full whitespace-normal break-all text-left sm:w-auto sm:max-w-[46%] sm:truncate sm:text-right"}`}
        title={value == null ? "-" : String(value)}
      >
        {value ?? "-"}
      </dd>
    </div>
  );
}

/** Primary metric card. `accent` = solid green emphasis (one per row). */
export function Metric({
  label,
  value,
  unit = "",
  digits = 0,
  source,
  accent = false,
  compact = false,
  dense = false,
  icon,
  className = "",
}: {
  label: string;
  value?: number | null;
  unit?: string;
  digits?: number;
  source?: string;
  accent?: boolean;
  compact?: boolean;
  dense?: boolean;
  icon?: ReactNode;
  className?: string;
}) {
  const [displayValue, setDisplayValue] = useState<number | null>(
    value ?? null,
  );
  const previousValue = useRef<number | null>(value ?? null);

  // Interpolate between consecutive values.
  useEffect(() => {
    const next = value ?? null;
    const from = previousValue.current;
    if (next == null) {
      previousValue.current = null;
      setDisplayValue(null);
      return;
    }
    if (from == null || from === next) {
      previousValue.current = next;
      setDisplayValue(next);
      return;
    }
    let frame = 0;
    const started = performance.now();
    const duration = 220;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / duration);
      const eased = 1 - (1 - progress) ** 3;
      setDisplayValue(from + (next - from) * eased);
      if (progress < 1) frame = requestAnimationFrame(tick);
      else previousValue.current = next;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <article
      className={`min-w-0 ${compact ? "p-2 sm:p-3" : dense ? "min-h-[104px] p-3" : "min-h-[142px] p-4 sm:min-h-[180px] sm:p-5"} ${compact ? "border-0 border-r border-[#e8ebed] last:border-r-0" : "rounded-2xl border"} ${accent ? "border-[#003c33] bg-[#003c33]" : compact ? "bg-transparent" : "border-[#e1e5e8] bg-white"} ${className}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p
          className={`min-w-0 truncate ${dense ? "text-[11px]" : "text-[13px]"} ${accent ? "text-[#c9e8dc]" : "text-[#69737c]"}`}
        >
          {label}
        </p>
        {!compact && icon && (
          <span
            className={`hidden size-8 shrink-0 place-items-center rounded-full min-[440px]:grid ${accent ? "bg-white/15 text-white" : "bg-[#edf1f3] text-[#003c33]"}`}
          >
            {icon}
          </span>
        )}
      </div>
      <p
        className={`${compact ? "mt-1 text-lg sm:text-xl" : dense ? "mt-3 text-[21px]" : "mt-4 text-[27px] min-[440px]:text-[29px] sm:mt-3 sm:text-[32px]"} flex items-baseline whitespace-nowrap font-medium tabular-nums tracking-[-0.035em] ${headingFont} ${displayValue == null ? "text-[#93939f]" : ""} ${accent ? "text-white" : displayValue == null ? "" : "text-[#17171c]"}`}
      >
        {displayValue == null ? (
          "-"
        ) : (
          <>
            <span className="inline-block">
              {displayValue.toLocaleString("en-US", {
                minimumFractionDigits: digits,
                maximumFractionDigits: digits,
              })}
            </span>
            {unit && (
              <span className="ml-[0.28em] inline-block tracking-[-0.015em]">
                {unit}
              </span>
            )}
          </>
        )}
      </p>
      {source && (
        <p
          className={`${compact ? "mt-1" : dense ? "mt-2" : "mt-3"} truncate ${dense ? "text-[10px]" : "text-[12px]"} ${accent ? "text-[#b7d6c9]" : "text-[#8b959c]"}`}
        >
          {source}
        </p>
      )}
    </article>
  );
}

/** Smaller card for text values. */
export function InfoMetric({
  label,
  value,
  source,
  compact = false,
  icon,
}: {
  label: string;
  value?: ReactNode;
  source?: string;
  compact?: boolean;
  icon?: ReactNode;
}) {
  return (
    <article
      className={`min-w-0 ${compact ? "p-2 sm:p-3" : "p-3 sm:p-4"} ${compact ? "border-r border-[#e8ebed] last:border-r-0" : "rounded-2xl border border-[#e1e5e8] bg-white"}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 truncate text-xs text-[#69737c]">{label}</p>
        {!compact && icon && (
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#edf1f3] text-[#003c33]">
            {icon}
          </span>
        )}
      </div>
      <p
        className={`${compact ? "mt-1" : "mt-2"} truncate text-base font-medium tabular-nums sm:text-lg ${headingFont} ${value == null ? "text-[#93939f]" : "text-[#17171c]"}`}
        title={value == null ? "-" : String(value)}
      >
        {value ?? "-"}
      </p>
      {source && (
        <p
          className={`${compact ? "mt-1" : "mt-2"} truncate text-[10px] text-[#9aa3aa]`}
        >
          {source}
        </p>
      )}
    </article>
  );
}

/** Icon + state label block at the top of a status panel. */
export function StatusSummary({
  icon,
  eyebrow,
  state,
  active,
  aside,
}: {
  icon: ReactNode;
  eyebrow: string;
  state?: string | null;
  active: boolean;
  aside?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between border-b border-[#e8ebed] px-4 py-4 sm:px-5">
      <div className="flex items-center gap-3">
        <span
          className={`grid size-10 place-items-center rounded-full ${active ? "bg-[#eaf7ef] text-[#17623d]" : "bg-[#f2f3f4] text-[#69737c]"}`}
        >
          {icon}
        </span>
        <div>
          <p className="text-xs uppercase tracking-[0.1em] text-[#8b959c]">
            {eyebrow}
          </p>
          <p
            className={`mt-1 text-xl font-medium capitalize tracking-[-0.02em] text-[#17171c] ${headingFont}`}
          >
            {state ?? "-"}
          </p>
        </div>
      </div>
      <span className="hidden text-right text-xs text-[#69737c] sm:block">
        {aside}
      </span>
    </div>
  );
}

/** Row of figures divided by hairlines; place inside a Panel. */
export function StatStrip({
  items,
}: {
  items: { label: string; value: ReactNode }[];
}) {
  return (
    <div className="grid divide-y divide-[#e8ebed] sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="p-4 sm:p-5">
          <p className="text-[13px] text-[#69737c]">{item.label}</p>
          <p
            className={`mt-2 text-2xl tracking-[-0.035em] text-[#17171c] ${headingFont}`}
          >
            {item.value ?? "-"}
          </p>
        </div>
      ))}
    </div>
  );
}

/** Settings card with title and description. */
export function SettingsSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-[#cdd3d8] bg-white p-4 shadow-[0_6px_20px_rgba(20,34,45,0.035)] sm:p-5">
      <div className="mb-4 max-w-2xl">
        <h2
          className={`text-base font-semibold tracking-[-0.03em] text-[#12161a] ${headingFont}`}
        >
          {title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-[#3d464e]">{description}</p>
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}
