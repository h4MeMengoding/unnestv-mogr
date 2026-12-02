# utv-mograph Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A public Next.js web app where anyone fills a form (news caption or name tag), previews the animation live, and renders a 1920×1080 ProRes 4444 `.mov` with alpha entirely on their own device.

**Architecture:** One pure `draw(ctx, t, params)` function per preset, shared by the live preview (`requestAnimationFrame` on a visible canvas) and the renderer (an `OffscreenCanvas` in a Web Worker that emits PNG frames). The main thread feeds those PNGs into `ffmpeg.wasm` (multi-thread core when `crossOriginIsolated`), which encodes with `prores_ks`. No backend: templates live in `localStorage`. The dashboard UI is the UI-ref kit, copied unchanged.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, lucide-react, `@ffmpeg/ffmpeg` 0.12 + `@ffmpeg/util` + `@ffmpeg/core-mt` + `@ffmpeg/core`, `@fontsource/*`, Vitest (+ `@napi-rs/canvas`, `jsdom`), Playwright.

**Spec:** `RENCANA.md` (Indonesian). Reference material lives in `referensi/`. Read both before starting.

## Global Constraints

- Canvas is always 1920×1080. fps ∈ {25, 30, 50, 60}. Duration is 2–30 s, default 8 s.
- Every `/(.*)` response sends `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`.
- All ffmpeg core files and fonts are served same-origin from `public/`. No CDN at runtime.
- Encode args, exactly: `-framerate {fps} -i f%05d.png -vf scale=out_color_matrix=bt709:out_range=tv -c:v prores_ks -profile:v 4444 -pix_fmt yuva444p10le -alpha_bits 16 -vendor apl0 -color_primaries bt709 -color_trc bt709 -colorspace bt709 out.mov`.
- Frame count = `Math.round(duration * fps)`. Frame n is drawn at `t = n / fps`.
- The UI follows `UI-ref/DESIGN.md` and `UI-ref/AGENTS.md`. Copy `components/`, `lib/`, `layout.tsx`, `globals.css` and `postcss.config.mjs` unchanged, except `APP_NAME = "utv-mograph"`, metadata, and `lang="id"`. No new UI colors, radii or fonts.
- UI copy is in Bahasa Indonesia and short. Missing values show `-`.
- Caption fonts are Montserrat, Fira Sans, Inter, Poppins, Roboto, Open Sans and Plus Jakarta Sans, latin subset, weights 400/600/700.
- Default colors: accent `#FAB400`. Background `#000A1E` for caption-berita and `#0E2D69` for name-tag.
- `localStorage` keys: `utv-mograph:templates:v1` and `utv-mograph:draft:v1`.
- The code is GPL. Add `LICENSE` (GPL-3.0) and a footer link to the source repo and to ffmpeg.wasm.
- User files and params never leave the browser. Add no analytics and no network calls besides same-origin assets.

## Review Focus

1. **Empty fields** (empty label, empty second line, all lines empty): draw what exists, never throw, and do not leave a gap for the missing line. Tests are in Tasks 4 and 6.
2. **Text too long for the safe width:** shrink to at most 70%, then report `overflow: true` so the form warns. Never clip silently. Tests are in Tasks 4 and 6.
3. **A font that has not loaded or fails to load** when render starts: render must wait for the font. A fetch failure must reject with a clear error, never fall back to a system font. Tests are in Tasks 3 and 5.
4. **Corrupt, old or foreign `localStorage` data:** the app loads with an empty list and shows a Notice. It must not crash. Test is in Task 7.
5. **Cancel mid-render, then render again:** the worker is terminated, the ffmpeg FS is cleaned, and the second render succeeds with a correct frame count. Test is in Task 8 (e2e).

---

## File Structure

