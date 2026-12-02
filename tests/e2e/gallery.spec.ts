import Database from "better-sqlite3";
import { expect, test, type Page } from "@playwright/test";
import { E2E_DB } from "../../playwright.config";

test.beforeEach(async ({ request }) => {
  const { templates } = await (await request.get("/api/templates")).json();
  for (const t of templates) await request.delete(`/api/templates/${t.id}`);
});

const card = (page: Page, title: string) => page.locator("article").filter({ has: page.getByText(title, { exact: true }) });

async function saveAsNew(page: Page, design: string, label: string, name: string) {
  await page.goto(`/editor?design=${design}`);
  await page.getByLabel("Label", { exact: true }).fill(label);
  await page.getByRole("button", { name: "Save as new" }).click();
  await page.getByLabel("Template name").fill(name);
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(`Saved "${name}"`)).toBeVisible();
}

test("the gallery lists all built-in designs and opens one in the editor", async ({ page }) => {
  await page.goto("/");
  for (const name of ["Caption Berita", "Name Tag", "Breaking Bar", "Minimal Line", "Pill Tag", "Location Tag", "Quote", "Corner Badge"])
    await expect(card(page, name)).toBeVisible();
  await card(page, "Breaking Bar").getByRole("link", { name: "Use template" }).click();
  await expect(page).toHaveURL(/\/editor\?design=breaking-bar$/);
  await expect(page.getByLabel("Headline", { exact: true })).toBeVisible();
});

test("save as new, then open it from My templates", async ({ page }) => {
  await saveAsNew(page, "caption-berita", "Label A", "News A");
  await expect(page).toHaveURL(/\/editor\?template=/);
  await page.goto("/");
  await card(page, "News A").getByRole("link", { name: "Open" }).click();
  await expect(page.getByLabel("Label", { exact: true })).toHaveValue("Label A");
});

test("Save updates the open template", async ({ page }) => {
  await saveAsNew(page, "caption-berita", "Label A", "News A");
  await page.getByLabel("Label", { exact: true }).fill("Label B");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText('Saved "News A"')).toHaveCount(2);
  await page.reload();
  await expect(page.getByLabel("Label", { exact: true })).toHaveValue("Label B");
});

test("duplicate adds a copy and delete removes after confirm", async ({ page }) => {
  await saveAsNew(page, "caption-berita", "Label A", "News A");
  await page.goto("/");
  await card(page, "News A").getByRole("button", { name: "Duplicate" }).click();
  await expect(card(page, "News A (copy)")).toBeVisible();
  await card(page, "News A").getByRole("button", { name: "Delete" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(card(page, "News A")).toHaveCount(0);
  await expect(card(page, "News A (copy)")).toBeVisible();
});

test("empty state, and damaged rows are skipped with a notice", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("No saved templates yet")).toBeVisible();
  const db = new Database(E2E_DB);
  db.prepare("INSERT INTO templates (id, owner_id, name, params, created_at, updated_at) VALUES ('bad', NULL, 'bad', '{', 'x', 'x')").run();
  db.close();
  await page.reload();
  await expect(page.getByText("Some saved templates are damaged and were skipped")).toBeVisible();
  await (await page.request.delete("/api/templates/bad")).ok();
});

test("the API rejects invalid templates", async ({ request }) => {
  expect((await request.post("/api/templates", { data: { name: "x", params: { fps: 24 } } })).status()).toBe(400);
  expect((await request.post("/api/templates", { data: { name: " ", params: {} } })).status()).toBe(400);
  expect((await request.get("/api/templates/nope")).status()).toBe(404);
});

test("footer links to the source and ffmpeg.wasm", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Source code (GPL-3.0)" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Built with ffmpeg.wasm" })).toHaveAttribute("href", "https://github.com/ffmpegwasm/ffmpeg.wasm");
});
