import type { CaptionParams, PresetId } from "../types";
import { captionBerita } from "./caption-berita";
import { nameTag } from "./name-tag";

export type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export interface Preset {
  id: PresetId;
  name: string;
  defaults: CaptionParams;
  /** Draw frame at time t (seconds) on a cleared, transparent 1920×1080 canvas. No state between calls. */
  draw(ctx: Ctx2D, t: number, p: CaptionParams): void;
  fit(ctx: Ctx2D, p: CaptionParams): { factor: number; overflow: boolean };
}

export const PRESETS: Record<PresetId, Preset> = {
  "caption-berita": captionBerita,
  "name-tag": nameTag,
};
