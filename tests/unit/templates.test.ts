import { beforeEach, expect, test } from "vitest";
import { PRESETS } from "@/lib/mograph/presets";
import { HISTORY_KEY, STORAGE_KEY, localStore, recordRender } from "@/lib/mograph/templates";

const params = PRESETS["caption-berita"].defaults;

/** Minimal in-memory Storage. */
function memory(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, String(v)),
    removeItem: (k) => void m.delete(k),
    clear: () => m.clear(),
  };
}

let mem: Storage;
let db: ReturnType<typeof localStore>;
beforeEach(() => {
  mem = memory();
  db = localStore(() => mem);
});

test("create, get, list newest first", async () => {
  const a = await db.create("A", params);
  await db.create("B", { ...params, label: "Two" });
  expect(await db.get(a.id)).toEqual(a);
  expect(a).toMatchObject({ name: "A", params });
  expect((await db.list()).templates.map((t) => t.name)).toEqual(["B", "A"]);
  expect(a.createdAt).toMatch(/^\d{4}-\d\d-\d\dT/);
});

test("entries are stored versioned, with ownerId null for later accounts", async () => {
  await db.create("A", params);
  expect(JSON.parse(mem.getItem(STORAGE_KEY)!)).toMatchObject({ version: 1, templates: [{ name: "A", ownerId: null }] });
  expect(Object.keys((await db.list()).templates[0])).not.toContain("ownerId");
});

test("update changes name and params and bumps updatedAt", async () => {
  const a = await db.create("A", params);
  await new Promise((r) => setTimeout(r, 5));
  const u = await db.update(a.id, { name: "A2", params: { ...params, x: 300 } });
  expect(u).toMatchObject({ name: "A2", params: { x: 300 }, createdAt: a.createdAt });
  expect(u.updatedAt > a.updatedAt).toBe(true);
  expect(await db.get(a.id)).toEqual(u);
  await expect(db.update("missing", { name: "x" })).rejects.toThrow("Template not found");
});

test("remove deletes, then a second remove or get fails", async () => {
  const a = await db.create("A", params);
  await db.remove(a.id);
  await expect(db.remove(a.id)).rejects.toThrow("Template not found");
  await expect(db.get(a.id)).rejects.toThrow("Template not found");
});

test("invalid names and params are rejected and nothing is written", async () => {
  await expect(db.create(" ", params)).rejects.toThrow("1–60");
  await expect(db.create("x", { ...params, fps: 24 as 25 })).rejects.toThrow("Invalid template");
  expect(mem.getItem(STORAGE_KEY)).toBeNull();
});

test("damaged entries are skipped and counted, never thrown, and survive later writes", async () => {
  mem.setItem(STORAGE_KEY, JSON.stringify({ version: 1, templates: [{ id: "bad", name: "b", params: "{" }] }));
  await db.create("ok", params);
  expect(await db.list()).toMatchObject({ templates: [{ name: "ok" }], skipped: 1 });
  await expect(db.get("bad")).rejects.toThrow("Template not found");
  expect(JSON.parse(mem.getItem(STORAGE_KEY)!).templates).toHaveLength(2);
});

test("unreadable storage is backed up before the first write replaces it", async () => {
  mem.setItem(STORAGE_KEY, "{not json");
  expect(await db.list()).toEqual({ templates: [], skipped: 0 });
  await db.create("A", params);
  const backup = [...Array(mem.length).keys()].map((i) => mem.key(i)!).find((k) => k.startsWith(`${STORAGE_KEY}:corrupt:`));
  expect(backup && mem.getItem(backup)).toBe("{not json");
  expect((await db.list()).templates).toHaveLength(1);
});

test("a full storage gives a readable error", async () => {
  mem.setItem = () => {
    throw new DOMException("full", "QuotaExceededError");
  };
  await expect(db.create("A", params)).rejects.toThrow("Browser storage is full");
});

test("clear drops everything", async () => {
  await db.create("A", params);
  await db.clear();
  expect(await db.list()).toEqual({ templates: [], skipped: 0 });
});

test("a render is kept in the history under its main text, apart from the saved templates", async () => {
  const history = localStore(() => mem, HISTORY_KEY);
  await recordRender({ ...params, lines: ["  First  ", ""] }, history);
  await recordRender({ ...params, lines: ["", ""], label: "Label" }, history);
  await recordRender({ ...params, lines: ["x".repeat(80), ""] }, history);
  await recordRender({ ...params, lines: ["", ""], label: " " }, history);
  expect((await history.list()).templates.map((t) => t.name)).toEqual(["Untitled", "x".repeat(60), "Label", "First"]);
  expect((await db.list()).templates).toEqual([]);
});

test("rendering the same clip again moves its entry to the top", async () => {
  const history = localStore(() => mem, HISTORY_KEY);
  const [a, b] = [{ ...params, lines: ["A", ""] }, { ...params, lines: ["B", ""] }];
  for (const p of [a, b, a]) await recordRender(p, history);
  expect((await history.list()).templates.map((t) => t.name)).toEqual(["A", "B"]);
});
