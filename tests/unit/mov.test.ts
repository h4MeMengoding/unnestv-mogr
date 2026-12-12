import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, expect, test } from "vitest";
import { joinMov } from "@/lib/mograph/render/mov";
import { takeProresFrame } from "@/lib/mograph/render/prores-fix";

const dir = mkdtempSync(join(tmpdir(), "mov-"));
const movs: Uint8Array<ArrayBuffer>[] = [];

// three one-frame clips, like the render makes; pix_fmt and size match the app's, only smaller
beforeAll(() => {
  for (const color of ["red", "green@0.5", "blue"]) {
    const f = join(dir, "one.mov");
    execFileSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", `color=${color}:s=128x64:r=50,format=yuva444p10le`, "-frames:v", "1", "-c:v", "prores_ks", "-profile:v", "4444", "-vendor", "apl0", "-y", f]);
    movs.push(new Uint8Array(readFileSync(f)));
  }
});

test("joins one-frame clips into one .mov, repeating held frames", async () => {
  const [a, b, c] = movs.map(takeProresFrame);
  const order = [a, b, b, b, c, a];
  const path = join(dir, "out.mov");
  writeFileSync(path, new Uint8Array(await new Blob(joinMov(movs[1], order)).arrayBuffer()));
  const info = JSON.parse(
    execFileSync("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-show_packets", "-of", "json", path]).toString(),
  );
  expect(info.streams[0]).toMatchObject({ codec_name: "prores", codec_tag_string: "ap4h", nb_frames: "6", r_frame_rate: "50/1", avg_frame_rate: "50/1", duration: "0.120000" });
  expect(info.format.duration).toBe("0.120000");
  expect(info.packets.map((p: { size: string }) => +p.size)).toEqual(order.map((f) => f.length));
  expect(info.packets.map((p: { pts_time: string }) => +p.pts_time)).toEqual([0, 0.02, 0.04, 0.06, 0.08, 0.1]);

  const md5s = (f: string) =>
    execFileSync("ffmpeg", ["-v", "error", "-i", f, "-f", "framemd5", "-"]).toString().split("\n").filter((l) => l && !l.startsWith("#")).map((l) => l.split(",").pop()!.trim());
  const got = md5s(path);
  expect(got).toHaveLength(6);
  expect(got[1]).toBe(got[2]);
  expect(got[1]).toBe(got[3]);
  expect(got[0]).toBe(got[5]);
  expect(new Set(got).size).toBe(3);
});

test("a template without the expected boxes is an error", () => {
  expect(() => joinMov(new Uint8Array(16), [new Uint8Array(4)])).toThrow(/\.mov structure/);
});
