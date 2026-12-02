import type { CaptionParams } from "../types";

/**
 * ProRes 4444 + alpha, bt709-tagged, from f00000.png… frames.
 * "-filter_threads 1": with the multi-thread core, exec() never returns when the scale filter is threaded.
 * "-threads 4" on the input: decoding 16-bit PNGs is the slow part; threaded decoding is safe (≈20% faster encode).
 */
export const buildArgs = (fps: number): string[] => [
  "-filter_threads", "1",
  "-threads", "4", "-framerate", String(fps), "-i", "f%05d.png",
  "-vf", "scale=out_color_matrix=bt709:out_range=tv",
  "-c:v", "prores_ks", "-profile:v", "4444", "-pix_fmt", "yuva444p10le", "-alpha_bits", "16", "-vendor", "apl0",
  "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
  "out.mov",
];

export const frameCount = (duration: number, fps: number) => Math.round(duration * fps);

export const frameName = (n: number) => `f${String(n).padStart(5, "0")}.png`;

function slug(s: string) {
  return s
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");
}

export function clipFileName(p: CaptionParams) {
  const name = slug(p.label) || slug(p.lines[0] ?? "") || "clip";
  return `${p.preset}-${name}-${p.fps}fps.mov`;
}
