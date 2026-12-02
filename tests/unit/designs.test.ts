// Contract every design must meet, run against all of them.
import { beforeAll, describe, expect, test } from "vitest";
import { PRESETS } from "@/lib/mograph/presets";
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

    test("has a name, description and one field caption per line", () => {
      expect(design.name).toBeTruthy();
      expect(design.description).toBeTruthy();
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
