import { expect, test } from "@playwright/test";
import { probe, renderAndDownload, setSlider } from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test("renders a 2 s / 25 fps caption to ProRes 4444 with alpha", async ({ page }, info) => {
  await page.getByLabel("Label").fill("Uji");
  await setSlider(page, "Durasi", 2);
  await page.getByRole("group", { name: "FPS" }).getByRole("button", { name: "25" }).click();
  const { path, download } = await renderAndDownload(page, info.outputDir);
  expect(download.suggestedFilename()).toBe("caption-berita-uji-25fps.mov");
  expect(probe(path)).toMatchObject({ codec_name: "prores", profile: "4444", width: 1920, height: 1080, r_frame_rate: "25/1", nb_frames: "50" });
  expect(probe(path).pix_fmt).toMatch(/^yuva444p/);
});

test("cancel stops a render and the next render still works", async ({ page }, info) => {
  await setSlider(page, "Durasi", 10);
  await page.getByRole("group", { name: "FPS" }).getByRole("button", { name: "25" }).click();
  await page.getByRole("button", { name: "Render .mov" }).click();
  await page.getByRole("button", { name: "Batal" }).click({ timeout: 10_000 });
  await expect(page.getByText("Render dibatalkan")).toBeVisible();
  await expect(page.getByRole("button", { name: "Render .mov" })).toBeEnabled();

  await setSlider(page, "Durasi", 2);
  const { path } = await renderAndDownload(page, info.outputDir);
  expect(probe(path)).toMatchObject({ nb_frames: "50", r_frame_rate: "25/1" });
});

test("the draft survives a reload", async ({ page }) => {
  await page.getByLabel("Label").fill("Uji draft");
  await page.waitForTimeout(800);
  await page.reload();
  await expect(page.getByLabel("Label")).toHaveValue("Uji draft");
});

test("name tag preset swaps the fields to Nama and Jabatan", async ({ page }) => {
  await page.getByRole("group", { name: "Preset" }).getByRole("button", { name: "Name Tag" }).click();
  await expect(page.getByLabel("Nama")).toBeVisible();
  await expect(page.getByLabel("Jabatan")).toBeVisible();
});

test("very long text shows the overflow notice", async ({ page }) => {
  await page.getByLabel("Baris 1").fill("Sangat panjang ".repeat(20));
  await expect(page.getByText("Teks terlalu panjang")).toBeVisible();
});

test("leaving the editor mid-render cancels the render", async ({ page }) => {
  let downloads = 0;
  page.on("download", () => downloads++);
  await setSlider(page, "Durasi", 4);
  await page.getByRole("group", { name: "FPS" }).getByRole("button", { name: "25" }).click();
  await page.getByRole("button", { name: "Render .mov" }).click();
  await expect(page.getByRole("button", { name: "Batal" })).toBeVisible();
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Template saya" }).click();
  await expect(page).toHaveURL(/\/template$/);
  await page.waitForTimeout(12_000); // longer than a 4 s / 25 fps render takes here
  expect(downloads).toBe(0);
});
