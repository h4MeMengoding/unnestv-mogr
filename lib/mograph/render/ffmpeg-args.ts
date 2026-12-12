import type { CaptionParams } from "../types";

/** One raw frame (pixels.ts) to a one-frame ProRes 4444 + alpha .mov, bt709-tagged. */
export const buildArgs = (fps: number): string[] => [
  "-f", "rawvideo", "-pixel_format", "yuva444p10le", "-video_size", "1920x1080", "-framerate", String(fps), "-i", "frame.yuv",
  "-c:v", "prores_ks", "-profile:v", "4444", "-alpha_bits", "16", "-vendor", "apl0",
  "-color_range", "tv", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
  "-y", "out.mov",
];

export const frameCount = (duration: number, fps: number) => Math.round(duration * fps);

function slug(s: string) {
  return s
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Up to `max` chars, cut at a word boundary when one is in reach. */
function shorten(s: string, max = 40) {
  if (s.length <= max) return s;
  const cut = s.slice(0, max + 1).lastIndexOf("-");
  return (cut > 0 ? s.slice(0, cut) : s.slice(0, max)).replace(/-+$/, "");
}

/** For a bulk render: named after the template. */
export const zipFileName = (template: string) => [slug(template), "clips.zip"].filter(Boolean).join("-");

/** Named after the main text (the name / headline, `lines[0]`); the label is the fallback. */
export function clipFileName(p: CaptionParams) {
  return `${shorten(slug(p.lines[0] ?? "") || slug(p.label)) || "clip"}.mov`;
}
