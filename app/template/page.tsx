"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Clapperboard, Copy, FolderOpen, Trash2 } from "lucide-react";
import { AppShell, EmptyState, PageHeader } from "../../components/app-shell";
import { ItemCard } from "../../components/data";
import { Badge, ConfirmDialog, Notice } from "../../components/feedback";
import { nav } from "../../components/mograph/nav";
import { FONTS } from "../../lib/mograph/fonts";
import { PRESETS } from "../../lib/mograph/presets";
import { loadTemplates, saveDraft, saveTemplates } from "../../lib/mograph/storage";
import type { SavedTemplate } from "../../lib/mograph/types";
import { button } from "../../lib/ui";

export default function TemplatePage() {
  const router = useRouter();
  const [list, setList] = useState<SavedTemplate[] | null>(null);
  const [corrupt, setCorrupt] = useState(false);
  const [deleting, setDeleting] = useState<SavedTemplate | null>(null);

  useEffect(() => {
    const { templates, corrupt } = loadTemplates();
    setList(templates);
    setCorrupt(corrupt);
  }, []);

  function update(next: SavedTemplate[]) {
    saveTemplates(next);
    setList(next);
  }

  function open(t: SavedTemplate) {
    saveDraft(t.params); // the editor restores the draft on load
    router.push("/");
  }

  function duplicate(t: SavedTemplate) {
    const copy = { ...t, id: crypto.randomUUID(), name: `${t.name} (salinan)`, savedAt: new Date().toISOString() };
    const i = list!.indexOf(t);
    update([...list!.slice(0, i + 1), copy, ...list!.slice(i + 1)]);
  }

  return (
    <AppShell nav={nav} activeId="template" brandIcon={<Clapperboard size={17} />}>
      <PageHeader title="Template saya" subtitle={["Tersimpan di browser ini"]} />
      {corrupt && <Notice>Data template rusak dan diabaikan</Notice>}
      {list && list.length === 0 && (
        <EmptyState title="Belum ada template">Simpan pengaturan dari Editor lewat panel &quot;Simpan template&quot;.</EmptyState>
      )}
      {list && list.length > 0 && (
        <div className="grid gap-3 lg:grid-cols-2">
          {list.map((t) => (
            <ItemCard
              key={t.id}
              badge={<Badge tone={t.params.preset === "name-tag" ? "pending" : "positive"}>{PRESETS[t.params.preset].name}</Badge>}
              title={t.name}
              meta={[
                { term: "Teks", value: [t.params.label, ...t.params.lines].filter((s) => s.trim()).join(" · ") || "-" },
                { term: "Durasi", value: `${t.params.duration} s · ${t.params.fps} fps` },
                { term: "Font", value: FONTS[t.params.font].label },
                { term: "Disimpan", value: new Date(t.savedAt).toLocaleDateString("id-ID") },
              ]}
              actions={
                <>
                  <button type="button" className={button.primary} onClick={() => open(t)}>
                    <FolderOpen size={14} />
                    Buka
                  </button>
                  <button type="button" className={button.secondary} onClick={() => duplicate(t)}>
                    <Copy size={14} />
                    Duplikat
                  </button>
                  <button type="button" className={button.danger} onClick={() => setDeleting(t)}>
                    <Trash2 size={14} />
                    Hapus
                  </button>
                </>
              }
            />
          ))}
        </div>
      )}
      {deleting && (
        <ConfirmDialog
          title={`Hapus "${deleting.name}"?`}
          body="Template ini akan dihapus dari browser ini."
          confirmLabel="Hapus"
          icon={<Trash2 size={16} />}
          close={(ok) => {
            if (ok) update(list!.filter((t) => t.id !== deleting.id));
            setDeleting(null);
          }}
        />
      )}
    </AppShell>
  );
}
