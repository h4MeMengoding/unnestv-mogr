import { execFileSync } from "node:child_process";
import type { Download, Page } from "@playwright/test";

export function probe(file: string) {
  const out = execFileSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_name,profile,pix_fmt,width,height,r_frame_rate,nb_frames", "-of", "json", file]);
  return JSON.parse(out.toString()).streams[0];
}

export async function setSlider(page: Page, label: string, value: number) {
  await page.locator(`[id="slider-${label}"]`).fill(String(value));
}

export async function renderAndDownload(page: Page, dir: string): Promise<{ path: string; download: Download }> {
  const pending = page.waitForEvent("download", { timeout: 200_000 });
  await page.getByRole("button", { name: "Render .mov" }).click();
  const download = await pending;
  const path = `${dir}/${download.suggestedFilename()}`;
  await download.saveAs(path);
  return { path, download };
}

/** Alpha (0–65535) down one pixel column of frame n, decoded at 16 bits per channel. */
export function alphaColumn(file: string, n: number, x: number, y0: number, y1: number) {
  const raw = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-vf", `select=eq(n\\,${n})`, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgba64le", "-"], { maxBuffer: 64 << 20 });
  const out: number[] = [];
  for (let y = y0; y < y1; y++) out.push(raw.readUInt16LE(((y * 1920 + x) * 4 + 3) * 2));
  return out;
}

/**
 * Decodes with Apple's own ProRes decoder (AVFoundation: QuickTime, Premiere on macOS).
 * ffmpeg tolerates encoder bugs that Apple does not, so alpha must be checked here too.
 * Returns null where Apple's frameworks are not available.
 */
export function appleDecode(file: string, outDir: string, n: number, x: number, y0: number, y1: number) {
  if (process.platform !== "darwin") return null;
  const bin = `${outDir}/apple-decode`;
  execFileSync("swiftc", ["-O", "scripts/apple-decode.swift", "-o", bin], { stdio: "ignore" });
  const out = execFileSync(bin, [file, String(n), String(x), String(y0), String(y1)]);
  return JSON.parse(out.toString()) as { frames: number; ok: boolean; error: string | null; corner?: number; column?: number[] };
}
