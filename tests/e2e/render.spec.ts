import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { alphaColumn, appleDecode, frameHashes, openTab, probe, renderAndDownload, setFps, setSlider } from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.goto("/editor?design=caption-berita");
});

test("renders a 2 s / 25 fps caption to ProRes 4444 with alpha", async ({ page }, info) => {
  await page.getByLabel("Line 1", { exact: true }).fill("Uji");
  await setSlider(page, "Duration", 2);
  await setFps(page, 25);
  const { path, download } = await renderAndDownload(page, info.outputDir);
  expect(download.suggestedFilename()).toBe("uji.mov");
  expect(probe(path)).toMatchObject({ codec_name: "prores", profile: "4444", width: 1920, height: 1080, r_frame_rate: "25/1", nb_frames: "50" });
  expect(probe(path).pix_fmt).toMatch(/^yuva444p/);
});

test("a 30 s / 60 fps clip where every frame differs renders to the end", async ({ page }, info) => {
  // 1800 encodes: more than the ffmpeg instances survive without being replaced
  await page.goto("/editor?design=equalizer");
  await setSlider(page, "Duration", 30);
  await setFps(page, 60);
  const { path } = await renderAndDownload(page, info.outputDir);
  expect(probe(path)).toMatchObject({ nb_frames: "1800", r_frame_rate: "60/1" });
});

for (const broken of ["some", "all"] as const)
  test(`a render finishes when ${broken} encoders fail, as they do when memory runs out`, async ({ page }, info) => {
    await page.addInitScript((broken) => {
      Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 6 }); // 4 lanes
      const Real = Worker;
      let encoders = 0;
      window.Worker = class extends Real {
        private execs = 0;
        private id: number;
        constructor(url: string | URL, opts?: WorkerOptions) {
          super(url, opts);
          this.id = String(url).includes("/ffmpeg/class/") ? ++encoders : 0;
        }
        postMessage(msg: { id?: number; type?: string }, transfer?: unknown) {
          const breaks = this.id > 0 && this.id <= (broken === "some" ? 2 : 4);
          if (breaks && msg.type === "EXEC" && ++this.execs === 3 * this.id) {
            (window as unknown as { broke: number }).broke = ((window as unknown as { broke?: number }).broke ?? 0) + 1;
            // answer later, like a real worker: the caller registers its handler after posting
            setTimeout(() => this.dispatchEvent(new MessageEvent("message", { data: { id: msg.id, type: "ERROR", data: "RuntimeError: Aborted(OOM)" } })));
            return;
          }
          super.postMessage(msg, transfer as Transferable[]);
        }
      };
    }, broken);
    await page.goto("/editor?design=equalizer");
    await setSlider(page, "Duration", 2);
    await setFps(page, 25);
    const { path } = await renderAndDownload(page, info.outputDir);
    expect(await page.evaluate(() => (window as unknown as { broke: number }).broke)).toBe(broken === "some" ? 2 : 4);
    expect(probe(path)).toMatchObject({ nb_frames: "50" });
    // the same frames as an undisturbed render
    await page.evaluate(() => ((window as unknown as { Worker: unknown }).Worker = Object.getPrototypeOf(Worker)));
    const { path: clean } = await renderAndDownload(page, `${info.outputDir}/clean`);
    expect(frameHashes(path)).toEqual(frameHashes(clean));
  });

test("cancel stops a render and the next render still works", async ({ page }, info) => {
  await setSlider(page, "Duration", 10);
  await setFps(page, 25);
  await page.getByRole("button", { name: "Render .mov" }).click();
  await page.getByRole("button", { name: "Cancel" }).click({ timeout: 10_000 });
  await expect(page.getByText("Render cancelled")).toBeVisible();
  await expect(page.getByRole("button", { name: "Render .mov" })).toBeEnabled();

  await setSlider(page, "Duration", 2);
  const { path } = await renderAndDownload(page, info.outputDir);
  expect(probe(path)).toMatchObject({ nb_frames: "50", r_frame_rate: "25/1" });
});

test("the render screen covers the page, shows progress, and closes by itself after the download", async ({ page }, info) => {
  await setSlider(page, "Duration", 4);
  await setFps(page, 50);
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Render .mov" }).click();
  const screen = page.getByRole("dialog", { name: "Rendering" });
  await expect(screen).toBeVisible();
  const { width, height } = page.viewportSize()!;
  expect(await screen.boundingBox()).toEqual({ x: 0, y: 0, width, height });
  const bar = page.getByRole("progressbar", { name: "Render progress" });
  await expect.poll(async () => Number(await bar.getAttribute("aria-valuenow"))).toBeGreaterThan(10);
  const download = await pending;
  const done = page.getByRole("dialog", { name: "Render finished" });
  await expect(done).toContainText(download.suggestedFilename());
  await expect(page.getByRole("dialog")).toHaveCount(0, { timeout: 5000 });
  await expect(page.getByRole("button", { name: "Render .mov" })).toBeFocused();
  await download.saveAs(`${info.outputDir}/a.mov`);
});

