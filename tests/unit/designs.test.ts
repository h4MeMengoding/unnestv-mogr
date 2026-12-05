// Contract every design must meet, run against all of them.
import { beforeAll, describe, expect, test } from "vitest";
import { PALETTES, paletteOf } from "@/lib/mograph/palettes";
import { PRESETS } from "@/lib/mograph/presets";
import { inkOn } from "@/lib/mograph/presets/text";
import type { CaptionParams } from "@/lib/mograph/types";
import { countAlpha, frame, registerFont, W, H } from "./helpers/canvas";

beforeAll(() => registerFont("montserrat"));

/** Bounding box of fully opaque pixels. */
function solidBox(data: Uint8ClampedArray) {
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (data[(y * W + x) * 4 + 3] === 255) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  return { x0, y0, x1, y1 };
}

for (const design of Object.values(PRESETS)) {
  describe(design.id, () => {
    const p = (over: Partial<CaptionParams> = {}): CaptionParams => ({ ...design.defaults, ...over });
    const mid = (q: CaptionParams) => q.duration / 2;

    test("has a name and one field caption per line", () => {
      expect(design.name).toBeTruthy();
      expect(design.fields.lines.length).toBe(design.defaults.lines.length);
      expect(design.defaults.preset).toBe(design.id);
    });

    test("first and last frame are fully transparent", () => {
      for (const t of [0, p().duration]) {
        const { data } = frame((ctx) => design.draw(ctx, t, p()));
        expect(countAlpha(data, 0, 0, W, H, (a) => a > 0), `t=${t}`).toBe(0);
      }
    });

    test("draws something solid mid-clip and is deterministic", () => {
      const a = frame((ctx) => design.draw(ctx, mid(p()), p())).data;
      const b = frame((ctx) => design.draw(ctx, mid(p()), p())).data;
      expect(countAlpha(a, 0, 0, W, H, (x) => x === 255)).toBeGreaterThan(500);
      expect(Buffer.from(a).equals(Buffer.from(b))).toBe(true);
    });

    test("x and y move the graphic by the same amount", () => {
      const base = solidBox(frame((ctx) => design.draw(ctx, mid(p()), p())).data);
      const q = p({ x: p().x + 40, y: p().y - 30 });
      const moved = solidBox(frame((ctx) => design.draw(ctx, mid(q), q)).data);
      expect(Math.abs(moved.x0 - base.x0 - 40)).toBeLessThanOrEqual(1);
      expect(Math.abs(moved.y1 - base.y1 + 30)).toBeLessThanOrEqual(1);
    });

    test("empty fields draw what exists and never throw", () => {
      const blank = { label: "", lines: design.defaults.lines.map(() => "") };
      expect(() => frame((ctx) => design.draw(ctx, mid(p()), p(blank)))).not.toThrow();
      const oneLine = p({ lines: design.defaults.lines.map((l, i) => (i === 0 ? l : "")) });
      expect(() => frame((ctx) => design.draw(ctx, mid(oneLine), oneLine))).not.toThrow();
    });

    test("defaults fit; very long text reports overflow", () => {
      const ctx = frame(() => {}).canvas.getContext("2d") as never;
      expect(design.fit(ctx, p()).overflow).toBe(false);
      expect(design.fit(ctx, p({ lines: design.defaults.lines.map(() => "Very long text ".repeat(14)) })).overflow).toBe(true);
    });
  });
}

test("bottom lower thirds sit on Premiere's title-safe bottom line (y 972) by default", () => {
  registerFont("montserrat");
  // caption-berita: ignore its soft full-width gradient (alpha ≤ 220); quote: its panel is the lowest shape
  const solid: Record<string, number> = { "caption-berita": 255, quote: 1 };
  for (const id of ["caption-berita", "breaking-bar", "minimal-line", "pill-tag", "location-tag", "quote"] as const) {
    const pr = PRESETS[id];
    // capitals only, so letters with descenders in the placeholder text do not count as the graphic's bottom
    const q = { ...pr.defaults, label: pr.defaults.label.toUpperCase(), lines: pr.defaults.lines.map((l) => l.toUpperCase()) };
    const d = frame((ctx) => pr.draw(ctx, q.duration / 2, q)).data;
    let bottom = -1;
    for (let i = 3; i < d.length; i += 4) if (d[i] >= (solid[id] ?? 250)) bottom = Math.floor(i / 4 / W);
    expect([id, bottom + 1]).toEqual([id, 972]);
  }
});

/** Lowest and highest opaque row over several hold frames, so looping motion is covered at its outermost point. */
function extent(id: keyof typeof PRESETS) {
  const pr = PRESETS[id];
  const d = pr.defaults.duration;
  let top = H;
  let bottom = -1;
  for (let i = 0; i < 12; i++) {
    const data = frame((ctx) => pr.draw(ctx, 2 + ((d - 4) * i) / 11, pr.defaults)).data;
    for (let j = 3; j < data.length; j += 4)
      if (data[j] >= 250) {
        const y = Math.floor(j / 4 / W);
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
  }
  return { top, bottom: bottom + 1 };
}

const TOP_ANCHORED = ["live-badge", "topic-progress"] as const;
const NEW_BOTTOM = [
  "card-shimmer", "split-reveal", "news-ticker", "stacked-bars", "signature", "brackets", "typewriter", "light-sweep", "chevron",
  "slide-stack", "circle-badge", "equalizer", "headline-card", "social-handle", "event-tag", "dot-line", "ribbon", "alert-flash", "outline-trace",
] as const;

test("newer designs sit on the title-safe lines and left edge (x 192) by default", () => {
  for (const id of NEW_BOTTOM) {
    // 1 px slack: breathing loops may not be sampled exactly at their resting (outermost) position
    expect([id, Math.abs(extent(id).bottom - 972) <= 1]).toEqual([id, true]);
    expect([id, PRESETS[id].defaults.x]).toEqual([id, 192]);
  }
  for (const id of TOP_ANCHORED) expect([id, extent(id).top]).toEqual([id, 108]);
});

test("LT Formal defaults are the broadcast placement", () => {
  expect(PRESETS["lt-formal"].defaults).toMatchObject({ x: 194, y: 968, scale: 0.77 });
  expect(PRESETS["lt-formal-3"].defaults).toMatchObject({ x: 194, y: 968, scale: 0.67 });
});

test("every design except the UNNES TV-matched Name & Title pair defaults to the UNNES web palette", () => {
  for (const d of Object.values(PRESETS)) {
    const pal = d.id.startsWith("lt-formal") ? PALETTES.find((x) => x.id === "unnes-tv")! : PALETTES.find((x) => x.id === "unnes")!;
    expect([d.id, paletteOf(d.defaults)?.id]).toEqual([d.id, pal.id]);
  }
});

test("text on an accent fill picks a readable ink", () => {
  expect(inkOn("#F7CA17")).toBe("#111111");
  expect(inkOn("#FFFFFF")).toBe("#111111");
  expect(inkOn("#002C55")).toBe("#ffffff");
  expect(inkOn("#D7262E")).toBe("#ffffff");
});
