// Shared by the browser and the API routes: everything read from the database or a request goes through here.
import { FONTS } from "./fonts";
import { PRESETS } from "./presets";
import { LIMITS, type CaptionParams } from "./types";

const inRange = (v: unknown, r: { min: number; max: number }) => typeof v === "number" && v >= r.min && v <= r.max;
const isInt = (v: unknown, r: { min: number; max: number }) => Number.isInteger(v) && inRange(v, r);
const isHex = (v: unknown) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
const isText = (v: unknown) => typeof v === "string" && v.length <= 200;

export function isCaptionParams(x: unknown): x is CaptionParams {
  if (!x || typeof x !== "object") return false;
  const p = x as Record<string, unknown>;
  return (
    typeof p.preset === "string" &&
    Object.hasOwn(PRESETS, p.preset) &&
    isText(p.label) &&
    Array.isArray(p.lines) &&
    p.lines.length >= 1 &&
    p.lines.length <= 2 &&
    p.lines.every(isText) &&
    inRange(p.duration, LIMITS.duration) &&
    (LIMITS.fps as readonly unknown[]).includes(p.fps) &&
    isHex(p.accent) &&
    isHex(p.background) &&
    typeof p.font === "string" &&
    Object.hasOwn(FONTS, p.font) &&
    inRange(p.scale, LIMITS.scale) &&
    isInt(p.x, LIMITS.x) &&
    isInt(p.y, LIMITS.y)
  );
}

/** Trimmed template name, or null when it is not 1–60 characters. */
export function templateName(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const name = v.trim();
  return name.length >= 1 && name.length <= 60 ? name : null;
}
