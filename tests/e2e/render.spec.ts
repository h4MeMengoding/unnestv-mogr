import { expect, test } from "@playwright/test";
import { alphaColumn, appleDecode, probe, renderAndDownload, setSlider } from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.goto("/editor?design=caption-berita");
});

test("renders a 2 s / 25 fps caption to ProRes 4444 with alpha", async ({ page }, info) => {
  await page.getByLabel("Label", { exact: true }).fill("Uji");
  await setSlider(page, "Duration", 2);
  await page.getByRole("group", { name: "FPS" }).getByRole("button", { name: "25" }).click();
  const { path, download } = await renderAndDownload(page, info.outputDir);
  expect(download.suggestedFilename()).toBe("caption-berita-uji-25fps.mov");
  expect(probe(path)).toMatchObject({ codec_name: "prores", profile: "4444", width: 1920, height: 1080, r_frame_rate: "25/1", nb_frames: "50" });
  expect(probe(path).pix_fmt).toMatch(/^yuva444p/);
});

test("cancel stops a render and the next render still works", async ({ page }, info) => {
  await setSlider(page, "Duration", 10);
  await page.getByRole("group", { name: "FPS" }).getByRole("button", { name: "25" }).click();
  await page.getByRole("button", { name: "Render .mov" }).click();
  await page.getByRole("button", { name: "Cancel" }).click({ timeout: 10_000 });
  await expect(page.getByText("Render cancelled")).toBeVisible();
  await expect(page.getByRole("button", { name: "Render .mov" })).toBeEnabled();

  await setSlider(page, "Duration", 2);
  const { path } = await renderAndDownload(page, info.outputDir);
  expect(probe(path)).toMatchObject({ nb_frames: "50", r_frame_rate: "25/1" });
});

test("each design shows its own fields", async ({ page }) => {
  await page.goto("/editor?design=name-tag");
  await expect(page.getByLabel("Name", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Role", { exact: true })).toBeVisible();
  await page.goto("/editor?design=pill-tag");
  await expect(page.getByLabel("Text", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Role", { exact: true })).toHaveCount(0);
});

test("very long text shows the overflow notice", async ({ page }) => {
  await page.getByLabel("Line 1").fill("Very long text ".repeat(20));
  await expect(page.getByText("Text is too long")).toBeVisible();
});

test("double-clicking a slider resets it to the design default", async ({ page }) => {
  await setSlider(page, "X", 500);
  await expect(page.locator('[id="slider-X"]')).toHaveValue("500");
  await page.locator('[id="slider-X"]').dblclick();
  await expect(page.locator('[id="slider-X"]')).toHaveValue("110");
});

test("dragging the preview moves the graphic", async ({ page }) => {
  const canvas = page.getByLabel("Preview, drag to move");
  const box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + box.width / 10, box.y + box.height / 2 - box.height / 10, { steps: 5 });
  await page.mouse.up();
  // a tenth of the width is 192 px on the 1920 canvas
  await expect(page.locator('[id="slider-X"]')).toHaveValue("302");
  await expect(page.locator('[id="slider-Y"]')).toHaveValue("890");
});

test("background toggle is an icon button", async ({ page }) => {
  const toggle = page.getByRole("button", { name: "Dark background" });
  await expect(toggle).toHaveText("");
  await toggle.click();
  await expect(page.getByRole("button", { name: "Checkerboard background" })).toBeVisible();
});

test("leaving the editor mid-render cancels the render", async ({ page }) => {
  let downloads = 0;
  page.on("download", () => downloads++);
  await setSlider(page, "Duration", 4);
  await page.getByRole("group", { name: "FPS" }).getByRole("button", { name: "25" }).click();
  await page.getByRole("button", { name: "Render .mov" }).click();
  await expect(page.getByRole("button", { name: "Cancel" })).toBeVisible();
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Templates" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.waitForTimeout(12_000); // longer than a 4 s / 25 fps render takes here
  expect(downloads).toBe(0);
});

test("the transparent gradient keeps more than 8-bit precision (no banding)", async ({ page }, info) => {
  await setSlider(page, "Duration", 4);
  await page.getByRole("group", { name: "FPS" }).getByRole("button", { name: "25" }).click();
  const { path } = await renderAndDownload(page, info.outputDir);
  const col = alphaColumn(path, 50, 1500, 700, 1080); // t = 2 s, gradient fully in
  expect(col.every((a, i) => i === 0 || a >= col[i - 1])).toBe(true);
  // 380 rows: an 8-bit canvas can only give 221 alpha steps here
  expect(new Set(col).size).toBeGreaterThan(300);
});

test("Apple's decoder (QuickTime, Premiere) reads the alpha channel", async ({ page }, info) => {
  test.skip(process.platform !== "darwin", "needs macOS AVFoundation");
  await setSlider(page, "Duration", 4);
  await page.getByRole("group", { name: "FPS" }).getByRole("button", { name: "25" }).click();
  const { path } = await renderAndDownload(page, info.outputDir);
  const r = appleDecode(path, info.outputDir, 50, 1500, 700, 1080)!; // t = 2 s, gradient fully in
  expect(r.error).toBeNull();
  expect(r).toMatchObject({ ok: true, frames: 100, corner: 0 });
  // the gradient fades from transparent at the top to partly opaque at the bottom
  expect(r.column![0]).toBe(0);
  expect(r.column!.some((a) => a > 0 && a < 255)).toBe(true);
});