```
utv-mograph/
  RENCANA.md  referensi/  LICENSE
  package.json  next.config.ts  postcss.config.mjs  vitest.config.ts  playwright.config.ts
  scripts/copy-assets.mjs            # postinstall: ffmpeg core + font woff2 → public/
  app/layout.tsx  app/globals.css    # from UI-ref
  app/page.tsx                       # Editor
  app/template/page.tsx              # Template saya
  components/*.tsx                   # UI-ref kit, unchanged
  components/mograph/preview-canvas.tsx  settings-form.tsx  render-panel.tsx  nav.ts
  lib/ui.ts                          # UI-ref, APP_NAME changed
  lib/mograph/types.ts  easing.ts  fonts.ts  storage.ts  capability.ts
  lib/mograph/presets/index.ts  caption-berita.ts  name-tag.ts  text.ts
  lib/mograph/render/ffmpeg-args.ts  frames.worker.ts  render-clip.ts
  tests/unit/*.test.ts  tests/e2e/render.spec.ts
```

---

### Task 1: Scaffold, UI kit, COOP/COEP, same-origin assets

**Files:**
- Create: `package.json`, `next.config.ts`, `scripts/copy-assets.mjs`, `vitest.config.ts`, `LICENSE`, `.gitignore` (include `public/ffmpeg`, `public/fonts`)
- Copy: the UI-ref kit as listed in Global Constraints, with `app/page.tsx` as a placeholder `AppShell` page.

**Interfaces:**
- Produces:
  - `/ffmpeg/core-mt/ffmpeg-core.{js,wasm,worker.js}` and `/ffmpeg/core/ffmpeg-core.{js,wasm}` served from `public/`.
  - `/fonts/{pkg}-latin-{400|600|700}-normal.woff2` for each of the 7 fonts. File names are copied verbatim from `@fontsource/{pkg}/files/`.

- [ ] **Step 1:** `git init`. Install the stack, plus dev deps `vitest @napi-rs/canvas jsdom @playwright/test`. Set `"postinstall": "node scripts/copy-assets.mjs"`.
- [ ] **Step 2:** `next.config.ts` `headers()` returns the two COOP/COEP headers for `source: "/(.*)"`.
- [ ] **Step 3:** Run `npm run build && npm start`, then `curl -sI localhost:3000 | grep -i cross-origin`. Expected: both headers present. Also `curl -sI localhost:3000/ffmpeg/core-mt/ffmpeg-core.wasm` returns 200.
- [ ] **Step 4:** Open `/` in Chrome. Expected: the UI-ref shell renders, and `crossOriginIsolated === true` in the console.
- [ ] **Step 5:** Commit `chore: scaffold next app with ui-ref kit and isolation headers`.

### Task 2: Feasibility spike (throwaway, decision gate)

**Files:** Create `app/spike/page.tsx`. It is deleted in Task 9.

- [ ] **Step 1:** Build a button that draws 500 frames (10 s × 50 fps) of a semi-transparent white rectangle sliding across a transparent 1920×1080 `OffscreenCanvas`. Use `convertToBlob({type:"image/png"})`, write each frame to the ffmpeg FS, and encode with the Global Constraints args through `@ffmpeg/core-mt`. Log three numbers: draw ms, encode ms, and `performance.memory.usedJSHeapSize` peak.
- [ ] **Step 2:** Verify `prores_ks` exists: `exec(["-hide_banner","-encoders"])` output contains `prores_ks`. If it is missing, stop and report back. The spec's approach needs it.
- [ ] **Step 3:** Run in Chrome on the owner's Mac and one ordinary Windows laptop, and record the timings in `docs/spike-results.md`. Download the `.mov`, run `ffprobe`, and expect `codec_name=prores profile=4444 pix_fmt=yuva444p12le` (or `yuva444p10le`), 500 frames. Import it into Premiere and confirm transparency.
- [ ] **Step 4: Gate.** If total time is more than about 50 s (5× clip length) on either machine, or memory blows up, **stop and bring results to the owner** before Task 3.
- [ ] **Step 5:** Commit `chore: ffmpeg.wasm prores feasibility spike`.

### Task 3: Types, easing, fonts

**Files:** Create `lib/mograph/types.ts`, `easing.ts`, `fonts.ts`. Test: `tests/unit/easing.test.ts`, `tests/unit/fonts.test.ts`.

