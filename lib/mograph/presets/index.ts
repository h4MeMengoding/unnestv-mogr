import type { CaptionParams, PresetId } from "../types";
import { breakingBar } from "./breaking-bar";
import { captionBerita } from "./caption-berita";
import { cornerBadge } from "./corner-badge";
import { locationTag } from "./location-tag";
import { ltFormal, ltFormal3 } from "./lt-formal";
import { minimalLine } from "./minimal-line";
import { pillTag } from "./pill-tag";
import { quote } from "./quote";
import { cardShimmer } from "./card-shimmer";
import { splitReveal } from "./split-reveal";
import { liveBadge } from "./live-badge";
import { newsTicker } from "./news-ticker";
import { stackedBars } from "./stacked-bars";
import { signature } from "./signature";
import { brackets } from "./brackets";
import { typewriter } from "./typewriter";
import { lightSweep } from "./light-sweep";
import { chevron } from "./chevron";
import { slideStack } from "./slide-stack";
import { circleBadge } from "./circle-badge";
import { topicProgress } from "./topic-progress";
import { equalizer } from "./equalizer";
import { headlineCard } from "./headline-card";
import { socialHandle } from "./social-handle";
import { eventTag } from "./event-tag";
import { dotLine } from "./dot-line";
import { ribbon } from "./ribbon";
import { alertFlash } from "./alert-flash";
import { outlineTrace } from "./outline-trace";

export type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** A built-in design ("template" in the UI). */
export interface Preset {
  id: PresetId;
  name: string;
  /** Form captions for the text fields; no `label` means the design has no label field. */
  fields: { label?: string; lines: string[] };
  defaults: CaptionParams;
  /** Draw frame at time t (seconds) on a cleared, transparent 1920×1080 canvas. No state between calls. */
  draw(ctx: Ctx2D, t: number, p: CaptionParams): void;
  fit(ctx: Ctx2D, p: CaptionParams): { factor: number; overflow: boolean };
  /** false: render each frame at one instant. For designs matched to a reference that has no motion blur. */
  motionBlur?: boolean;
  /** Shown first in the gallery, with a "Pinned" badge. */
  pinned?: boolean;
}

// gallery order; pinned designs are listed first
export const PRESETS: Record<PresetId, Preset> = {
  "lt-formal": ltFormal,
  "lt-formal-3": ltFormal3,
  "caption-berita": captionBerita,
  "breaking-bar": breakingBar,
  "minimal-line": minimalLine,
  "pill-tag": pillTag,
  "location-tag": locationTag,
  quote,
  "corner-badge": cornerBadge,
  "card-shimmer": cardShimmer,
  "split-reveal": splitReveal,
  "live-badge": liveBadge,
  "news-ticker": newsTicker,
  "stacked-bars": stackedBars,
  signature: signature,
  brackets: brackets,
  typewriter: typewriter,
  "light-sweep": lightSweep,
  chevron: chevron,
  "slide-stack": slideStack,
  "circle-badge": circleBadge,
  "topic-progress": topicProgress,
  equalizer: equalizer,
  "headline-card": headlineCard,
  "social-handle": socialHandle,
  "event-tag": eventTag,
  "dot-line": dotLine,
  ribbon: ribbon,
  "alert-flash": alertFlash,
  "outline-trace": outlineTrace,
};
