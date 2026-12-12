// Saved templates. For now they live in this browser's localStorage, with no login and no server.
//
// The UI only talks to `TemplateStore`. When login and a database arrive, write a remote store with the
// same five methods and swap `templateStore` below; the UI does not change. To carry a visitor's local
// templates into their account: `localStore().list()`, create each one remotely, then `clear()` local.
import type { CaptionParams, SavedTemplate } from "./types";
import { isCaptionParams, templateName } from "./validate";

export interface TemplateStore {
  /** Newest first. `skipped` counts saved entries that are damaged and left out. */
  list(): Promise<{ templates: SavedTemplate[]; skipped: number }>;
  get(id: string): Promise<SavedTemplate>;
  create(name: string, params: CaptionParams): Promise<SavedTemplate>;
  update(id: string, patch: { name?: string; params?: CaptionParams }): Promise<SavedTemplate>;
  remove(id: string): Promise<void>;
}

/** Versioned so a later format can migrate from it instead of misreading it. */
export const STORAGE_KEY = "utv-mograph:templates:v1";
/** Rendered clips, same format as the saved templates. */
export const HISTORY_KEY = "utv-mograph:history:v1";

/** What one entry looks like in storage. `ownerId` stays null until there are accounts. */
interface Stored extends SavedTemplate {
  ownerId: string | null;
}
type Loaded = { entries: unknown[]; corrupt: boolean };

function valid(e: unknown): e is Stored {
  if (!e || typeof e !== "object") return false;
  const t = e as Record<string, unknown>;
  return (
    typeof t.id === "string" &&
    templateName(t.name) === t.name &&
    typeof t.createdAt === "string" &&
    typeof t.updatedAt === "string" &&
    isCaptionParams(t.params)
  );
}

const strip = ({ id, name, createdAt, updatedAt, params }: Stored): SavedTemplate => ({ id, name, createdAt, updatedAt, params });

function badName(name: unknown): string {
  const n = templateName(name);
  if (!n) throw new Error("Template name must be 1–60 characters");
  return n;
}

function badParams(params: unknown): asserts params is CaptionParams {
  if (!isCaptionParams(params)) throw new Error("Invalid template");
}

/** `storage` is injectable for tests; the default is the browser's localStorage, read at call time (SSR has none). */
export function localStore(storage: () => Storage = () => localStorage, key = STORAGE_KEY) {
  function read(): Loaded {
    const raw = storage().getItem(key);
    if (raw === null) return { entries: [], corrupt: false };
    try {
      const v: unknown = JSON.parse(raw);
      const entries = (v as { templates?: unknown })?.templates;
      return Array.isArray(entries) ? { entries, corrupt: false } : { entries: [], corrupt: true };
    } catch {
      return { entries: [], corrupt: true };
    }
  }

  function write(blob: Loaded, entries: unknown[]) {
    const s = storage();
    // never overwrite data we could not read: keep a copy under a side key first
    if (blob.corrupt) s.setItem(`${key}:corrupt:${Date.now()}`, s.getItem(key) ?? "");
    try {
      s.setItem(key, JSON.stringify({ version: 1, templates: entries }));
    } catch (e) {
      if (e instanceof DOMException && e.name === "QuotaExceededError")
        throw new Error("Browser storage is full. Delete some templates or history and try again.");
      throw e;
    }
    // ask the browser not to evict this site's storage under disk pressure; it may say no, which is fine
    globalThis.navigator?.storage?.persist?.().catch(() => {});
  }

  function find(id: string) {
    const blob = read();
    const i = blob.entries.findIndex((e) => valid(e) && e.id === id);
    if (i < 0) throw new Error("Template not found");
    return { blob, i, cur: blob.entries[i] as Stored };
  }

  const store = {
    async list() {
      const { entries } = read();
      const ok = entries.filter(valid);
      // ISO timestamps sort as text; ties keep newest-inserted first
      const templates = ok
        .map((e, k) => ({ e, k }))
        .sort((a, b) => b.e.createdAt.localeCompare(a.e.createdAt) || b.k - a.k)
        .map(({ e }) => strip(e));
      return { templates, skipped: entries.length - ok.length };
    },
    async get(id: string) {
      return strip(find(id).cur);
    },
    async create(name: string, params: CaptionParams) {
      const n = badName(name);
      badParams(params);
      const now = new Date().toISOString();
      const t: Stored = { id: crypto.randomUUID(), ownerId: null, name: n, createdAt: now, updatedAt: now, params };
      const blob = read();
      write(blob, [...blob.entries, t]);
      return strip(t);
    },
    async update(id: string, patch: { name?: string; params?: CaptionParams }) {
      const name = patch.name === undefined ? undefined : badName(patch.name);
      if (patch.params !== undefined) badParams(patch.params);
      const { blob, i, cur } = find(id);
      const next: Stored = { ...cur, name: name ?? cur.name, params: patch.params ?? cur.params, updatedAt: new Date().toISOString() };
      write(blob, blob.entries.with(i, next));
      return strip(next);
    },
    async remove(id: string) {
      const { blob, i } = find(id);
      write(blob, blob.entries.toSpliced(i, 1));
    },
    /** Drops every saved template here, damaged ones included. For the hand-over to an account later. */
    async clear() {
      storage().removeItem(key);
    },
  } satisfies TemplateStore & { clear(): Promise<void> };
  return store;
}

export const templateStore: TemplateStore = localStore();
export const historyStore: TemplateStore = localStore(undefined, HISTORY_KEY);

/** Keeps a rendered clip in the history, named after its main text. Rendering the same thing again moves it to the top. */
export async function recordRender(params: CaptionParams, store: TemplateStore = historyStore) {
  const json = JSON.stringify(params);
  const before = (await store.list()).templates.filter((t) => JSON.stringify(t.params) === json);
  const text = [...params.lines, params.label].map((s) => s.trim()).find(Boolean) ?? "Untitled";
  await store.create(text.slice(0, 60).trim(), params);
  for (const t of before) await store.remove(t.id);
}
