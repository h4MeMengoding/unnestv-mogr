"use client";

import { useCallback, useEffect, useState } from "react";
import { BookmarkPlus, Clapperboard } from "lucide-react";
import { AppShell, PageHeader } from "../components/app-shell";
import { Banner, Toasts, useToasts } from "../components/feedback";
import { Panel } from "../components/panel";
import { nav } from "../components/mograph/nav";
import { PreviewCanvas } from "../components/mograph/preview-canvas";
import { RenderPanel } from "../components/mograph/render-panel";
import { SettingsForm } from "../components/mograph/settings-form";
import { detectCapabilities, isChromium } from "../lib/mograph/capability";
import { PRESETS } from "../lib/mograph/presets";
import { loadDraft, loadTemplates, saveDraft, saveTemplates } from "../lib/mograph/storage";
import type { CaptionParams } from "../lib/mograph/types";
import { button, inputClass } from "../lib/ui";

export default function Page() {
  const [params, setParams] = useState<CaptionParams>(PRESETS["caption-berita"].defaults);
  const [hydrated, setHydrated] = useState(false);
  const [overflow, setOverflow] = useState(false);
  const [warn, setWarn] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const { toasts, push, dismiss } = useToasts();

  useEffect(() => {
    const draft = loadDraft();
    if (draft) setParams(draft);
    setHydrated(true);
    setWarn(!detectCapabilities().ok || !isChromium());
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const id = setTimeout(() => saveDraft(params), 500);
    return () => clearTimeout(id);
  }, [params, hydrated]);

  const onFit = useCallback((o: boolean) => setOverflow(o), []);

  function saveTemplate() {
    const name = templateName.trim();
    if (!name) return;
    const { templates } = loadTemplates();
    saveTemplates([...templates, { id: crypto.randomUUID(), name, savedAt: new Date().toISOString(), params }]);
    setTemplateName("");
    push("success", `Template "${name}" disimpan`);
  }

  return (
    <AppShell nav={nav} activeId="editor" brandIcon={<Clapperboard size={17} />}>
      <PageHeader title="Editor" subtitle={[PRESETS[params.preset].name, "1920×1080", "ProRes 4444"]} />
      {warn && (
        <Banner title="Render paling lancar di Chrome/Edge desktop">
          Browser ini mungkin lebih lambat atau tidak bisa merender. Preview tetap bisa dipakai.
        </Banner>
      )}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(340px,0.8fr)]">
        <div className="min-w-0 space-y-5">
          <Panel title="Preview" meta={`${params.duration} s`}>
            <div className="p-4 sm:p-5">
              <PreviewCanvas params={params} onFit={onFit} />
            </div>
          </Panel>
          <Panel title="Render">
            <RenderPanel params={params} toast={push} />
          </Panel>
        </div>
        <div className="min-w-0 space-y-5">
          <Panel title="Pengaturan">
            <div className="p-4 sm:p-5">
              <SettingsForm value={params} onChange={setParams} overflow={overflow} />
            </div>
          </Panel>
          <Panel title="Simpan template">
            <form
              className="flex items-end gap-2 p-4 sm:p-5"
              onSubmit={(e) => {
                e.preventDefault();
                saveTemplate();
              }}
            >
              <input
                aria-label="Judul template"
                placeholder="Judul template"
                className={`${inputClass.replace("mt-2 ", "")} min-w-0 flex-1`}
                value={templateName}
                maxLength={60}
                onChange={(e) => setTemplateName(e.target.value)}
              />
              <button type="submit" className={button.control} disabled={!templateName.trim()}>
                <BookmarkPlus size={15} />
                Simpan template
              </button>
            </form>
          </Panel>
        </div>
      </div>
      <Toasts toasts={toasts} dismiss={dismiss} />
    </AppShell>
  );
}
