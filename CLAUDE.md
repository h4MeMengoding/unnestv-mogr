# utv-mograph

Browser app for broadcast lower thirds. Pick a template, edit it, preview it live, and render a 1920×1080 ProRes 4444 `.mov` with alpha. Rendering runs fully on the user's device (ffmpeg.wasm). The server only serves the app and the templates API. GPL-3.0.

Design docs:
- `RENCANA.md`: v1 plan, in Indonesian.
- `docs/superpowers/specs/2026-12-02-utv-mograph-v2-design.md`: v2. It wins where the two disagree, and its "Calls made while building" section explains the decisions.

## Commands

- `npm run dev`: dev server, uses webpack (`--webpack` is required). `.claude/launch.json` runs it on port 3001. Another session may already be running `next dev` on port 3000. Do not kill it.
- `npm test`: unit tests (vitest).
- `npm run e2e`: Playwright. It runs against `next start -p 3200`. `reuseExistingServer` is on, so rebuild (`npm run build`) and restart that server after code changes, or the tests hit stale code.
- `npx tsc --noEmit`: type check. There is no `lint` script.

## Layout

- `lib/mograph/presets/`: 30 designs. Each has `draw(ctx, t, params)` and `fit`. The code says "preset"; the UI says "template". `kit.ts` holds the helpers the newer designs share (text rows, shapes, loop timing via `cycle`/`loopEnv`, default params via `base`).
- `lib/mograph/render/`:
  - `render-clip.ts`: orchestrates the render. One lane per CPU thread minus two, at most 16 (`laneCount` in `capability.ts`), each with one draw worker and one single-thread ffmpeg. One frame per ffmpeg run. A lane that fails hands its frame back and the others finish the clip.
  - `frames.worker.ts`: draws a frame, hashes it and converts it for ffmpeg.
  - `pixels.ts`: canvas pixels to raw `yuva444p10le`, and the pixel hash.
  - `mov.ts`: joins the one-frame `.mov` files into the final clip.
  - `motion-blur.ts`: sub-frame motion blur.
  - `ffmpeg-args.ts`: the ffmpeg command line.
  - `prores-fix.ts`: Apple alpha workaround.
- `lib/mograph/palettes.ts`: ready-made accent + background pairs for the editor. UNNES colours come from unnes.ac.id's CSS: navy `#002C55`, gold `#F7CA17`, blue `#005CB1`. Design defaults use them, except Name & Title (`lt-formal*`), which keeps the UNNES TV colours it was matched to.
- `lib/mograph/templates.ts`: saved templates, kept in the browser's localStorage under the key `utv-mograph:templates:v1`. There is no login and no server storage. The UI only uses the `TemplateStore` interface. A later database with login adds a remote store and swaps it in, with no UI change. Every entry is checked with `isCaptionParams` when read and written. `ownerId` is null and reserved for accounts.
  - History uses the same store under `utv-mograph:history:v1`. `recordRender` adds an entry after every finished render; rendering identical params again replaces the older entry. Opening an entry (`/editor?history=<id>`) starts a new, unsaved template.
- Bulk (tab in the editor's Settings): one row of texts per clip, rendered one after another into one `.zip`.
  - `lib/mograph/bulk.ts`: rows, pasted spreadsheet cells, names inside the zip. `components/mograph/bulk-form.tsx`: the table.
  - `components/mograph/use-render.tsx`: runs single and bulk renders, shows the render screen, downloads the result.
  - `lib/mograph/render/zip.ts`: stored (uncompressed) zip, with zip64 above 4 GB.
  - Finished clips wait in Blobs until the zip is built. A private window keeps Blobs in RAM and ran out at about 1.5 GB.
- `lib/analytics.ts`: anonymous usage statistics with PostHog (EU), sent through `/u` on our own domain (rewrites in `next.config.ts`). Started by `instrumentation-client.ts`.
  - Off unless `NEXT_PUBLIC_POSTHOG_KEY` is set at build time. Set it only for Production in Vercel, so local work and tests send nothing.
  - Never send text the user typed, or names made from it. That includes saved template names and clip file names (also inside error messages). Automatic click capture covers buttons and links only, so do not put user text in those.
  - Add a new event to the `Events` type first, then call `track`.
- `components/mograph/template-library.tsx`: the card list behind both `/my-templates` and `/history`.
- `components/`: kit components copied from UI-ref (AppShell, Panel, Slider…). `components/mograph/`: app components.
- Loading skeletons: there is no separate skeleton markup. The real UI renders with placeholder values inside a `.skeleton` wrapper (`app/globals.css`), which covers the values with grey blocks, so it always has the real layout. Make the wrapper `inert` and `aria-hidden` while loading.
- `components/mograph/render-screen.tsx`: full-page screen while a clip renders. Progress reaches it through a ref and is drawn in one `requestAnimationFrame` loop, not through React state, and the editor preview is paused meanwhile. Keep it light: the render uses almost every CPU thread.

## Render pipeline: don't break these

- **ffmpeg.wasm is FFmpeg 5.1.**
  - One instance dies after about 147 `exec()` calls. `render-clip.ts` replaces it every 100 (`MAX_EXECS`).
  - The wasm core is fetched once and shared as a blob URL. Parallel requests for it fail in Chrome's disk cache.
  - The single-thread core is used on purpose. Several of them are as fast as the multi-thread core, and they also work over plain http on the LAN, where `crossOriginIsolated` is false.
- **Equal frames are encoded once.** Frames with the same pixel hash share their encoded bytes. Most designs stand still for most of the clip, so keep the hold phase free of tiny movements: they make every frame unique and the render several times slower.
- **16-bit precision.**
  - Workers draw on a `float16` OffscreenCanvas and send raw 10-bit YUVA. An 8-bit canvas bands transparent gradients.
  - Draw partial transparency with `globalAlpha`, never with `rgba()` alpha. Canvas rounds the alpha in color strings to 8 bits.
- **Apple / Premiere alpha.**
  - FFmpeg 5.1's `prores_ks` writes ProRes alpha that FFmpeg decodes fine but Apple's decoder (QuickTime, Premiere on macOS) shows as opaque or rejects.
  - `prores-fix.ts` works around it in two places:
    - In the worker, `matchSliceEndAlpha` runs before the pixels are hashed and converted.
    - In `render-clip.ts`, `takeProresFrame` runs after each frame is encoded.
  - Remove it only when ffmpeg.wasm ships FFmpeg 7 or later.
- **Verify alpha with Apple's decoder, not only ffmpeg.**
  - ffmpeg tolerates the encoder bugs, so an ffmpeg-only check passes on broken files.
  - On macOS, use `scripts/apple-decode.swift`. The e2e test `Apple's decoder … reads the alpha channel` does this for you.

## Conventions

- The UI text is English. Talk to the owner in Indonesian.
- Every slider resets to the design default on double-click (`onReset`).
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
