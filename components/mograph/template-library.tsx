"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, FolderOpen, Trash2 } from "lucide-react";
import { EmptyState } from "../app-shell";
import { Badge, ConfirmDialog, Notice, Toasts, useToasts } from "../feedback";
import { PRESETS } from "../../lib/mograph/presets";
import { historyStore, templateStore } from "../../lib/mograph/templates";
import type { SavedTemplate } from "../../lib/mograph/types";
import { button, cardClass } from "../../lib/ui";
import { DesignThumb } from "./design-thumb";
import { PagedGrid } from "./paged-grid";

const KINDS = {
  saved: {
    store: templateStore,
    query: "template",
    pages: "My templates pages",
    when: (t: SavedTemplate) => `updated ${new Date(t.updatedAt).toLocaleDateString("en-GB")}`,
    empty: "No saved templates yet",
    emptyText: "Open a built-in template, edit it, then choose \"Save as new\".",
    deleteText: "This removes the template from this browser.",
  },
  history: {
    store: historyStore,
    query: "history",
    pages: "History pages",
    when: (t: SavedTemplate) =>
      `rendered ${new Date(t.createdAt).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}`,
    empty: "Nothing rendered yet",
    emptyText: "Every clip you render is kept here automatically, so you can open it again and change it.",
    deleteText: "This removes it from your history. The video file you downloaded stays.",
  },
};

/** One row of cards while the list loads; the "skeleton" class hides their values. */
const placeholders: SavedTemplate[] = ["a", "b", "c"].map((id) => ({
  id,
  name: "Saved template",
  createdAt: "",
  updatedAt: "",
  params: PRESETS["lt-formal"].defaults,
}));

/** Cards for the templates kept in this browser: the ones saved by hand, or the ones kept after a render. */
export function TemplateLibrary({ kind }: { kind: keyof typeof KINDS }) {
  const { store, query, pages, when, empty, emptyText, deleteText } = KINDS[kind];
  const [saved, setSaved] = useState<SavedTemplate[] | null>(null);
  const [skipped, setSkipped] = useState(0);
  const [deleting, setDeleting] = useState<SavedTemplate | null>(null);
  const { toasts, push, dismiss } = useToasts();

  const refresh = () =>
    store
      .list()
      .then(({ templates, skipped }) => {
        setSaved(templates);
        setSkipped(skipped);
      })
      .catch((e: Error) => {
        setSaved([]);
        push("error", `Could not load the list: ${e.message}`);
      });

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function duplicate(t: SavedTemplate) {
    try {
      await store.create(`${t.name} (copy)`.slice(0, 60), t.params);
      await refresh();
    } catch (e) {
      push("error", `Duplicate failed: ${(e as Error).message}`);
    }
  }

  async function remove(t: SavedTemplate) {
    try {
      await store.remove(t.id);
      await refresh();
    } catch (e) {
      push("error", `Delete failed: ${(e as Error).message}`);
    }
  }

  return (
    <>
      {skipped > 0 && <Notice>Some saved templates are damaged and were skipped ({skipped}).</Notice>}
      {!saved && (
        <p role="status" className="sr-only">
          Loading
        </p>
      )}
      {saved?.length === 0 ? (
        <EmptyState
          title={empty}
          action={
            <Link href="/" className={button.primary}>
              Browse templates
            </Link>
          }
        >
          {emptyText}
        </EmptyState>
      ) : (
        <div className={saved ? "" : "skeleton"} inert={!saved} aria-hidden={!saved}>
          <PagedGrid label={pages}>
            {(saved ?? placeholders).map((t) => (
              <article key={t.id} className={cardClass}>
                <DesignThumb params={t.params} />
                <div className="px-1">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="min-w-0 break-words text-[15px] font-semibold tracking-[-0.02em]">{t.name}</span>
                    <Badge>{PRESETS[t.params.preset].name}</Badge>
                  </div>
                  <p className="mt-1 text-[12px] text-[#69737c]">
                    {t.params.duration} s · {t.params.fps} fps · {saved ? when(t) : "updated 01/01/2026"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/editor?${query}=${t.id}`} className={button.primary}>
                    <FolderOpen size={14} />
                    Open
                  </Link>
                  {kind === "saved" && (
                    <button type="button" className={button.secondary} onClick={() => duplicate(t)}>
                      <Copy size={14} />
                      Duplicate
                    </button>
                  )}
                  <button type="button" className={button.danger} onClick={() => setDeleting(t)}>
                    <Trash2 size={14} />
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </PagedGrid>
        </div>
      )}
      {deleting && (
        <ConfirmDialog
          title={`Delete "${deleting.name}"?`}
          body={deleteText}
          confirmLabel="Delete"
          icon={<Trash2 size={16} />}
          close={(ok) => {
            if (ok) remove(deleting);
            setDeleting(null);
          }}
        />
      )}
      <Toasts toasts={toasts} dismiss={dismiss} />
    </>
  );
}
