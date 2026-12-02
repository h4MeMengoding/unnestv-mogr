// @vitest-environment jsdom
import { beforeEach, expect, test } from "vitest";
import { PRESETS } from "@/lib/mograph/presets";
import { isCaptionParams, loadDraft, loadTemplates, saveDraft, saveTemplates } from "@/lib/mograph/storage";
import type { SavedTemplate } from "@/lib/mograph/types";

const KEY = "utv-mograph:templates:v1";
const DRAFT = "utv-mograph:draft:v1";
const params = PRESETS["caption-berita"].defaults;
const tpl = (id: string, over = {}): SavedTemplate => ({ id, name: `T ${id}`, savedAt: "2026-12-02T00:00:00.000Z", params: { ...params, ...over } });

beforeEach(() => localStorage.clear());

test("templates round-trip", () => {
  saveTemplates([tpl("a"), tpl("b")]);
  expect(loadTemplates()).toEqual({ templates: [tpl("a"), tpl("b")], corrupt: false });
});

test("missing key is an empty, healthy list", () => {
  expect(loadTemplates()).toEqual({ templates: [], corrupt: false });
});

test("bad JSON is reported as corrupt without throwing", () => {
  localStorage.setItem(KEY, "{");
  expect(loadTemplates()).toEqual({ templates: [], corrupt: true });
});

test("invalid items are dropped and flagged", () => {
  localStorage.setItem(KEY, JSON.stringify([tpl("a"), tpl("b", { fps: 24 })]));
  expect(loadTemplates()).toEqual({ templates: [tpl("a")], corrupt: true });
});

test("a non-array value is corrupt", () => {
  localStorage.setItem(KEY, JSON.stringify({ a: 1 }));
  expect(loadTemplates()).toEqual({ templates: [], corrupt: true });
});

test("draft round-trips and a corrupt draft is null", () => {
  saveDraft(params);
  expect(loadDraft()).toEqual(params);
  localStorage.setItem(DRAFT, JSON.stringify({ ...params, accent: "red" }));
  expect(loadDraft()).toBeNull();
  localStorage.setItem(DRAFT, "nope");
  expect(loadDraft()).toBeNull();
});

test("isCaptionParams checks every field", () => {
  expect(isCaptionParams(params)).toBe(true);
  for (const bad of [
    { preset: "x" }, { label: 1 }, { lines: [] }, { lines: ["a", "b", "c"] }, { lines: [1] },
    { duration: 1 }, { duration: 31 }, { fps: 24 }, { accent: "#fff" }, { background: "zzzzzzz" },
    { font: "comic" }, { position: "top" }, { scale: 0.5 }, { scale: 1.7 }, { margin: -1 }, { margin: NaN },
  ]) expect(isCaptionParams({ ...params, ...bad }), JSON.stringify(bad)).toBe(false);
});