**Interfaces:**
- Produces, in `types.ts`, exactly the spec §6.2 types, plus:
  - `type FontId = "montserrat"|"fira-sans"|"inter"|"poppins"|"roboto"|"open-sans"|"plus-jakarta-sans"`
  - `type Weight = 400|600|700`
- Produces, in `easing.ts`:
  - `clamp01(v:number):number`
  - `easeOutQuart(p):number` = `1-(1-p)**4`
  - `easeInOutCubic(p):number` = `p<.5 ? 4p³ : 1-(-2p+2)³/2`
- Produces, in `fonts.ts`:
  - `FONTS: Record<FontId,{label:string; family:string; url(w:Weight):string}>`. `family` is a unique name like `"UTV Montserrat"`, so it never collides with system fonts.
  - `loadFont(set: FontFaceSet, id: FontId): Promise<void>`. It adds 3 `FontFace`s (400/600/700) and awaits `load()`. On failure it rejects with `Error("Font {label} gagal dimuat")`.

- [ ] **Step 1:** Tests:
  - `easeOutQuart(0)===0`, `easeOutQuart(1)===1`, `easeOutQuart(.5)===0.9375`.
  - `easeInOutCubic(.5)===.5`, `easeInOutCubic(.25)===.0625`.
  - `clamp01(-1)===0`, `clamp01(2)===1`.
  - `loadFont` with a stub `FontFace` whose `load` rejects → the promise rejects with a message containing the label (Review Focus 3).
