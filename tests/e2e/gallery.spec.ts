import { expect, test, type Page } from "@playwright/test";

// Saved templates live in localStorage, and every test gets a fresh browser context, so each starts empty.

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
  const names = ["Name & Title", "Name, Title & Institution", "Caption Berita", "Breaking Bar", "Minimal Line", "Pill Tag", "Location Tag", "Quote", "Corner Badge", "Card Shimmer", "Split Reveal", "Live Badge", "News Ticker", "Stacked Bars", "Signature", "Brackets", "Typewriter", "Light Sweep", "Chevron", "Slide Stack", "Circle Badge", "Topic Progress", "Equalizer", "Headline Card", "Social Handle", "Event Tag", "Dot Line", "Ribbon", "Alert Flash", "Outline Trace"];
  const pages = page.getByRole("navigation", { name: "Template pages" });
  // 3 columns × 3 rows
  for (let i = 0; i < names.length; i += 9) {
    await expect(pages.getByText(`Page ${i / 9 + 1} of 4`)).toBeVisible();
    await expect(page.locator("article")).toHaveCount(Math.min(9, names.length - i));
    for (const name of names.slice(i, i + 9)) await expect(card(page, name)).toBeVisible();
    if (i + 9 < names.length) await pages.getByRole("button", { name: "Next" }).click();
  }
  await expect(pages.getByRole("button", { name: "Next" })).toBeDisabled();
  for (let i = 0; i < 3; i++) await pages.getByRole("button", { name: "Previous" }).click();
  await card(page, "Breaking Bar").getByRole("link", { name: "Use template" }).click();
  await expect(page).toHaveURL(/\/editor\?design=breaking-bar$/);
  await expect(page.getByLabel("Headline", { exact: true })).toBeVisible();
});

test("the gallery shows three rows at every width", async ({ page }) => {
  await page.goto("/");
  for (const [width, cards, total] of [[1440, 9, 4], [900, 6, 5], [390, 3, 10]]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator("article")).toHaveCount(cards);
    await expect(page.getByText(`Page 1 of ${total}`)).toBeVisible();
  }
});

test("save as new, then open it from My templates", async ({ page }) => {
  await saveAsNew(page, "caption-berita", "Label A", "News A");
  await expect(page).toHaveURL(/\/editor\?template=/);
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "My templates" }).click();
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
  await page.goto("/my-templates");
  await card(page, "News A").getByRole("button", { name: "Duplicate" }).click();
  await expect(card(page, "News A (copy)")).toBeVisible();
  await card(page, "News A").getByRole("button", { name: "Delete" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(card(page, "News A")).toHaveCount(0);
  await expect(card(page, "News A (copy)")).toBeVisible();
});

test("empty state, and damaged rows are skipped with a notice", async ({ page }) => {
  await page.goto("/my-templates");
  await expect(page.getByText("No saved templates yet")).toBeVisible();
  await page.evaluate(() =>
    localStorage.setItem("utv-mograph:templates:v1", JSON.stringify({ version: 1, templates: [{ id: "bad", name: "bad", params: "{" }] })),
  );
  await page.reload();
  await expect(page.getByText("Some saved templates are damaged and were skipped")).toBeVisible();
});

test("saved templates survive a new tab in the same browser", async ({ page, context }) => {
  await saveAsNew(page, "caption-berita", "Label A", "News A");
  const other = await context.newPage();
  await other.goto("/my-templates");
  await expect(card(other, "News A")).toBeVisible();
});

test("footer links to the source and ffmpeg.wasm", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Source code (GPL-3.0)" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Built with ffmpeg.wasm" })).toHaveAttribute("href", "https://github.com/ffmpegwasm/ffmpeg.wasm");
});

test("safe margins are on by default and show Premiere's default guides: action safe 10%, title safe 20%", async ({ page }) => {
  await page.goto("/editor?design=lt-formal");
  await expect(page.getByRole("button", { name: "Safe margins" })).toHaveAttribute("aria-pressed", "true");
  const boxes = await page.evaluate(() => {
    const c = document.querySelector("canvas")!.getBoundingClientRect();
    const k = 1920 / c.width;
    return [...document.querySelector('[data-testid="safe-margins"]')!.children].slice(0, 2).map((e) => {
      const r = e.getBoundingClientRect();
      return [r.left - c.left, r.top - c.top, r.right - c.left, r.bottom - c.top].map((v) => Math.round(v * k));
    });
  });
  expect(boxes).toEqual([
    [96, 54, 1824, 1026],
    [192, 108, 1728, 972],
  ]);
  await page.getByRole("button", { name: "Safe margins" }).click();
  await expect(page.getByTestId("safe-margins")).toHaveCount(0);
});

test("the preview stays in view while the settings column scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/editor?design=lt-formal");
  await page.mouse.move(1200, 600);
  await page.mouse.wheel(0, 2000);
  const box = await page.getByLabel("Preview, drag to move").boundingBox();
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.y + box!.height).toBeLessThanOrEqual(900);
});

test("the editor's loading skeleton has the layout of the loaded page and hides its values", async ({ page, browser }) => {
  const boxes = (p: typeof page) =>
    p.evaluate(() =>
      [...document.querySelectorAll("main :is(h1, h2, label, button, input, section, canvas)")].map((e) => {
        const b = e.getBoundingClientRect();
        return `${e.tagName} ${Math.round(b.x)},${Math.round(b.y)} h${Math.round(b.height)}`;
      }),
    );
  // without JavaScript the page stays as it looks before the app starts
  const context = await browser.newContext({ javaScriptEnabled: false });
  const still = await context.newPage();
  await still.goto(new URL("/editor?design=lt-formal", test.info().project.use.baseURL).href);
  await expect(still.getByRole("status")).toHaveText("Loading template");
  await expect(still.getByRole("button", { name: "Render .mov" })).toHaveCount(0);
  await expect(still.locator("h1")).toHaveCSS("color", "rgba(0, 0, 0, 0)");
  await expect(still.locator("#settings-tab-Text")).not.toHaveCSS("color", "rgba(0, 0, 0, 0)"); // tabs never change

  await page.goto("/editor?design=lt-formal");
  await expect(page.getByRole("button", { name: "Render .mov" })).toBeVisible();
  await expect(page.locator(".skeleton")).toHaveCount(0);
  expect(await boxes(still)).toEqual(await boxes(page));
  await context.close();
});

test("without a key, no usage statistics are sent", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (r) => {
    if (new URL(r.url()).pathname.startsWith("/u/")) sent.push(r.url());
  });
  await page.goto("/");
  await page.getByRole("link", { name: "Use template" }).first().click();
  await expect(page.getByRole("button", { name: "Render .mov" })).toBeVisible();
  await page.waitForTimeout(1000);
  expect(sent).toEqual([]);
  await expect(page.getByText("anonymous usage statistics")).toHaveCount(0);
});
