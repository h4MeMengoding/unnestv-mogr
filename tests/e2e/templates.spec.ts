import { expect, test, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

async function saveTemplate(page: Page, label: string, name: string) {
  await page.getByLabel("Label").fill(label);
  await page.getByLabel("Judul template").fill(name);
  await page.getByRole("button", { name: "Simpan template" }).click();
  await page.goto("/template");
}

const card = (page: Page, title: string) => page.locator("article").filter({ has: page.getByText(title, { exact: true }) });

test("a saved template shows as a card and opens in the editor", async ({ page }) => {
  await saveTemplate(page, "Label A", "Berita A");
  await expect(card(page, "Berita A")).toBeVisible();
  await card(page, "Berita A").getByRole("button", { name: "Buka" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByLabel("Label")).toHaveValue("Label A");
});

test("duplicate adds a copy and delete removes after confirm", async ({ page }) => {
  await saveTemplate(page, "Label A", "Berita A");
  await card(page, "Berita A").getByRole("button", { name: "Duplikat" }).click();
  await expect(card(page, "Berita A (salinan)")).toBeVisible();

  await card(page, "Berita A").getByRole("button", { name: "Hapus" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Hapus" }).click();
  await expect(card(page, "Berita A")).toHaveCount(0);
  await expect(card(page, "Berita A (salinan)")).toBeVisible();
});

test("corrupt template data shows a notice and the empty state", async ({ page }) => {
  await page.evaluate(() => localStorage.setItem("utv-mograph:templates:v1", "{"));
  await page.goto("/template");
  await expect(page.getByText("Data template rusak dan diabaikan")).toBeVisible();
  await expect(page.getByText("Belum ada template")).toBeVisible();
});

test("footer links to the source and ffmpeg.wasm", async ({ page }) => {
  await expect(page.getByRole("link", { name: "Kode sumber (GPL-3.0)" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Dibuat dengan ffmpeg.wasm" })).toHaveAttribute("href", "https://github.com/ffmpegwasm/ffmpeg.wasm");
});
