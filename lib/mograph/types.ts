export type PresetId = "caption-berita" | "name-tag";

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
  position: "left" | "center" | "right";
  /** 0.6–1.6 */
  scale: number;
  /** px from the side and bottom edges, on the 1920×1080 canvas */
  margin: number;
}

export interface SavedTemplate {
  id: string;
  name: string;
  savedAt: string;
  params: CaptionParams;
}

/** Allowed ranges, shared by validation and the form controls. */
export const LIMITS = {
  duration: { min: 2, max: 30 },
  scale: { min: 0.6, max: 1.6 },
  margin: { min: 0, max: 400 },
  fps: [25, 30, 50, 60] as const,
} as const;
