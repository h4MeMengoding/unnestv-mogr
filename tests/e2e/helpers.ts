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
