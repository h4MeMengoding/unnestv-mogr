import type { CaptionParams, PresetId } from "../types";
import { breakingBar } from "./breaking-bar";
import { captionBerita } from "./caption-berita";
import { cornerBadge } from "./corner-badge";
import { locationTag } from "./location-tag";
import { minimalLine } from "./minimal-line";
import { nameTag } from "./name-tag";
import { pillTag } from "./pill-tag";
import { quote } from "./quote";

export type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** A built-in design ("template" in the UI). */
export interface Preset {
  id: PresetId;
  name: string;
  description: string;
  /** Form captions for the text fields; no `label` means the design has no label field. */
  fields: { label?: string; lines: string[] };
  defaults: CaptionParams;
  /** Draw frame at time t (seconds) on a cleared, transparent 1920×1080 canvas. No state between calls. */
  draw(ctx: Ctx2D, t: number, p: CaptionParams): void;
  fit(ctx: Ctx2D, p: CaptionParams): { factor: number; overflow: boolean };
}

export const PRESETS: Record<PresetId, Preset> = {
  "caption-berita": captionBerita,
  "name-tag": nameTag,
  "breaking-bar": breakingBar,
  "minimal-line": minimalLine,
  "pill-tag": pillTag,
  "location-tag": locationTag,
  quote,
  "corner-badge": cornerBadge,
};
