"use client";

import { PillGroup, Slider } from "../controls";
import { Notice } from "../feedback";
import { FONTS } from "../../lib/mograph/fonts";
import { PRESETS } from "../../lib/mograph/presets";
import { LIMITS, type CaptionParams, type FontId, type Fps } from "../../lib/mograph/types";
import { inputClass, labelClass, selectClass } from "../../lib/ui";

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
    <label className="flex items-center justify-between gap-3 rounded-xl border border-[#e1e5e8] px-3 py-2 text-[13px] text-[#69737c]">
      {label}
      <span className="flex items-center gap-2 font-mono text-[12px] uppercase text-[#17171c]">
        {value}
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent" />
      </span>
    </label>
  );
}

/** Controls for one design's params. Every slider resets to the design's default on double-click. */
export function SettingsForm({
  value: p,
  onChange,
  overflow,
}: {
  value: CaptionParams;
  onChange: (p: CaptionParams) => void;
  overflow: boolean;
}) {
  const design = PRESETS[p.preset];
  const def = design.defaults;
  const set = (patch: Partial<CaptionParams>) => onChange({ ...p, ...patch });
  const setLine = (i: number, v: string) => set({ lines: p.lines.map((l, k) => (k === i ? v : l)) });

  return (
    <div className="space-y-5">
      <div className="space-y-4">
        {design.fields.lines.map((caption, i) => (
          <TextField key={caption} label={caption} value={p.lines[i] ?? ""} onChange={(v) => setLine(i, v)} />
        ))}
        {design.fields.label && <TextField label={design.fields.label} value={p.label} onChange={(v) => set({ label: v })} />}
        {overflow && <Notice>Text is too long; it has already been shrunk as far as it can go.</Notice>}
      </div>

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

      <div className="grid gap-2">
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
          onChange={(e) => set({ font: e.target.value as FontId })}
        >
          {(Object.keys(FONTS) as FontId[]).map((id) => (
            <option key={id} value={id}>
              {FONTS[id].label}
            </option>
          ))}
        </select>
      </div>

      <p className="text-[12px] leading-5 text-[#8b959c]">Drag the preview to move the graphic. Double-click any slider to reset it.</p>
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
    </div>
  );
}
