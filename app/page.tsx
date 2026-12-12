"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, FolderOpen, Pin, Trash2 } from "lucide-react";
import { AppShell, EmptyState, PageHeader } from "../components/app-shell";
import { BrandIcon, BrandWordmark } from "../components/mograph/brand-icon";
import { Badge, ConfirmDialog, Notice, Toasts, useToasts } from "../components/feedback";
import { DesignThumb } from "../components/mograph/design-thumb";
import { nav } from "../components/mograph/nav";
import { PagedGrid } from "../components/mograph/paged-grid";
import { templateStore } from "../lib/mograph/templates";
import { PRESETS } from "../lib/mograph/presets";
import type { SavedTemplate } from "../lib/mograph/types";
import { button, headingFont } from "../lib/ui";

const cardClass = "min-w-0 space-y-3 rounded-2xl border border-[#e1e5e8] bg-white p-3";

function SectionTitle({ children }: { children: string }) {
  return <h2 className={`text-lg font-medium tracking-[-0.02em] text-[#17171c] ${headingFont}`}>{children}</h2>;
}

export default function Gallery() {
  const [saved, setSaved] = useState<SavedTemplate[] | null>(null);
  const [skipped, setSkipped] = useState(0);
  const [deleting, setDeleting] = useState<SavedTemplate | null>(null);
  const { toasts, push, dismiss } = useToasts();

  const refresh = () =>
    templateStore
      .list()
      .then(({ templates, skipped }) => {
        setSaved(templates);
        setSkipped(skipped);
      })
      .catch((e: Error) => {
        setSaved([]);
        push("error", `Could not load saved templates: ${e.message}`);
      });

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function duplicate(t: SavedTemplate) {
    try {
      await templateStore.create(`${t.name} (copy)`.slice(0, 60), t.params);
      await refresh();
    } catch (e) {
      push("error", `Duplicate failed: ${(e as Error).message}`);
    }
  }

  async function remove(t: SavedTemplate) {
    try {
      await templateStore.remove(t.id);
      await refresh();
    } catch (e) {
      push("error", `Delete failed: ${(e as Error).message}`);
    }
  }

  return (
    <AppShell nav={nav} activeId="templates" brandIcon={<BrandIcon />} brand={<BrandWordmark />}>
      <PageHeader title="Templates" subtitle={["Pick a template to start", "1920×1080", "ProRes 4444 with alpha"]} />

      <section className="space-y-3">
        <SectionTitle>Built-in</SectionTitle>
        <PagedGrid label="Built-in pages">
          {Object.values(PRESETS)
            .toSorted((a, b) => Number(!!b.pinned) - Number(!!a.pinned))
            .map((d) => (
            <article key={d.id} className={cardClass}>
              <DesignThumb params={d.defaults} />
              <div className="px-1">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <p className="text-[15px] font-semibold tracking-[-0.02em]">{d.name}</p>
                  {d.pinned && (
                    <Badge>
                      <Pin size={11} aria-hidden className="mr-1 inline align-[-1px]" />
                      Pinned
                    </Badge>
                  )}
                </div>
              </div>
              <Link href={`/editor?design=${d.id}`} className={`${button.primary} w-full`}>
                Use template
              </Link>
            </article>
          ))}
        </PagedGrid>
      </section>

      <section className="space-y-3">
        <SectionTitle>My templates</SectionTitle>
        {skipped > 0 && <Notice>Some saved templates are damaged and were skipped ({skipped}).</Notice>}
        {saved && saved.length === 0 && (
          <EmptyState title="No saved templates yet">Open a built-in template, edit it, then choose &quot;Save as new&quot;.</EmptyState>
        )}
        {saved && saved.length > 0 && (
          <PagedGrid label="My templates pages">
            {saved.map((t) => (
              <article key={t.id} className={cardClass}>
                <DesignThumb params={t.params} />
                <div className="px-1">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="min-w-0 break-words text-[15px] font-semibold tracking-[-0.02em]">{t.name}</span>
                    <Badge>{PRESETS[t.params.preset].name}</Badge>
                  </div>
                  <p className="mt-1 text-[12px] text-[#69737c]">
                    {t.params.duration} s · {t.params.fps} fps · updated {new Date(t.updatedAt).toLocaleDateString("en-GB")}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/editor?template=${t.id}`} className={button.primary}>
                    <FolderOpen size={14} />
                    Open
                  </Link>
                  <button type="button" className={button.secondary} onClick={() => duplicate(t)}>
                    <Copy size={14} />
                    Duplicate
                  </button>
                  <button type="button" className={button.danger} onClick={() => setDeleting(t)}>
                    <Trash2 size={14} />
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </PagedGrid>
        )}
      </section>

      {deleting && (
        <ConfirmDialog
          title={`Delete "${deleting.name}"?`}
          body="This removes the template from this browser."
          confirmLabel="Delete"
          icon={<Trash2 size={16} />}
          close={(ok) => {
            if (ok) remove(deleting);
            setDeleting(null);
          }}
        />
      )}
      <Toasts toasts={toasts} dismiss={dismiss} />
    </AppShell>
  );
}
