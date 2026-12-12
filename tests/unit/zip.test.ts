import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import { zipEntry, zipParts, type ZipEntry } from "@/lib/mograph/render/zip";

test("crc matches the standard check value", async () => {
  expect((await zipEntry("a", new Blob(["123456789"]))).crc).toBe(0xcbf43926);
});

test("unzip accepts the archive and gives the files back", async () => {
  const entries = [await zipEntry("budi.mov", new Blob(["first"])), await zipEntry("dr-é.mov", new Blob(["second"]))];
  const file = join(mkdtempSync(join(tmpdir(), "zip-")), "a.zip");
  writeFileSync(file, Buffer.from(await new Blob(zipParts(entries)).arrayBuffer()));
  expect(execFileSync("unzip", ["-t", file]).toString()).toContain("No errors detected");
  expect(execFileSync("unzip", ["-p", file, "budi.mov"]).toString()).toBe("first");
});

test("archives above 4 GB get zip64 offsets", () => {
  const big = (name: string): ZipEntry => ({ name, blob: { size: 3e9 } as Blob, crc: 1 });
  const parts = zipParts([big("a"), big("b"), big("c")]);
  const bytes = parts.filter((p) => !("size" in p)).map((p) => Buffer.from(p as ArrayBuffer));
  const start = (sig: number) => bytes.filter((b) => b.length >= 4 && b.readUInt32LE(0) === sig);
  const third = 2 * (30 + 1 + 3e9);
  expect(start(0x02014b50).map((b) => b.readUInt32LE(42))).toEqual([0, 30 + 1 + 3e9, 0xffffffff]);
  const extra = bytes.find((b) => b.length === 12)!;
  expect(Number(extra.readBigUInt64LE(4))).toBe(third);
  expect(Number(start(0x06064b50)[0].readBigUInt64LE(48))).toBe(third + 30 + 1 + 3e9);
  expect(start(0x07064b50)).toHaveLength(1);
});
