export type PresetId =
  | "caption-berita"
  | "name-tag"
  | "breaking-bar"
  | "minimal-line"
  | "pill-tag"
  | "location-tag"
  | "quote"
  | "corner-badge";

export type FontId =
  | "montserrat"
  | "fira-sans"
  | "inter"
  | "poppins"
  | "roboto"
  | "open-sans"
  | "plus-jakarta-sans";

export type Weight = 400 | 600 | 700;

export type Fps = 25 | 30 | 50 | 60;

export interface CaptionParams {
  preset: PresetId;
  /** caption: label above the text; name tag: role/title */
  label: string;
  /** caption: 1–2 lines; name tag: [name] */
  lines: string[];
  /** seconds, including the in and out animation */
  duration: number;
  fps: Fps;
  accent: string;
  background: string;
  font: FontId;
  /** 0.6–1.6 */
  scale: number;
  /** anchor point in px on the 1920×1080 canvas; each design documents its anchor (usually bottom-left) */
  x: number;
  y: number;
}

export interface SavedTemplate {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  params: CaptionParams;
}

/** Allowed ranges, shared by validation and the form controls. */
export const LIMITS = {
  duration: { min: 2, max: 30 },
  scale: { min: 0.6, max: 1.6 },
  x: { min: 0, max: 1920 },
  y: { min: 0, max: 1080 },
  fps: [25, 30, 50, 60] as const,
} as const;