- [ ] **Step 2:** Run `npx vitest run tests/unit` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: mograph types, easing, font loader`.

### Task 4: Caption Berita preset

**Files:** Create `lib/mograph/presets/text.ts`, `caption-berita.ts`, `index.ts`. Test: `tests/unit/caption-berita.test.ts`, which uses `@napi-rs/canvas` with `GlobalFonts.registerFromPath` on the Montserrat woff2 files in `public/fonts`.

**Interfaces:**
- Produces, in `index.ts`:
  - `type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D`
  - `interface Preset { id: PresetId; name: string; defaults: CaptionParams; draw(ctx: Ctx2D, t: number, p: CaptionParams): void; fit(ctx: Ctx2D, p: CaptionParams): { factor: number; overflow: boolean } }`
  - `PRESETS: Record<PresetId, Preset>`
- Produces, in `text.ts`:
  - `fitFactor(widths: number[], maxWidth: number): { factor: number; overflow: boolean }`. It returns `factor = min(1, maxWidth / max(widths))` clamped to ≥ 0.7, and `overflow = max(widths) * factor > maxWidth`.

**Values** (port of `referensi/render_caption.py`, at `scale = 1`, `margin = 110`, `position = "left"`):

- Bar: x = margin, width 10, bottom y = 1080 − (margin − 28), full height 141. With margin 110, the bottom is 998.
- Text x = margin + 35.
- Label: Bold 26 px, color accent, top y = 857.
- Lines: SemiBold 44 px, white, tops at 894 and 949.
- All offsets scale around the anchor (bar x, bar bottom).
- Gradient: vertical, from y = 700 (alpha 0) to y = 1079 (alpha 220/255), color `background`, full width, independent of position and scale.
- Animation, with `d = duration`:
  - Gradient alpha = `easeInOutCubic(clamp01(t/0.7)) * easeInOutCubic(clamp01((d−t)/0.5))`.
  - Bar height = `141 * easeOutQuart(clamp01(t/0.55)) * easeInOutCubic(clamp01((d−t)/0.5))`, growing upward from the bottom.
  - Text part i (0 = label, then lines, n parts):
    - `pIn = easeOutQuart(clamp01((t − 0.12 − 0.09i)/0.6))`
    - `pOut = easeInOutCubic(clamp01((d − t − 0.03(n−1−i))/0.4))`
    - alpha = `pIn*pOut`
    - dx = `−60(1−pIn) − 30(1−pOut)`
    - Text is clipped so nothing draws left of `barX + 10` (it slides out from behind the bar).
- `position: "right"` mirrors x around 960 (bar at `1920 − margin − 10`, text right-aligned at `1920 − margin − 35`, dx sign flipped).
- `position: "center"` hides the bar, centers the text at x = 960, and applies no clip.
- Empty label or line: the part is skipped. Remaining lines move up so there is no gap; the label stays at its own y.
- Text is drawn with `textBaseline = "top"` and sub-pixel x (no rounding).
- Fit: `maxWidth = 1920 − 2*margin − 35*scale`. Font sizes are multiplied by `scale * factor`.

- [ ] **Step 1:** Tests (`draw` on a cleared 1920×1080 canvas):
  - `draw` twice at t = 3 gives byte-identical `getImageData`.
  - At t = 0 every pixel alpha is 0. At t = d every pixel alpha is 0.
  - **Python parity:** params = label `"UNNES UPDATE"`, lines `["UNNES Perkuat Peran Pendidikan","di Era Teknologi"]`, d = 10.5, defaults otherwise, t = 2.6. Downscale both this frame and `referensi/caption-berita-t20.png` to 240×135, compare the alpha channel, and expect mean absolute difference ≤ 6 (0–255).
  - Empty label and lines `["Satu",""]` → no throw. No opaque pixels at the second-line y band (949–993) at t = 3.
  - `fit` with a single 200-character line → `factor === 0.7 && overflow === true`. With `"Pendek"` → `factor === 1 && overflow === false` (Review Focus 1 and 2).
  - Position `"right"` at t = 3: opaque bar pixels exist in x ∈ [1800, 1810] and none in x ∈ [110, 120].
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. Defaults: label `"UNNES UPDATE"`, lines `["Judul caption baris satu","baris dua"]`, duration 8, fps 50, font montserrat, position left, scale 1, margin 110, plus the colors from Global Constraints.
- [ ] **Step 4:** Run → PASS. If parity fails, fix the text y offsets (Pillow anchors at the ascender top); never loosen the threshold.
- [ ] **Step 5:** Commit `feat: caption-berita preset ported from render_caption.py`.

### Task 5: Render pipeline

**Files:** Create `lib/mograph/render/ffmpeg-args.ts`, `frames.worker.ts`, `render-clip.ts`, `lib/mograph/capability.ts`. Test: `tests/unit/ffmpeg-args.test.ts`.

**Interfaces:**
- Consumes: `PRESETS`, `loadFont`, `CaptionParams`.
- Produces, in `ffmpeg-args.ts`:
  - `buildArgs(fps: number): string[]`, exactly the Global Constraints args.
  - `frameCount(duration, fps): number`
  - `clipFileName(p: CaptionParams): string`. Format: `{preset}-{slug(label || lines[0])}-{fps}fps.mov`. The slug is lowercase ASCII `[a-z0-9-]`, at most 40 chars, and falls back to `"klip"`.
- Produces, in `capability.ts`:
  - `detectCapabilities(): { isolated: boolean; offscreen: boolean; worker: boolean; ok: boolean }`
- Produces, in `render-clip.ts`:
  - `renderClip(p: CaptionParams, opts: { onProgress(phase: "persiapan"|"gambar"|"encode", ratio: number): void; signal: AbortSignal }): Promise<Blob>`

Worker protocol for `frames.worker.ts`:

| Direction | Message |
|---|---|
| in | `{ params, total }` |
| out | `{ type:"frame", n, png: ArrayBuffer }` (transferred) |
| out | `{ type:"done" }` |
| out | `{ type:"error", message }` |

The worker awaits `loadFont(self.fonts, params.font)` before frame 0.

`renderClip` does the following:

1. Loads the core-mt core when `crossOriginIsolated`, otherwise the single-thread core.
2. Writes each PNG as `f%05d.png`.
3. Runs `buildArgs` and reads `out.mov` into a `Blob` of type `video/quicktime`.
4. Always deletes all files and calls `ffmpeg.terminate()` and `worker.terminate()` in `finally`.
5. On `signal` abort, rejects with `DOMException("AbortError")`.

Progress: phase `gambar` = n/total. Phase `encode` uses the ffmpeg `progress` event.

- [ ] **Step 1:** Tests:
  - `buildArgs(50)` deep-equals the constraint list with `"50"`.
  - `frameCount(8,50)===400`, `frameCount(2.5,25)===63`, `frameCount(7.99,60)===479`.
  - `clipFileName({..., label:"Waktu & Tempat / 2026", fps:30})==="caption-berita-waktu-tempat-2026-30fps.mov"`.
  - Emoji-only label → `"caption-berita-klip-30fps.mov"`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Temporary manual check: call `renderClip(PRESETS["caption-berita"].defaults)` from the spike page. `ffprobe` shows prores 4444 with alpha, 1920×1080, 400 frames at 50 fps. Then commit `feat: in-browser prores 4444 render pipeline`.

### Task 6: Name Tag preset

**Files:** Create `lib/mograph/presets/name-tag.ts` and register it in `index.ts`. Test: `tests/unit/name-tag.test.ts`.

**Values:**
- **Measure, don't guess.** Measure box heights, paddings, font sizes and positions from `referensi/name-tag-danang.png` and `name-tag-martono.png` (native 1920×1080), and record them as named constants with a comment citing the reference.
- **Top box:** white, tight to the text. It holds `lines[0]` in Bold, colored `background`.
- **Bottom box:** directly below, left-aligned with the top box. Filled `background`, with `label` in Bold white at a smaller size.
- **Accent:** a 5 px bar in `accent` on the left edge of the top box.
- **Anchor:** `margin` sets the left x and the distance of the bottom box from the bottom edge. The default margin reproduces the reference position.
- **Animation in:**
  - Top box width wipes from 0 via `easeOutQuart` over 0.5 s.
  - Bottom box does the same, starting at 0.1 s.
  - Text alpha and dx (−30 → 0) via `easeOutQuart` over 0.5 s, starting at 0.2 s (top) and 0.3 s (bottom).
- **Animation out:** mirror over the last 0.5 s, text first, boxes last.
- **Clipping:** text is clipped to its box.
- **Position:** `"right"` and `"center"` align the box stack like the caption preset.
- **Fit:** `fit` uses `fitFactor` on the name and label widths against `1920 − 2*margin`.
- **Defaults:** label `"Konten Kreator"`, lines `["Danang Giri Sadewa"]`, font montserrat, duration 6, fps 50, background `#0E2D69`.

