"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

export type Column<T> = {
  header: string;
  cell: (row: T) => ReactNode;
  mono?: boolean;
};

/** Table on sm+, stacked cards on mobile. Place inside a Panel. */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  empty = "No data",
  highlight,
  scrollable = false,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  empty?: string;
  highlight?: (row: T) => boolean;
  scrollable?: boolean;
}) {
  return (
    <div className={scrollable ? "max-h-[360px] overflow-y-auto" : ""}>
      <div className="divide-y divide-[#e5e7eb] sm:hidden">
        {rows.map((row) => (
          <article
            key={rowKey(row)}
            className={`space-y-1 px-4 py-3 ${highlight?.(row) ? "bg-[#f0f7f5]" : ""}`}
          >
            {columns.map((column) => (
              <div
                key={column.header}
                className="flex items-start justify-between gap-3 text-xs"
              >
                <span className="text-[#75758a]">{column.header}</span>
                <span
                  className={`min-w-0 break-words text-right text-[#17171c] ${column.mono ? "font-mono" : ""}`}
                >
                  {column.cell(row)}
                </span>
              </div>
            ))}
          </article>
        ))}
        {!rows.length && (
          <p className="px-4 py-8 text-center text-sm text-[#93939f]">
            {empty}
          </p>
        )}
      </div>
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#f6f7f7] text-[#75758a]">
            <tr>
              {columns.map((column) => (
                <th key={column.header} className="px-4 py-2 font-normal">
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e5e7eb]">
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                className={highlight?.(row) ? "bg-[#f0f7f5]" : ""}
              >
                {columns.map((column) => (
                  <td
                    key={column.header}
                    className={`break-words px-4 py-2.5 ${column.mono ? "font-mono" : ""}`}
                  >
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-8 text-center text-[#93939f]"
                >
                  {empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export type TerminalLine = {
  id: string;
  level: "info" | "warn" | "error";
  message: string;
};

/** Dark resizable log viewer with a readings strip. Place inside a Panel. */
export function Terminal({
  lines,
  readings = [],
  emptyText = "Waiting for output…",
}: {
  lines: TerminalLine[];
  readings?: { label: string; value: string }[];
  emptyText?: string;
}) {
  const output = useRef<HTMLDivElement>(null);
  const dragStart = useRef<{ y: number; height: number } | null>(null);
  const [height, setHeight] = useState(340);

  useEffect(() => {
    const element = output.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [lines]);

  function resize(event: React.PointerEvent<HTMLButtonElement>) {
    if (!dragStart.current) return;
    const maximum = Math.max(360, Math.floor(window.innerHeight * 0.72));
    setHeight(
      Math.min(
        maximum,
        Math.max(
          240,
          dragStart.current.height + event.clientY - dragStart.current.y,
        ),
      ),
    );
  }

  return (
    <>
      {readings.length > 0 && (
        <div className="grid grid-cols-2 border-b border-[#d8e0df] bg-[#10231f] text-[#dcebe6] sm:grid-flow-col sm:auto-cols-fr sm:grid-cols-none">
          {readings.map((reading) => (
            <div
              key={reading.label}
              className="min-w-0 border-b border-r border-[#29433d] px-4 py-3 last:border-r-0 sm:border-b-0"
            >
              <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-[#90aaa2]">
                {reading.label}
              </p>
              <p
                className="mt-1 truncate font-mono text-[13px] font-medium text-[#f3faf7]"
                title={reading.value}
              >
                {reading.value}
              </p>
            </div>
          ))}
        </div>
      )}
      <div
        ref={output}
        aria-label="Terminal output"
        className="terminal-scrollbar overflow-y-auto bg-[#0d1714] px-4 py-3 font-mono text-[12px] leading-5 sm:px-5"
        style={{ height }}
      >
        {lines.map((line) => (
          <p
            key={line.id}
            className={`whitespace-pre-wrap break-words ${line.level === "error" ? "text-[#ff9f9f]" : line.level === "warn" ? "text-[#f6d27a]" : "text-[#d9e8e2]"}`}
          >
            {line.message}
          </p>
        ))}
        {!lines.length && <p className="text-[#7f9890]">{emptyText}</p>}
      </div>
      <button
        type="button"
        aria-label="Resize terminal height"
        className="flex h-4 w-full touch-none cursor-ns-resize items-center justify-center bg-[#0d1714] text-[#6d8b81] hover:bg-[#12231e] hover:text-[#b5c9c1]"
        onPointerDown={(event) => {
          dragStart.current = { y: event.clientY, height };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={resize}
        onPointerUp={() => {
          dragStart.current = null;
        }}
        onPointerCancel={() => {
          dragStart.current = null;
        }}
      >
        <span aria-hidden="true" className="h-1 w-10 rounded-full bg-current" />
      </button>
    </>
  );
}

/** Card for a managed record: badge, title, metadata grid, actions. */
export function ItemCard({
  badge,
  title,
  meta,
  note,
  actions,
  highlighted = false,
}: {
  badge?: ReactNode;
  title: string;
  meta: { term: string; value: string; mono?: boolean }[];
  note?: string;
  actions?: ReactNode;
  highlighted?: boolean;
}) {
  return (
    <article
      className={`min-w-0 rounded-2xl border p-4 ${highlighted ? "border-[#f1c9ad] bg-[#fffaf6]" : "border-[#e1e5e8] bg-white"}`}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        {badge}
        <span className="min-w-0 break-words text-[15px] font-semibold tracking-[-0.02em] text-[#17171c]">
          {title}
        </span>
      </div>
      {note && (
        <p className="mt-2 text-[13px] leading-5 text-[#756039]">{note}</p>
      )}
      <dl className="mt-3 grid min-w-0 grid-cols-1 gap-x-6 gap-y-2 text-[13px] sm:grid-cols-2 xl:grid-cols-4">
        {meta.map((item) => (
          <div key={item.term} className="min-w-0">
            <dt className="text-[12px] text-[#69737c]">{item.term}</dt>
            <dd
              className={`break-all text-[#17171c] ${item.mono ? "font-mono text-[12px]" : ""}`}
            >
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
      {actions && <div className="mt-3 flex flex-wrap gap-2">{actions}</div>}
    </article>
  );
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/**
 * 7 x 24 weekly grid. `cell` returns the color and tooltip of one hour.
 * `now` draws the current-time marker.
 */
export function WeekTimeline({
  cell,
  now,
  legend,
}: {
  cell: (weekday: number, hour: number) => { color: string; title: string };
  now?: { weekday: number; percent: number };
  legend: { label: string; color: string }[];
}) {
  return (
    <div className="rounded-xl border border-[#cdd3d8] bg-white p-3 sm:p-4">
      <div className="overflow-x-auto pb-1">
        <div className="min-w-[620px] space-y-1.5">
          {DAYS.map((day, weekday) => (
            <div className="flex items-center gap-2" key={day}>
              <span className="w-8 shrink-0 text-[10px] font-medium uppercase text-[#4a535c]">
                {day}
              </span>
              <div className="relative grid min-w-0 flex-1 grid-cols-[repeat(24,minmax(0,1fr))] gap-px overflow-hidden rounded-md bg-[#e8ebed]">
                {Array.from({ length: 24 }, (_, hour) => {
                  const { color, title } = cell(weekday, hour);
                  return (
                    <span
                      key={hour}
                      title={title}
                      style={{ backgroundColor: color }}
                      className="h-5"
                    />
                  );
                })}
                {now?.weekday === weekday && (
                  <span
                    aria-label="Current time"
                    className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-[#d83939] shadow-[0_0_0_1px_rgba(255,255,255,0.7)]"
                    style={{ left: `calc(${now.percent}% - 1px)` }}
                  />
                )}
              </div>
            </div>
          ))}
          <div className="ml-10 flex justify-between text-[10px] text-[#5f6973]">
            {["00", "06", "12", "18", "24"].map((hour) => (
              <span key={hour}>{hour}:00</span>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-[#4a535c]">
        {legend.map((item) => (
          <span key={item.label} className="inline-flex items-center gap-1.5">
            <i
              className="size-2 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
