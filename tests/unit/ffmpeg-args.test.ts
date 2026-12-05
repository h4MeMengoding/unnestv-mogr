import { expect, test } from "vitest";
import { PRESETS } from "@/lib/mograph/presets";
import { buildArgs, clipFileName, frameCount } from "@/lib/mograph/render/ffmpeg-args";

test("buildArgs encodes PNG frames to ProRes 4444 with alpha and bt709 tags", () => {
  expect(buildArgs(50)).toEqual([
    "-filter_threads", "1",
    "-threads", "4", "-framerate", "50", "-i", "f%05d.png",
    "-vf", "scale=out_color_matrix=bt709:out_range=tv",
    "-c:v", "prores_ks", "-profile:v", "4444", "-pix_fmt", "yuva444p10le", "-alpha_bits", "16", "-vendor", "apl0",
    "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
    "out.mov",
  ]);
});

test("frameCount rounds duration × fps", () => {
  expect(frameCount(8, 50)).toBe(400);
  expect(frameCount(2.5, 25)).toBe(63);
  expect(frameCount(7.99, 60)).toBe(479);
});

test("clipFileName names the file after the main text, cut short at a word boundary", () => {
  const base = PRESETS["caption-berita"].defaults;
  expect(clipFileName({ ...PRESETS["lt-formal-3"].defaults, lines: ["Sandy Arief, PhD, CPA (Aust.)", "Universitas Negeri Semarang"] })).toBe(
    "sandy-arief-phd-cpa-aust.mov",
  );
  expect(clipFileName({ ...base, lines: ["Waktu & Tempat / 2026"] })).toBe("waktu-tempat-2026.mov");
  expect(clipFileName({ ...base, label: "🎉🎉", lines: ["✨"] })).toBe("clip.mov");
  expect(clipFileName({ ...base, label: "Rektor UNNES", lines: ["", "x"] })).toBe("rektor-unnes.mov");
  expect(clipFileName({ ...base, lines: ["Prof. Dr. Ir. Bambang Sutrisno Wicaksono, M.Sc., Ph.D."] })).toBe(
    "prof-dr-ir-bambang-sutrisno-wicaksono-m.mov",
  );
  expect(clipFileName({ ...base, lines: ["x".repeat(80)] })).toBe(`${"x".repeat(40)}.mov`);
});
