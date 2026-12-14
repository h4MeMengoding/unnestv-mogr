# utv-mograph v2 — Design

Amends `RENCANA.md`. Where the two disagree, this document wins.

## 1. Intent

The owner's feedback on v1:

- The app should start from a gallery of ready-made templates. The user picks one, and only then lands in the editor. In v1 the user had to build every template by hand.
- Users can still save their own templates.
- All data lives in SQLite.
- The UI is fully in English. v1 mixed Indonesian and English.
- Every slider resets to its default on double-click.
- The graphic can be moved freely on X and Y.

## 2. Decisions (owner)

| Topic | Decision |
|---|---|
| Storage | SQLite on the server, shared by all visitors for now. The table has a nullable `owner_id` so login can be added later. |
| Gallery | New designs with their own layout and animation, in addition to Caption Berita and Name Tag. |
| Position | Drag on the preview, plus X and Y sliders. X/Y replace Left/Center/Right and Edge margin. |
| Language | Full English UI. |
| Reset | Double-clicking any slider resets it to the design's default. |

## 3. Goals, non-goals, anti-goals

### Goals
- **`/` is the gallery.** It has two sections:
  - "Templates": the built-in designs, each with a live animated thumbnail.
  - "My templates": the saved rows from SQLite.
- **Opening a design:** clicking a design opens `/editor?design=<id>` with that design's defaults.
- **Opening a saved template:** clicking a saved template opens `/editor?template=<id>`.
- **Saving in the editor:**
  - "Save" updates the open saved template.
  - "Save as new" asks for a name and inserts a row.
- **Managing saved templates:** "Duplicate" and "Delete" stay on the gallery cards.
- **Rendering:** stays 100 % on the user's device. The server only serves the app and the template API.

### Non-goals
- Login and per-user privacy. They come later, which is why `owner_id` exists.
- Editing built-in designs. They live in code.
- Multi-clip timelines.

### Anti-goals
- **Losing a user's work silently.** A failed API call must show an error toast and keep the editor state.
- **Trusting the client.** The server validates every body with `isCaptionParams` before writing.

## 4. Data model

### `CaptionParams`
- `preset` becomes `design: DesignId`.
- `position` and `margin` are removed.
- Adds `x` and `y`, both integer px on the 1920×1080 canvas.
  - `x` is the design's anchor point, normally the left edge of the block.
  - `y` is the bottom edge of the block.
  - Limits: x 0–1920, y 0–1080.
- Lines: 1–2, as declared by each design.

### `Design`
```
{
  id, name, description,
  fields: { label?: string; lines: string[] },  // field captions shown in the form, e.g. { label: "Role", lines: ["Name"] }
  defaults: CaptionParams,
  draw, fit
}
```

### SQLite table
- Engine: `better-sqlite3`.
- File: `DATABASE_PATH`, default `data/utv-mograph.db`, gitignored.

```
templates(
  id TEXT PRIMARY KEY,
  owner_id TEXT NULL,
  name TEXT NOT NULL,
  params TEXT NOT NULL,      -- JSON CaptionParams
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
)
```

### API
Route handlers run on the Node runtime.

- `GET /api/templates`
- `POST /api/templates` with body `{ name, params }`
- `GET /api/templates/:id`
- `PUT /api/templates/:id` with body `{ name?, params? }`
- `DELETE /api/templates/:id`

Rules:
- An invalid body returns 400.
- An unknown id returns 404.
- `name` is 1–60 characters after trimming.

### Migration
- v1 kept data only in `localStorage`. It is not migrated; nobody has real data yet.
- The localStorage draft is dropped. The editor's state lives in the URL plus the open template.
- Leaving the editor with unsaved changes shows the browser's "Leave site?" prompt.

## 5. Designs

There are 8 designs, all at 1920×1080. Each uses `accent` and `background` and has its own in and out animation, mirrored at the end like the name tag.

