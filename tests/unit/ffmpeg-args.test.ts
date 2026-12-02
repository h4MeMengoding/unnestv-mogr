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

test("clipFileName slugs the label to safe ASCII", () => {
  const base = PRESETS["caption-berita"].defaults;
  expect(clipFileName({ ...base, label: "Waktu & Tempat / 2026", fps: 30 })).toBe("caption-berita-waktu-tempat-2026-30fps.mov");
  expect(clipFileName({ ...base, label: "🎉🎉", lines: ["✨"], fps: 30 })).toBe("caption-berita-clip-30fps.mov");
  expect(clipFileName({ ...base, label: "", lines: ["Danang Giri Sadewa"], fps: 25 })).toBe("caption-berita-danang-giri-sadewa-25fps.mov");
  expect(clipFileName({ ...base, label: "x".repeat(80), fps: 50 })).toBe(`caption-berita-${"x".repeat(40)}-50fps.mov`);
});