- [ ] **Step 1:** Tests:
  - Determinism, as in Task 4.
  - Alpha is 0 everywhere at t = 0 and t = d.
  - At t = 3 the top box contains pure white pixels, and the bottom box pixels match `background` ±2.
  - Empty label → no bottom box drawn (no `background`-colored pixels below the top box).
  - A 120-character name → `overflow === true`.
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5:** Composite a t = 3 frame over `referensi/name-tag-danang.png` and save it to `docs/name-tag-compare.png`. The owner eyeballs this during review. Commit `feat: name-tag preset`.

### Task 7: Storage

**Files:** Create `lib/mograph/storage.ts`. Test: `tests/unit/storage.test.ts` (vitest `environment: "jsdom"`).

**Interfaces:**
- `loadTemplates(): { templates: SavedTemplate[]; corrupt: boolean }`
- `saveTemplates(list: SavedTemplate[]): void`
- `loadDraft(): CaptionParams | null`
- `saveDraft(p: CaptionParams): void`
- `isCaptionParams(x: unknown): x is CaptionParams`. Validates every field: enum values, fps set, numeric ranges, hex colors `/^#[0-9a-f]{6}$/i`, `lines` is a string array of length 1–2.

- [ ] **Step 1:** Tests:
  - A saved list round-trips.
  - Key contains `"{"` (bad JSON) → `{templates:[], corrupt:true}`, no throw.
  - Valid JSON but one item has `fps: 24` → that item is dropped and `corrupt === true`.
  - Missing key → `{templates:[], corrupt:false}`.
  - A corrupt draft → `null` (Review Focus 4).
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5:** Commit `feat: localStorage templates and draft`.

