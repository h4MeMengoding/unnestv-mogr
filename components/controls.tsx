"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { headingFont } from "../lib/ui";

type Option<T> = { value: T; label: string };

/** Boxed segmented control, e.g. chart time range. */
export function RangeTabs<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="grid grid-cols-4 rounded-xl border border-[#e1e5e8] bg-white p-1 shadow-sm sm:grid-flow-col sm:grid-cols-none">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={`min-h-10 rounded-lg px-2 py-2 text-[13px] ${value === option.value ? "bg-[#17171c] text-white" : "text-[#69737c]"}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Single-choice pills. */
export function PillGroup<T extends string | number>({
  label,
  options,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  options: Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          disabled={disabled}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={
            "rounded-full border px-4 py-2 text-[13px] transition disabled:opacity-50 " +
            (value === option.value
              ? "border-[#17171c] bg-[#17171c] text-white"
              : "border-[#dfe4e7] text-[#69737c] hover:bg-[#f4f6f7]")
          }
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Multi-select green chips, e.g. chart series or weekdays. */
export function ToggleChips<T extends string | number>({
  options,
  values,
  onChange,
  disabled = false,
}: {
  options: Option<T>[];
  values: T[];
  onChange: (values: T[]) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = values.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            disabled={disabled}
            aria-pressed={active}
            onClick={() =>
              onChange(
                active
                  ? values.filter((item) => item !== option.value)
                  : [...values, option.value],
              )
            }
            className={`rounded-lg border px-3 py-1.5 text-[13px] transition-colors disabled:opacity-40 ${active ? "border-[#003c33] bg-[#003c33] text-white" : "border-[#e1e5e8] bg-white text-[#69737c] hover:border-[#aeb8bd]"}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** Boxed checkbox row with title and description. */
export function CheckboxCard({
  title,
  description,
  checked,
  onChange,
  disabled,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex items-start justify-between gap-4 rounded-xl border border-[#cdd3d8] bg-[#f8faf9] p-3">
      <span>
        <span className="block text-sm font-medium text-[#1f2529]">
          {title}
        </span>
        <span className="mt-1 block text-xs leading-5 text-[#4a535c]">
          {description}
        </span>
      </span>
      <input
        className="mt-1 size-4 accent-[#003c33]"
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  );
}

/** One-line checkbox with hint. */
export function InlineToggle({
  label,
  checked,
  disabled,
  onChange,
  hint,
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
  hint?: string;
}) {
  return (
    <label className="flex items-center justify-between gap-3 text-[13px]">
      <span className="min-w-0">
        <span className="font-medium text-[#17171c]">{label}</span>
        {hint && <span className="ml-2 text-[#8b959c]">{hint}</span>}
      </span>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="size-4 accent-[#003c33]"
      />
    </label>
  );
}

export function Slider({
  label,
  unit,
  value,
  min,
  max,
  step = 1,
  signed = false,
  disabled = false,
  onChange,
  onReset,
  note,
}: {
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  signed?: boolean;
  disabled?: boolean;
  onChange: (value: number) => void;
  /** Called on double-click of the slider or its value, e.g. to restore a default. */
  onReset?: () => void;
  note?: string;
}) {
  const clamp = (next: number) =>
    Math.min(max, Math.max(min, Math.round(next)));
  const roundButton =
    "grid size-7 place-items-center rounded-full border border-[#dfe4e7] text-[#69737c] hover:bg-[#f4f6f7] disabled:opacity-40";
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label
          htmlFor={`slider-${label}`}
          className="text-[13px] text-[#69737c]"
        >
          {label}
        </label>
        <p
          onDoubleClick={disabled ? undefined : onReset}
          className={`text-[22px] font-medium tabular-nums tracking-[-0.03em] text-[#17171c] ${headingFont}`}
        >
          {signed && value > 0 ? "+" : ""}
          {value}
          <span className="ml-1 text-[13px] text-[#69737c]">{unit}</span>
        </p>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          disabled={disabled || value <= min}
          onClick={() => onChange(clamp(value - step))}
          className={roundButton}
        >
          −
        </button>
        <input
          id={`slider-${label}`}
          type="range"
          title={onReset ? "Double-click to reset" : undefined}
          onDoubleClick={disabled ? undefined : onReset}
          min={min}
          max={max}
          step={step}
          value={clamp(value)}
          disabled={disabled}
          onChange={(event) => onChange(clamp(Number(event.target.value)))}
          className="min-w-0 flex-1 accent-[#003c33]"
        />
        <button
          type="button"
          aria-label={`Increase ${label}`}
          disabled={disabled || value >= max}
          onClick={() => onChange(clamp(value + step))}
          className={roundButton}
        >
          +
        </button>
      </div>
      <p className="mt-1 flex justify-between text-[12px] text-[#8b959c]">
        <span>
          {min}
          {unit}
        </span>
        <span>{note}</span>
        <span>
          {max}
          {unit}
        </span>
      </p>
    </div>
  );
}

/** Collapsible text block, e.g. changelog. */
export function Collapsible({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <details className="group rounded-xl border border-[#cdd3d8] bg-[#f8faf9] text-sm leading-6 text-[#4a535c]">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 font-medium text-[#17171c] [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown
          size={15}
          className="text-[#4a535c] transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="whitespace-pre-wrap border-t border-[#cdd3d8] px-3 py-2">
        {children}
      </div>
    </details>
  );
}

/** Dark command line with copy button. */
export function CopyCommand({ command }: { command: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-stretch gap-2">
      <code className="min-w-0 flex-1 overflow-x-auto rounded-xl bg-[#0f1b1a] px-4 py-3 font-mono text-sm whitespace-nowrap text-[#edfce9]">
        {command}
      </code>
      <button
        type="button"
        className="rounded-xl bg-[#003c33] px-4 text-sm text-[#edfce9]"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(command);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {}
        }}
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