test("a finished render is kept in History and opens again as a new template", async ({ page }) => {
  const cards = page.locator("article");
  const history = () => page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "History" }).click();
  await page.goto("/history");
  await expect(page.getByText("Nothing rendered yet")).toBeVisible();

  await page.goto("/editor?design=lt-formal");
  await setSlider(page, "Duration", 2);
  await setFps(page, 25);
  await openTab(page, "Text");
  await page.getByLabel("Name", { exact: true }).fill("Budi Santoso");
  // the same clip twice is one entry, a changed clip is another
  for (const title of ["Dosen", "Dosen", "Rektor"]) {
    await page.getByLabel("Title", { exact: true }).fill(title);
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Render .mov" }).click();
    await download;
    await page.keyboard.press("Escape"); // closes the finished screen
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
  page.on("dialog", (d) => d.accept()); // unsaved changes
  await history();
  await expect(cards).toHaveCount(2);
  await expect(cards.first()).toContainText("Budi Santoso");
  await expect(cards.first()).toContainText("2 s · 25 fps · rendered ");

  await cards.first().getByRole("link", { name: "Open" }).click();
  await expect(page.getByText("From history")).toBeVisible();
  await expect(page.getByLabel("Title", { exact: true })).toHaveValue("Rektor");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByLabel("Template name")).toBeVisible(); // saving makes a new template
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();

  await history();
  await cards.first().getByRole("button", { name: "Delete" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(cards).toHaveCount(1);
});

test("Bulk renders pasted rows into one zip, and a clip that fails does not cost the others", async ({ page }, info) => {
  await page.goto("/editor?design=lt-formal");
  await setSlider(page, "Duration", 2);
  await setFps(page, 25);
  await page.getByRole("tab", { name: "Bulk" }).click();
  await expect(page.getByRole("button", { name: "Render .zip" })).toBeDisabled();
  await page.getByLabel("Name, clip 1").evaluate((cell) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", "Budi\tDosen\r\nSiti\tRektor\r\nGagal\t\r\nBudi\tDekan\r\n");
    cell.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }));
  });
  await expect(page.getByLabel("Title, clip 4")).toHaveValue("Dekan");

  // every clip fetches the encoder once; the third one cannot
  let fetches = 0;
  await page.route("**/ffmpeg-core.wasm", (r) => (++fetches === 3 ? r.abort() : r.continue()));
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Render 4 clips to .zip" }).click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe("name-title-clips.zip");
  await expect(page.getByText("Not in the zip, because they failed: gagal.mov")).toBeVisible();
  const file = info.outputPath("clips.zip");
  await download.saveAs(file);
  expect(execFileSync("unzip", ["-Z1", file]).toString().trim().split("\n")).toEqual(["budi.mov", "siti.mov", "budi-2.mov"]);
  execFileSync("unzip", ["-q", file, "-d", info.outputDir]); // fails on a wrong checksum
  expect(probe(`${info.outputDir}/budi-2.mov`)).toMatchObject({ codec_name: "prores", width: 1920, nb_frames: "50" });
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("utv-mograph:history:v1")!).templates.length)).toBe(3);
});

