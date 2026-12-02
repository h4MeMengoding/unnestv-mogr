"use client";

import { PillGroup, Slider } from "../controls";
import { Notice } from "../feedback";
import { FONTS } from "../../lib/mograph/fonts";
import { PRESETS } from "../../lib/mograph/presets";
import { LIMITS, type CaptionParams, type FontId, type Fps, type PresetId } from "../../lib/mograph/types";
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

export function SettingsForm({
  value: p,
  onChange,
  overflow,
}: {
  value: CaptionParams;
  onChange: (p: CaptionParams) => void;
  overflow: boolean;
}) {
  const set = (patch: Partial<CaptionParams>) => onChange({ ...p, ...patch });
  const nameTag = p.preset === "name-tag";

  function switchPreset(id: PresetId) {
    if (id === p.preset) return;
    // new preset's look, current text kept
    const lines = id === "name-tag" ? [p.lines[0] ?? ""] : [p.lines[0] ?? "", p.lines[1] ?? ""];
    onChange({ ...PRESETS[id].defaults, label: p.label, lines, fps: p.fps });
  }

  const setLine = (i: number, v: string) => set({ lines: p.lines.map((l, k) => (k === i ? v : l)) });

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <p className={labelClass}>Preset</p>
        <PillGroup<PresetId>
          label="Preset"
          options={Object.values(PRESETS).map((x) => ({ value: x.id, label: x.name }))}
          value={p.preset}
          onChange={switchPreset}
        />
      </div>

      <div className="space-y-4">
        {nameTag ? (
          <>
            <TextField label="Nama" value={p.lines[0] ?? ""} onChange={(v) => setLine(0, v)} />
            <TextField label="Jabatan" value={p.label} onChange={(v) => set({ label: v })} />
          </>
        ) : (
          <>
            <TextField label="Label" value={p.label} onChange={(v) => set({ label: v })} />
            <TextField label="Baris 1" value={p.lines[0] ?? ""} onChange={(v) => setLine(0, v)} />
            <TextField label="Baris 2" value={p.lines[1] ?? ""} onChange={(v) => setLine(1, v)} />
          </>
        )}
        {overflow && <Notice>Teks terlalu panjang, ukuran sudah diperkecil maksimal</Notice>}
      </div>

      <Slider
        label="Durasi"
        unit="s"
        value={p.duration}
        min={LIMITS.duration.min}
        max={LIMITS.duration.max}
        onChange={(v) => set({ duration: v })}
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

      <div className="grid gap-2 sm:grid-cols-2">
        <ColorField label="Aksen" value={p.accent} onChange={(v) => set({ accent: v })} />
        <ColorField label="Latar" value={p.background} onChange={(v) => set({ background: v })} />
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

      <div className="space-y-2">
        <p className={labelClass}>Posisi</p>
        <PillGroup<CaptionParams["position"]>
          label="Posisi"
          options={[
            { value: "left", label: "Kiri" },
            { value: "center", label: "Tengah" },
            { value: "right", label: "Kanan" },
          ]}
          value={p.position}
          onChange={(v) => set({ position: v })}
        />
      </div>

      {/* Slider rounds to integers, so scale is edited as a percentage */}
      <Slider
        label="Ukuran"
        unit="%"
        value={Math.round(p.scale * 100)}
        min={Math.round(LIMITS.scale.min * 100)}
        max={Math.round(LIMITS.scale.max * 100)}
        onChange={(v) => set({ scale: v / 100 })}
      />
      <Slider
        label="Jarak tepi"
        unit="px"
        value={p.margin}
        min={LIMITS.margin.min}
        max={LIMITS.margin.max}
        step={5}
        onChange={(v) => set({ margin: v })}
      />
    </div>
  );
}