1. **Caption Berita** (v1): left bar, label, and 2 lines over a bottom gradient.
2. **Name Tag** (v1): white name box over a colored role box.
3. **Breaking Bar:** a full-width strip at the bottom. A solid accent block holds the label ("BREAKING"), and a dark strip holds one headline line. The strip wipes in from the left.
4. **Minimal Line:** the name in white, a thin accent underline that grows from the left, and the role in smaller text that fades up.
5. **Pill Tag:** a rounded pill in `background` with an accent dot and one line of text. It scales in from 0.9 with a fade.
6. **Location Tag:** a small accent box with the label ("LOCATION") next to a dark box with the place name. The two boxes slide in staggered.
7. **Quote:** a large accent quote mark, 1–2 lines of quote text, and the speaker as the label. Lines fade up one by one.
8. **Corner Badge:** a compact box for the top corner with the label and one line. It is anchored by its top-left corner, so its default y is near the top.

Every design keeps the v1 rules:
- Empty fields leave no gap.
- Text shrinks to at most 70 %, then shows the overflow notice.
- Fonts must load before the render starts.

## 6. Editor changes

- **Preview background toggle:** an icon button (`Grid2x2` for checker, `Moon` for dark) with an aria-label, in place of the text button.
- **Drag to move:** dragging on the preview moves x/y. Pointer coordinates map to 1920×1080, and the values are clamped. The cursor is `move`.
- **X and Y sliders:** in px, below the font select.
- **Double-click reset:** double-clicking any slider resets it to `design.defaults[key]`. Implemented as an `onReset` prop on the shared `Slider`.
- **Render button:** renders exactly as in v1. The file name becomes `{design}-{slug}-{fps}fps.mov`.

## 7. Hosting note

SQLite needs a long-running Node server with a persistent disk, such as a VPS, Docker with a volume, Railway, or Fly. It does not work on Vercel serverless.

The COOP/COEP headers stay.

## 8. Left to the builder

- Exact proportions, colors and easing of the 6 new designs. Keep them clean and broadcast-like, and in the same family as the v1 references.
- The thumbnail approach: the live `draw()` on a small canvas at 480×270, paused at mid-hold, animating on hover.

## 9. Calls made while building

- **Internal field name stays `preset`.** `PRESETS` and `Preset` keep their names; the UI says "template". This keeps the diff small. If this is wrong, it costs a rename.
- **Anchors.** Every design is anchored at its bottom-left, except Corner Badge, which is anchored at its top-left. Caption Berita's default is (110, 998) and Name Tag's is (200, 906), so both match v1 at their defaults.
- **Text width limit.** Text may run up to a title-safe right edge at x = 1824 (1920 − 96) before it shrinks. This replaces v1's symmetric margin.
- **Right and center positions are removed.** X/Y replace them. A right-aligned layout now means dragging the graphic. Mirrored variants could come back later as designs of their own.
- **Name dialog.** "Save as new" uses its own small name dialog (`NameDialog`), because the kit's `ConfirmDialog` has no input.
- **Storage moved to the browser (replaces the SQLite storage above).** Saved templates live in localStorage (`lib/mograph/templates.ts`), so the app needs no login and no server storage, and the templates API and `better-sqlite3` are gone.
  - Templates are per browser: another browser or a cleared site data starts empty.
  - The key is versioned (`utv-mograph:templates:v1`). A later format reads and migrates the old key instead of misreading it.
  - The UI talks only to the `TemplateStore` interface. Login with a database adds a remote store with the same five methods. On first sign-in, the app copies the local templates into the account, then clears them locally.
  - Each entry has `ownerId: null`, reserved for accounts.
- **My templates and History have their own pages (replaces the two-section gallery above).** `/` lists only the built-in designs, `/my-templates` the saved ones.
  - `/history` keeps every finished render automatically, named after its main text. Cancelled and failed renders are not kept, and only the settings are stored, not the video.
  - Opening a history entry starts a new, unsaved template, so the entry itself never changes.
  - There is no limit on the number of entries. One entry is about half a kilobyte, and browsers allow about 5 MB.
- **Bulk render.** The editor's Settings have a Bulk tab: a small table with one row of texts per clip, at most 100. Rows can be pasted from Excel or Google Sheets. All clips share the open template's style, layout and timing, and download as one `.zip`.
  - The row being edited shows in the preview, and rows with text that does not fit are named.
  - A clip that fails is left out and reported; the others are still delivered. Cancel stops everything and downloads nothing.
- **Usage statistics.** PostHog, chosen over Umami (clicks must be tagged one by one) and Google Analytics 4 (harder to set up, usually needs a cookie banner).
  - Recorded: page views, clicks on buttons and links, the design opened, renders (started, finished, cancelled, failed, with time taken), saved templates, bulk pastes, palette and font picks.
  - Anonymous: a random visitor id in localStorage, no cookies, no names, no typed text, no session recording. The footer says so when it is on.
