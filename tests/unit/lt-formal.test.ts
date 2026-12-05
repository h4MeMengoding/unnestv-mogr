import { beforeAll, expect, test } from "vitest";
import { PRESETS } from "@/lib/mograph/presets";
import type { CaptionParams } from "@/lib/mograph/types";
import { countAlpha, frame, pixel, registerFont } from "./helpers/canvas";

const preset = PRESETS["lt-formal"];
// geometry checks use the reference video's placement (x 149, y 951, 100%) and text; the defaults are placeholder text at the broadcast placement
const REF = { x: 149, y: 951, scale: 1, label: "Rektor UNNES", lines: ["Prof. Dr. S Martono, M.Si."] };
const REF3 = { ...REF, label: "Secretary of University Academic Senate", lines: ["Sandy Arief, PhD, CPA (Aust.)", "Universitas Negeri Semarang"] };
const params = (over: Partial<CaptionParams> = {}): CaptionParams => ({ ...preset.defaults, ...REF, ...over });
const at = (t: number, over: Partial<CaptionParams> = {}) => frame((ctx) => preset.draw(ctx, t, params(over))).data;

beforeAll(() => registerFont("montserrat"));

test("boxes sit where the reference video has them during the hold", () => {
  const data = at(2);
  // name box x 149.18–1402.14, y 734.74–845.35 (white); role box y 881.96–951.16 (navy)
  expect(pixel(data, 152, 740)).toEqual([0xfe, 0xfe, 0xfe, 255]);
  expect(pixel(data, 1400, 840)).toEqual([0xfe, 0xfe, 0xfe, 255]);
  expect(pixel(data, 152, 948)).toEqual([0x0a, 0x34, 0x73, 255]);
  expect(countAlpha(data, 150, 847, 600, 881, (a) => a > 0)).toBe(0);
  expect(countAlpha(data, 0, 0, 148, 1080, (a) => a > 0)).toBe(0);
});

test("name box wipe follows the measured curve", () => {
  // frame 19 at 50 fps: 22% of the width, right edge near x 425
  const data = at(19 / 50);
  expect(pixel(data, 400, 740)[3]).toBe(255);
  expect(pixel(data, 460, 740)[3]).toBe(0);
});

test("role text pops in on frame 40, not before", () => {
  const light = (data: Uint8ClampedArray) => {
    let n = 0;
    for (let y = 890; y < 940; y++) for (let x = 160; x < 640; x++) if (data[(y * 1920 + x) * 4] > 200) n++;
    return n;
  };
  expect(light(at(39 / 50))).toBe(0);
  expect(light(at(40 / 50))).toBeGreaterThan(1000);
});

test("the exit is pinned to the end of the clip", () => {
  expect(pixel(at(6, { duration: 8 }), 152, 740)[3]).toBe(255);
  expect(countAlpha(at(7.98, { duration: 8 }), 0, 0, 1920, 1080, (a) => a > 0)).toBe(0);
});

test("renders without motion blur, like the reference", () => {
  expect(preset.motionBlur).toBe(false);
});

test("LT Formal 3 stacks a third navy row under the role, anchored at the lowest box", () => {
  const three = PRESETS["lt-formal-3"];
  const data = frame((ctx) => three.draw(ctx, 2, { ...three.defaults, ...REF3 })).data;
  // lowest box keeps the 2-row bottom edge (951.16); role row moves up by one row + gap (105.81 px)
  expect(pixel(data, 152, 948)).toEqual([0x0a, 0x34, 0x73, 255]);
  expect(pixel(data, 152, 842)).toEqual([0x0a, 0x34, 0x73, 255]);
  expect(countAlpha(data, 150, 849, 600, 875, (a) => a > 0)).toBe(0);
  expect(pixel(data, 152, 640)).toEqual([0xfe, 0xfe, 0xfe, 255]);
});

test("LT Formal 3 third row enters 14 frames after the role row", () => {
  const three = PRESETS["lt-formal-3"];
  const thirdBox = (t: number) => frame((ctx) => three.draw(ctx, t, { ...three.defaults, ...REF3 })).data;
  // role box is open at frame 45; the third row is still a thin line then and fully open by frame 64
  expect(countAlpha(thirdBox(45 / 50), 150, 885, 600, 950, (a) => a > 0)).toBeLessThan(450 * 15);
  expect(pixel(thirdBox(64 / 50), 152, 886)[3]).toBe(255);
});
