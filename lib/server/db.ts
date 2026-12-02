// SQLite template store. Server-only (better-sqlite3 is a native module).
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import Database from "better-sqlite3";
import type { CaptionParams, SavedTemplate } from "../mograph/types";
import { isCaptionParams } from "../mograph/validate";

type Row = { id: string; name: string; params: string; created_at: string; updated_at: string };

function toTemplate(r: Row): SavedTemplate | null {
  try {
    const params: unknown = JSON.parse(r.params);
    return isCaptionParams(params) ? { id: r.id, name: r.name, createdAt: r.created_at, updatedAt: r.updated_at, params } : null;
  } catch {
    return null;
  }
}

export function openDb(file: string) {
  if (file !== ":memory:") mkdirSync(dirname(file), { recursive: true });
  const raw = new Database(file);
  raw.pragma("journal_mode = WAL");
  raw.exec(`CREATE TABLE IF NOT EXISTS templates (
    id TEXT PRIMARY KEY,
    owner_id TEXT NULL, -- for login later; NULL = shared
    name TEXT NOT NULL,
    params TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`);
  const one = raw.prepare<[string], Row>("SELECT * FROM templates WHERE id = ?");

  const get = (id: string) => {
    const r = one.get(id);
    return r ? toTemplate(r) : null;
  };

  return {
    raw,
    list() {
      const rows = raw.prepare<[], Row>("SELECT * FROM templates ORDER BY created_at DESC, rowid DESC").all();
      const templates = rows.map(toTemplate).filter((t): t is SavedTemplate => !!t);
      return { templates, skipped: rows.length - templates.length };
    },
    get,
    create(name: string, params: CaptionParams): SavedTemplate {
      const now = new Date().toISOString();
      const id = crypto.randomUUID();
      raw
        .prepare("INSERT INTO templates (id, owner_id, name, params, created_at, updated_at) VALUES (?, NULL, ?, ?, ?, ?)")
        .run(id, name, JSON.stringify(params), now, now);
      return get(id)!;
    },
    update(id: string, patch: { name?: string; params?: CaptionParams }): SavedTemplate | null {
      const cur = get(id);
      if (!cur) return null;
      raw
        .prepare("UPDATE templates SET name = ?, params = ?, updated_at = ? WHERE id = ?")
        .run(patch.name ?? cur.name, JSON.stringify(patch.params ?? cur.params), new Date().toISOString(), id);
      return get(id);
    },
    remove(id: string) {
      return raw.prepare("DELETE FROM templates WHERE id = ?").run(id).changes > 0;
    },
  };
}

export type TemplateStore = ReturnType<typeof openDb>;

let store: TemplateStore | undefined;
/** Process-wide store at DATABASE_PATH (default data/utv-mograph.db). */
export const db = () => (store ??= openDb(process.env.DATABASE_PATH || "data/utv-mograph.db"));
