"use client";

import { useState, type ReactNode } from "react";
import { Check, RotateCcw } from "lucide-react";
import { PillGroup, Slider } from "../controls";
import { Notice } from "../feedback";
import { track } from "../../lib/analytics";
import { FONTS } from "../../lib/mograph/fonts";
import { PALETTES, paletteOf } from "../../lib/mograph/palettes";
import { PRESETS } from "../../lib/mograph/presets";
import { LIMITS, type CaptionParams, type FontId, type Fps } from "../../lib/mograph/types";
import { inputClass, labelClass, selectClass } from "../../lib/ui";

const TABS = ["Text", "Style", "Layout", "Timing", "Bulk"] as const;
type Tab = (typeof TABS)[number];

function TextField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = `field-${label.replace(/\s+/g, "-").toLowerCase()}`;
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input id={id} className={inputClass} value={value} maxLength={120} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-[#e1e5e8] py-1.5 pr-1.5 pl-3 text-[13px] text-[#69737c]">
      <span className="min-w-0">
        {label}
        <span className="block font-mono text-[11px] uppercase text-[#17171c]">{value}</span>
      </span>
      <input
        type="color"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 w-10 shrink-0 cursor-pointer rounded border-0 bg-transparent"
      />
    </label>
  );
}

/** Ready-made accent + background pairs as bare swatches; the colour fields below still edit them. */
function PalettePicker({ p, onPick }: { p: CaptionParams; onPick: (c: { accent: string; background: string }) => void }) {
  const current = paletteOf(p)?.id;
  return (
    <div role="group" aria-label="Palettes" className="grid grid-cols-6 gap-2 sm:grid-cols-9 xl:grid-cols-6">
      {PALETTES.map((x) => {
        const on = x.id === current;
        return (
          <button
            key={x.id}
            type="button"
            aria-label={x.name}
            title={x.name}
            aria-pressed={on}
            onClick={() => {
              onPick({ accent: x.accent, background: x.background });
              track("palette_picked", { template: PRESETS[p.preset].name, palette: x.name });
            }}
            className={`relative grid aspect-[4/3] place-items-center overflow-hidden rounded-lg ring-offset-2 ${
              on ? "ring-2 ring-[#003c33]" : "ring-1 ring-black/10 hover:ring-2 hover:ring-[#9fb3ae]"
            }`}
            style={{ background: x.background }}
          >
            {/* accent stripe on the left, like the bar or box it colours in most designs */}
            <span aria-hidden className="absolute inset-y-0 left-0 w-[30%]" style={{ background: x.accent }} />
            {on && <Check aria-hidden size={14} strokeWidth={3} className="relative ml-[30%] text-white" />}
          </button>
        );
      })}
    </div>
  );
}

/** Controls for one design's params, split into tabs. Every slider resets to the design's default on double-click. */
export function SettingsForm({
  value: p,
  onChange,
  overflow,
  bulk,
}: {
  value: CaptionParams;
  onChange: (p: CaptionParams) => void;
  overflow: boolean;
  /** Content of the Bulk tab. */
  bulk: ReactNode;
}) {
  const [tab, setTab] = useState<Tab>("Text");
  const design = PRESETS[p.preset];
  const def = design.defaults;
  const set = (patch: Partial<CaptionParams>) => onChange({ ...p, ...patch });
  const isDefaultColors = p.accent.toLowerCase() === def.accent.toLowerCase() && p.background.toLowerCase() === def.background.toLowerCase();
  const setLine = (i: number, v: string) => set({ lines: p.lines.map((l, k) => (k === i ? v : l)) });

  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Settings" className="grid grid-cols-5 rounded-xl bg-[#f4f6f7] p-1">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            id={`settings-tab-${t}`}
            aria-selected={tab === t}
            aria-controls={`settings-panel-${t}`}
            onClick={() => setTab(t)}
            className={`min-h-9 rounded-lg text-[13px] ${tab === t ? "bg-white font-medium text-[#17171c] shadow-sm" : "text-[#69737c] hover:text-[#17171c]"}`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* shown on every tab (Bulk names the rows itself): size and position changes can cause it too */}
      {overflow && tab !== "Bulk" && <Notice>Text is too long; it has already been shrunk as far as it can go.</Notice>}

      <div role="tabpanel" id={`settings-panel-${tab}`} aria-labelledby={`settings-tab-${tab}`} className="space-y-4">
        {tab === "Text" && (
          <>
            {design.fields.lines.map((caption, i) => (
              <TextField key={caption} label={caption} value={p.lines[i] ?? ""} onChange={(v) => setLine(i, v)} />
            ))}
            {design.fields.label && <TextField label={design.fields.label} value={p.label} onChange={(v) => set({ label: v })} />}
          </>
        )}

        {tab === "Style" && (
          <>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className={labelClass}>Palette</p>
                <button
                  type="button"
                  title="Back to this template's own colours"
                  disabled={isDefaultColors}
                  onClick={() => set({ accent: def.accent, background: def.background })}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#e1e5e8] px-2.5 py-1 text-[12px] text-[#17171c] hover:bg-[#f4f6f7] disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent"
                >
                  <RotateCcw size={12} aria-hidden />
                  Default
                </button>
              </div>
              <PalettePicker p={p} onPick={set} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Accent" value={p.accent} onChange={(v) => set({ accent: v })} />
              <ColorField label="Background" value={p.background} onChange={(v) => set({ background: v })} />
            </div>
            <div>
              <label htmlFor="field-font" className={labelClass}>
                Font
              </label>
              <select
                id="field-font"
                className={`${selectClass} mt-2 w-full`}
                value={p.font}
                onChange={(e) => {
                  set({ font: e.target.value as FontId });
                  track("font_picked", { template: design.name, font: FONTS[e.target.value as FontId].label });
                }}
              >
                {(Object.keys(FONTS) as FontId[]).map((id) => (
                  <option key={id} value={id}>
                    {FONTS[id].label}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        {tab === "Layout" && (
          <>
            <p className="text-[12px] leading-5 text-[#8b959c]">Drag the preview to move the graphic. Double-click a slider to reset it.</p>
            <Slider label="X" unit="px" value={p.x} min={LIMITS.x.min} max={LIMITS.x.max} onChange={(v) => set({ x: v })} onReset={() => set({ x: def.x })} />
            <Slider label="Y" unit="px" value={p.y} min={LIMITS.y.min} max={LIMITS.y.max} onChange={(v) => set({ y: v })} onReset={() => set({ y: def.y })} />
            {/* Slider rounds to integers, so scale is edited as a percentage */}
            <Slider
              label="Size"
              unit="%"
              value={Math.round(p.scale * 100)}
              min={Math.round(LIMITS.scale.min * 100)}
              max={Math.round(LIMITS.scale.max * 100)}
              onChange={(v) => set({ scale: v / 100 })}
              onReset={() => set({ scale: def.scale })}
            />
          </>
        )}

        {tab === "Bulk" && bulk}

        {tab === "Timing" && (
          <>
            <Slider
              label="Duration"
              unit="s"
              value={p.duration}
              min={LIMITS.duration.min}
              max={LIMITS.duration.max}
              onChange={(v) => set({ duration: v })}
              onReset={() => set({ duration: def.duration })}
            />
            <div className="space-y-2">
              <p className={labelClass}>FPS</p>
              <PillGroup<Fps>
                label="FPS"
                options={LIMITS.fps.map((f) => ({ value: f, label: String(f) }))}
                value={p.fps}
                onChange={(v) => set({ fps: v })}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
