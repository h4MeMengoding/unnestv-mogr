import { FONTS } from "./fonts";
import { LIMITS, type CaptionParams, type SavedTemplate } from "./types";

const TEMPLATES = "utv-mograph:templates:v1";
const DRAFT = "utv-mograph:draft:v1";

const inRange = (v: unknown, r: { min: number; max: number }) => typeof v === "number" && v >= r.min && v <= r.max;
const isHex = (v: unknown) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);

/** Validates data read back from localStorage, which may be old, edited or corrupt. */
export function isCaptionParams(x: unknown): x is CaptionParams {
  if (!x || typeof x !== "object") return false;
  const p = x as Record<string, unknown>;
  return (
    (p.preset === "caption-berita" || p.preset === "name-tag") &&
    typeof p.label === "string" &&
    Array.isArray(p.lines) &&
    p.lines.length >= 1 &&
    p.lines.length <= 2 &&
    p.lines.every((l) => typeof l === "string") &&
    inRange(p.duration, LIMITS.duration) &&
    (LIMITS.fps as readonly unknown[]).includes(p.fps) &&
    isHex(p.accent) &&
    isHex(p.background) &&
    typeof p.font === "string" &&
    p.font in FONTS &&
    (p.position === "left" || p.position === "center" || p.position === "right") &&
    inRange(p.scale, LIMITS.scale) &&
    inRange(p.margin, LIMITS.margin)
  );
}

const isTemplate = (x: unknown): x is SavedTemplate => {
  const t = x as SavedTemplate;
  return !!t && typeof t.id === "string" && typeof t.name === "string" && typeof t.savedAt === "string" && isCaptionParams(t.params);
};

function read(key: string): unknown {
  const raw = localStorage.getItem(key);
  return raw === null ? undefined : JSON.parse(raw);
}

export function loadTemplates(): { templates: SavedTemplate[]; corrupt: boolean } {
  try {
    const data = read(TEMPLATES);
    if (data === undefined) return { templates: [], corrupt: false };
    if (!Array.isArray(data)) return { templates: [], corrupt: true };
    const templates = data.filter(isTemplate);
    return { templates, corrupt: templates.length !== data.length };
  } catch {
    return { templates: [], corrupt: true };
  }
}

export function saveTemplates(list: SavedTemplate[]) {
  localStorage.setItem(TEMPLATES, JSON.stringify(list));
}

export function loadDraft(): CaptionParams | null {
  try {
    const data = read(DRAFT);
    return isCaptionParams(data) ? data : null;
  } catch {
    return null;
  }
}

export function saveDraft(p: CaptionParams) {
  localStorage.setItem(DRAFT, JSON.stringify(p));
}