test("Escape cancels the render and closes the screen", async ({ page }) => {
  let downloads = 0;
  page.on("download", () => downloads++);
  await setSlider(page, "Duration", 30);
  await setFps(page, 60);
  await page.getByRole("button", { name: "Render .mov" }).click();
  await expect(page.getByRole("dialog", { name: "Rendering" })).toBeVisible();
  await page.keyboard.press("Space"); // must not press Cancel
  await page.waitForTimeout(300);
  await expect(page.getByRole("dialog", { name: "Rendering" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText("Render cancelled")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(downloads).toBe(0);
  expect(await page.evaluate(() => localStorage.getItem("utv-mograph:history:v1"))).toBeNull();
});

test("each design shows its own fields", async ({ page }) => {
  await page.goto("/editor?design=lt-formal-3");
  await expect(page.getByRole("textbox", { name: "Name", exact: true })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Title", exact: true })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Institution", exact: true })).toBeVisible();
  await page.goto("/editor?design=pill-tag");
  await expect(page.getByRole("textbox", { name: "Text", exact: true })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Title", exact: true })).toHaveCount(0);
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
  await openTab(page, "Layout");
  await expect(page.locator('[id="slider-X"]')).toHaveValue("302");
  await expect(page.locator('[id="slider-Y"]')).toHaveValue("864");
});

test("background is picked with two swatch buttons, transparent first", async ({ page }) => {
  const transparent = page.getByRole("button", { name: "Transparent background" });
  const dark = page.getByRole("button", { name: "Dark background" });
  await expect(dark).toHaveText("");
  await expect(transparent).toHaveAttribute("aria-pressed", "true");
  await dark.click();
  await expect(dark).toHaveAttribute("aria-pressed", "true");
  await expect(transparent).toHaveAttribute("aria-pressed", "false");
});

test("leaving the editor mid-render cancels the render", async ({ page }) => {
  await page.goto("/");
  await page.locator("article").first().getByRole("link", { name: "Use template" }).click();
  let downloads = 0;
  page.on("download", () => downloads++);
  await setSlider(page, "Duration", 4);
  await setFps(page, 25);
  await page.getByRole("button", { name: "Render .mov" }).click();
  await expect(page.getByRole("button", { name: "Cancel" })).toBeVisible();
  await page.goBack(); // the render screen covers the links
  await expect(page).toHaveURL(/\/$/);
  await page.waitForTimeout(12_000); // longer than a 4 s / 25 fps render takes here
  expect(downloads).toBe(0);
});

test("the transparent gradient keeps more than 8-bit precision (no banding)", async ({ page }, info) => {
  await setSlider(page, "Duration", 4);
  await setFps(page, 25);
  const { path } = await renderAndDownload(page, info.outputDir);
  const col = alphaColumn(path, 50, 1500, 700, 1080); // t = 2 s, gradient fully in
  expect(col.every((a, i) => i === 0 || a >= col[i - 1])).toBe(true);
  // 380 rows: an 8-bit canvas can only give 221 alpha steps here
  expect(new Set(col).size).toBeGreaterThan(300);
});

test("Apple's decoder (QuickTime, Premiere) reads the alpha channel", async ({ page }, info) => {
  test.skip(process.platform !== "darwin", "needs macOS AVFoundation");
  await setSlider(page, "Duration", 4);
  await setFps(page, 25);
  const { path } = await renderAndDownload(page, info.outputDir);
  const r = appleDecode(path, info.outputDir, 50, 1500, 700, 1080)!; // t = 2 s, gradient fully in
  expect(r.error).toBeNull();
  expect(r).toMatchObject({ ok: true, frames: 100, corner: 0 });
  // the gradient fades from transparent at the top to partly opaque at the bottom
  expect(r.column![0]).toBe(0);
  expect(r.column!.some((a) => a > 0 && a < 255)).toBe(true);
});

test("settings are split into tabs, Text first", async ({ page }) => {
  await expect(page.getByRole("tab", { name: "Text" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByLabel("Line 1", { exact: true })).toBeVisible();
  await expect(page.locator('[id="slider-X"]')).toHaveCount(0);
  await openTab(page, "Layout");
  await expect(page.locator('[id="slider-X"]')).toBeVisible();
  await expect(page.getByLabel("Line 1", { exact: true })).toHaveCount(0);
});

test("a palette sets both colours at once and they stay editable", async ({ page }) => {
  await openTab(page, "Style");
  const palettes = page.getByRole("group", { name: "Palettes" });
  await expect(palettes.getByRole("button", { name: "UNNES", exact: true })).toHaveAttribute("aria-pressed", "true");
  await palettes.getByRole("button", { name: "News Red" }).click();
  await expect(page.getByLabel("Accent", { exact: true })).toHaveValue("#d7262e");
  await expect(page.getByLabel("Background", { exact: true })).toHaveValue("#111827");
  await expect(palettes.getByRole("button", { name: "News Red" })).toHaveAttribute("aria-pressed", "true");
  await page.getByLabel("Accent", { exact: true }).fill("#123456");
  await expect(palettes.locator('[aria-pressed="true"]')).toHaveCount(0);
  // Default goes back to the template's own colours and is disabled while they are in use
  const reset = page.getByRole("button", { name: "Default", exact: true });
  await reset.click();
  await expect(page.getByLabel("Accent", { exact: true })).toHaveValue("#f7ca17");
  await expect(page.getByLabel("Background", { exact: true })).toHaveValue("#002c55");
  await expect(reset).toBeDisabled();
  await expect(palettes.getByRole("button")).toHaveCount(18);
});