- **Damaged entries.** Entries with invalid params are skipped, never thrown, and the gallery shows the skipped count. Writes keep them, so nothing is lost silently. If the whole stored value cannot be parsed, it is copied to a `…:corrupt:<time>` key before the next write replaces it.
- **Render precision (fix for gradient banding in QuickTime).**
  - Workers draw on a `float16` canvas and send raw `yuva444p10le` (`lib/mograph/render/pixels.ts`). An 8-bit canvas gives only 221 alpha steps on the caption gradient; this pipeline gives 380, one per row.
  - Partial transparency is drawn with `globalAlpha`, because alpha inside `rgba()` strings is rounded to 8 bits.
  - If the browser has no `float16` canvas, it falls back to an 8-bit canvas.
- **Motion blur.** During the first and last 1.4 s of a clip, each frame averages 8 sub-frames over a trailing 180° shutter (`motion-blur.ts`). Held frames are drawn once.
- **Easing.** Entrances use `smoothOut = cubic-bezier(0.16, 1, 0.3, 1)` over 0.7 s, mirrored for exits.
- **Speed.**
  - Lanes run in parallel: one per CPU thread minus two, at most 16, and at most 4 when the browser reports 4 GB of memory or less. Each has a draw worker and a single-thread ffmpeg that encodes one frame per run. ProRes frames are independent, so `mov.ts` can join them afterwards.
  - Frames with identical pixels are encoded once. Caption Berita has 79 different frames out of 400 at 8 s @ 50 fps.
  - Frames go to ffmpeg as raw 10-bit YUVA. The earlier 16-bit PNG step took longer than the drawing itself, and so did ffmpeg's own colour conversion.
  - The GPU only draws. ProRes has no browser GPU encoder (WebCodecs does not support it), and the colour conversion is too small a share to move there.
  - Render times on an M4, before and after: Caption Berita 8 s @ 50 fps 21.9 s and 4–5 s; Equalizer (every frame differs) 8 s @ 50 fps 23.2 s and 9–13 s; Caption Berita 30 s @ 60 fps 141.8 s and 7.5–14 s.
  - More lanes than CPU threads do not help: on an M4 (10 threads), 8 to 16 lanes take the same time.
  - Memory: the tab peaks at about 2 GB with 8 lanes and 3 GB with 16. A lane that fails for lack of memory hands its frame back and stops, and the remaining lanes finish the clip.
- **Render screen.** Rendering covers the whole page (not the browser's fullscreen mode, whose "press Esc" notice would flash on a 3–10 s render).
  - The clip plays large on flat grey at the render's own progress. Below it is one thick full-width bar, like a broadcast strip, that fills with gold and carries the percentage, file name and time left.
  - When the file is ready it downloads at once, the gold rises from the bar over the whole page, the MOGR wordmark draws on it with the file name and size, and the screen closes after 2.7 s. A click or Escape closes it sooner.
  - Kept plain on purpose: no pulsing dot, corner brackets, film strip or rows of small technical facts. The owner found that version "too AI". Lettering is Montserrat, like the templates.
  - Cancel and Escape stop the render. Errors close the screen and show a toast, as before.
  - Not chosen: a giant wordmark filling up (the same for every clip), and a wall of monitors (too much drawing while the CPU is busy).
- **Alpha in QuickTime and Premiere (`prores-fix.ts`).**
  - ffmpeg.wasm bundles FFmpeg 5.1. Its `prores_ks` writes ProRes 4444 that FFmpeg decodes fine, but Apple's decoder (AVFoundation, used by QuickTime and by Premiere on macOS) shows as fully opaque or refuses to decode.
  - Three upstream bugs cause it, all fixed in FFmpeg 7: bitstream version 0 on alpha frames, a stray `0x40` bit in the alpha byte, and a dropped final alpha run when a slice's last alpha sample differs from the one before it.
  - Workaround: workers make the last alpha sample of every 128×16 slice equal its left neighbour, and every encoded frame gets its header patched (version 1, clean alpha byte, bt709 colour codes).
  - Verified with Apple's decoder (`scripts/apple-decode.swift`, used by the e2e test on macOS). Remove the workaround once ffmpeg.wasm ships FFmpeg 7 or later.
