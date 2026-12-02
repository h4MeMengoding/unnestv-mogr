// Browser-side calls to /api/templates. Every failure throws an Error with a readable message.
import type { CaptionParams, SavedTemplate } from "./types";

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "content-type": "application/json" } });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.error ?? `Request failed (${res.status})`);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export const api = {
  list: () => call<{ templates: SavedTemplate[]; skipped: number }>("/api/templates"),
  get: (id: string) => call<SavedTemplate>(`/api/templates/${encodeURIComponent(id)}`),
  create: (name: string, params: CaptionParams) =>
    call<SavedTemplate>("/api/templates", { method: "POST", body: JSON.stringify({ name, params }) }),
  update: (id: string, patch: { name?: string; params?: CaptionParams }) =>
    call<SavedTemplate>(`/api/templates/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(patch) }),
  remove: (id: string) => call<void>(`/api/templates/${encodeURIComponent(id)}`, { method: "DELETE" }),
};