### Task 8: Editor page

**Files:** Create `components/mograph/nav.ts`, `preview-canvas.tsx`, `settings-form.tsx`, `render-panel.tsx`. Modify `app/page.tsx`. Test: `tests/e2e/render.spec.ts` (Playwright Chromium, `webServer: npm run build && npm start`).

**Interfaces:**
- `nav`: Editor `/` (icon `Clapperboard`) and Template saya `/template` (icon `Bookmark`).
- `<PreviewCanvas params bg="checker"|"dark" />` owns play/pause, scrub and time readout (`00:02.40 / 08.00`, mono). Inside the rAF loop it calls `PRESETS[p.preset].draw`. It awaits `loadFont(document.fonts, p.font)` before drawing.
- `<SettingsForm value onChange />` lays out controls per spec §6.1. Two-line inputs apply only to caption-berita; name-tag shows "Nama" and "Jabatan".
  - Under the text fields it shows a `Notice` "Teks terlalu panjang, ukuran sudah diperkecil maksimal" when `fit().overflow`.
  - Switching preset loads that preset's defaults but keeps the current text.
- `<RenderPanel params />` calls `renderClip` and shows phase, a percentage and an estimate of remaining time. It has a Batal button wired to `AbortController`.
  - When done, it triggers a download via an object URL named `clipFileName`, then revokes the URL. It also shows a success toast.
  - On `AbortError` it shows an info toast "Render dibatalkan". Other errors show an error toast with the message.
  - The Render button is disabled while rendering.
- Page:
  - Shows a `Banner` warning when `!detectCapabilities().ok`, or when the browser is not Chromium-based: "Render paling lancar di Chrome/Edge desktop".
  - Autosaves the draft (debounce 500 ms) and restores it on load.
  - "Simpan template" asks for a name (`inputClass` in `ConfirmDialog`) and appends to the template list.

- [ ] **Step 1:** E2E tests:
  - **Full render:** set label `"Uji"`, duration slider 2, fps 25, then Render. Wait for the download (timeout 180 s). Run `ffprobe` on the file: `codec_name=prores`, `profile=4444`, 1920×1080, `nb_frames=50`.
  - **Cancel then render again** (Review Focus 5): start a render at duration 10, click Batal within 2 s, and expect the "Render dibatalkan" toast. Then render at duration 2 and expect the download with `nb_frames=50` at 25 fps.
  - **Reload:** after reload, the label input still reads `"Uji"` (draft restored).
- [ ] **Step 2:** Run `npx playwright test` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run → PASS. Also check visually at 375 px and 1280 px: no horizontal overflow, and the form stacks under the preview below 1024 px.
- [ ] **Step 5:** Commit `feat: editor page with live preview and render`.

### Task 9: Template page, footer, cleanup

**Files:** Create `app/template/page.tsx`. Modify `app/layout.tsx` (footer). Delete `app/spike/`. Extend `tests/e2e/render.spec.ts`.

- [ ] **Step 1:** E2E tests:
  - Save a template `"Berita A"`, go to `/template`, and see an `ItemCard` titled "Berita A".
  - **Buka** → Editor shows its label.
  - **Duplikat** → a second card titled "Berita A (salinan)".
  - **Hapus** → `ConfirmDialog` → confirm → card gone.
  - With `localStorage["utv-mograph:templates:v1"]="{"` the page shows the Notice "Data template rusak dan diabaikan" and `EmptyState`.
- [ ] **Step 2–4:** FAIL → implement (`ItemCard` + `Badge` per preset, `EmptyState` "Belum ada template") → PASS.
- [ ] **Step 5:** Footer: "Kode sumber (GPL-3.0)" linking to the repo, and "Dibuat dengan ffmpeg.wasm" linking to `https://github.com/ffmpegwasm/ffmpeg.wasm`.
- [ ] **Step 6:** Delete `app/spike/`, then run `npx vitest run && npx playwright test && npm run build` → all green.
- [ ] **Step 7:** Commit `feat: saved templates page, license footer; remove spike`.
