# utv-mograph

Browser app for broadcast lower thirds. Pick a template, edit it, preview it live, and render a 1920×1080 ProRes 4444 `.mov` with alpha. Rendering runs fully on the user's device (ffmpeg.wasm). The server only serves the app and the templates API. GPL-3.0.

Design docs:
- `RENCANA.md`: v1 plan, in Indonesian.
- `docs/superpowers/specs/2026-12-02-utv-mograph-v2-design.md`: v2. It wins where the two disagree, and its "Calls made while building" section explains the decisions.

## Commands

- `npm run dev`: dev server, uses webpack (`--webpack` is required). `.claude/launch.json` runs it on port 3001. Another session may already be running `next dev` on port 3000. Do not kill it.
- `npm test`: unit tests (vitest).
- `npm run e2e`: Playwright. It runs against `next start -p 3200` with `DATABASE_PATH=data/e2e.db`. `reuseExistingServer` is on, so rebuild (`npm run build`) and restart that server after code changes, or the tests hit stale code.
- `npx tsc --noEmit`: type check. There is no `lint` script.

## Layout

- `lib/mograph/presets/`: 8 designs. Each has `draw(ctx, t, params)` and `fit`. The code says "preset"; the UI says "template".
- `lib/mograph/render/`:
  - `frames.worker.ts`: draws frames in up to 4 workers.
  - `png16.ts`: 16-bit PNG encoder.
  - `motion-blur.ts`: sub-frame motion blur.
  - `ffmpeg-args.ts`: the ffmpeg command line.
  - `prores-fix.ts`: Apple alpha workaround.
  - `render-clip.ts`: orchestrates the render.
- `lib/server/db.ts`: SQLite through `better-sqlite3`. `DATABASE_PATH` defaults to `data/utv-mograph.db`. `owner_id` is nullable and reserved for a later login.
- `app/api/templates/`: CRUD routes. Every body is validated with `isCaptionParams`.
- `components/`: kit components copied from UI-ref (AppShell, Panel, Slider…). `components/mograph/`: app components.

## Render pipeline: don't break these

- **ffmpeg.wasm is FFmpeg 5.1.**
  - `-filter_threads 1` is required, or the render hangs.
  - `-threads 4` on the input is safe.
  - COOP/COEP headers in `next.config.ts` must stay.
- **16-bit precision.**
  - Workers draw on a `float16` OffscreenCanvas and send 16-bit PNGs. An 8-bit canvas bands transparent gradients.
  - Draw partial transparency with `globalAlpha`, never with `rgba()` alpha. Canvas rounds the alpha in color strings to 8 bits.
- **Apple / Premiere alpha.**
  - FFmpeg 5.1's `prores_ks` writes ProRes alpha that FFmpeg decodes fine but Apple's decoder (QuickTime, Premiere on macOS) shows as opaque or rejects.
  - `prores-fix.ts` works around it in two places:
    - In the worker, `matchSliceEndAlpha` runs before the PNG is encoded.
    - In `render-clip.ts`, `patchProresHeaders` runs after encoding.
  - Remove it only when ffmpeg.wasm ships FFmpeg 7 or later.
- **Verify alpha with Apple's decoder, not only ffmpeg.**
  - ffmpeg tolerates the encoder bugs, so an ffmpeg-only check passes on broken files.
  - On macOS, use `scripts/apple-decode.swift`. The e2e test `Apple's decoder … reads the alpha channel` does this for you.

## Conventions

- The UI text is English. Talk to the owner in Indonesian.
- Every slider resets to the design default on double-click (`onReset`).
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
