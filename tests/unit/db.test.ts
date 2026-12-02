import { beforeEach, expect, test } from "vitest";
import { openDb, type TemplateStore } from "@/lib/server/db";
import { PRESETS } from "@/lib/mograph/presets";

const params = PRESETS["caption-berita"].defaults;
let db: TemplateStore;
beforeEach(() => {
  db = openDb(":memory:");
});

test("create, get, list newest first", () => {
  const a = db.create("A", params);
  const b = db.create("B", { ...params, label: "Two" });
  expect(db.get(a.id)).toEqual(a);
  expect(a).toMatchObject({ name: "A", params });
  expect(db.list().templates.map((t) => t.name)).toEqual(["B", "A"]);
  expect(b.createdAt).toMatch(/^\d{4}-\d\d-\d\dT/);
});

test("update changes name and params and bumps updatedAt", async () => {
  const a = db.create("A", params);
  await new Promise((r) => setTimeout(r, 5));
  const u = db.update(a.id, { name: "A2", params: { ...params, x: 300 } })!;
  expect(u).toMatchObject({ name: "A2", params: { x: 300 }, createdAt: a.createdAt });
  expect(u.updatedAt > a.updatedAt).toBe(true);
  expect(db.update("missing", { name: "x" })).toBeNull();
});

test("remove deletes and reports whether a row existed", () => {
  const a = db.create("A", params);
  expect(db.remove(a.id)).toBe(true);
  expect(db.remove(a.id)).toBe(false);
  expect(db.get(a.id)).toBeNull();
});

test("rows with invalid params are skipped and counted, never thrown", () => {
  db.create("ok", params);
  db.raw.prepare("INSERT INTO templates (id, owner_id, name, params, created_at, updated_at) VALUES ('bad1', NULL, 'b', '{', 'x', 'x')").run();
  db.raw.prepare("INSERT INTO templates (id, owner_id, name, params, created_at, updated_at) VALUES ('bad2', NULL, 'c', '{\"fps\":24}', 'x', 'x')").run();
  expect(db.list()).toMatchObject({ templates: [{ name: "ok" }], skipped: 2 });
  expect(db.get("bad1")).toBeNull();
});

test("owner_id column exists for future login", () => {
  const cols = db.raw.prepare("PRAGMA table_info(templates)").all() as { name: string; notnull: number }[];
  expect(cols.find((c) => c.name === "owner_id")).toMatchObject({ notnull: 0 });
});
