"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, SquarePlus } from "lucide-react";
import { AppShell, PageHeader } from "../../components/app-shell";
import { BrandIcon, BrandWordmark } from "../../components/mograph/brand-icon";
import { Banner, Toasts, useToasts } from "../../components/feedback";
import { Panel } from "../../components/panel";
import { NameDialog } from "../../components/mograph/name-dialog";
import { nav } from "../../components/mograph/nav";
import { PreviewCanvas } from "../../components/mograph/preview-canvas";
import { RenderPanel } from "../../components/mograph/render-panel";
import { SettingsForm } from "../../components/mograph/settings-form";
import { templateStore } from "../../lib/mograph/templates";
import { detectCapabilities, isChromium } from "../../lib/mograph/capability";
import { PRESETS } from "../../lib/mograph/presets";
import type { CaptionParams, PresetId } from "../../lib/mograph/types";
import { button } from "../../lib/ui";

const fallback = PRESETS["caption-berita"].defaults;

export default function Editor() {
  const router = useRouter();
  const [params, setParams] = useState<CaptionParams | null>(null);
  const [savedJson, setSavedJson] = useState("");
  const [template, setTemplate] = useState<{ id: string; name: string } | null>(null);
  const [overflow, setOverflow] = useState(false);
  const [warn, setWarn] = useState(false);
  const [naming, setNaming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [rendering, setRendering] = useState(false);
  const { toasts, push, dismiss } = useToasts();

  // read the URL once on load: ?template=<id> (saved) or ?design=<id> (built-in)
  useEffect(() => {
    setWarn(!detectCapabilities().ok || !isChromium());
    const q = new URLSearchParams(location.search);
    const id = q.get("template");
    const start = (p: CaptionParams) => {
      setParams(p);
      setSavedJson(JSON.stringify(p));
    };
    if (id) {
      templateStore
        .get(id)
        .then((t) => {
          setTemplate({ id: t.id, name: t.name });
          start(t.params);
        })
        .catch((e: Error) => {
          push("error", `Could not open the template: ${e.message}`);
          start(fallback);
        });
    } else {
      const design = q.get("design");
      start(design && Object.hasOwn(PRESETS, design) ? PRESETS[design as PresetId].defaults : fallback);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dirty = params !== null && JSON.stringify(params) !== savedJson;

  useEffect(() => {
    if (!dirty) return;
    const warnLeave = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warnLeave);
    return () => removeEventListener("beforeunload", warnLeave);
  }, [dirty]);

  const onFit = useCallback((o: boolean) => setOverflow(o), []);
  const onMove = useCallback((pos: { x: number; y: number }) => setParams((p) => p && { ...p, ...pos }), []);

  async function save() {
    if (!params) return;
    if (!template) return setNaming(true);
    setBusy(true);
    try {
      await templateStore.update(template.id, { params });
      setSavedJson(JSON.stringify(params));
      push("success", `Saved "${template.name}"`);
    } catch (e) {
      push("error", `Save failed: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  async function saveAsNew(name: string) {
    if (!params) return;
    setBusy(true);
    try {
      const t = await templateStore.create(name, params);
      setTemplate({ id: t.id, name: t.name });
      setSavedJson(JSON.stringify(params));
      router.replace(`/editor?template=${t.id}`);
      push("success", `Saved "${t.name}"`);
    } catch (e) {
      push("error", `Save failed: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  const design = PRESETS[(params ?? fallback).preset];
  return (
    <AppShell nav={nav} activeId="editor" brandIcon={<BrandIcon />} brand={<BrandWordmark />}>
      <Link href="/" className="inline-flex items-center gap-2 text-[13px] text-[#69737c] hover:text-[#17171c]">
        <ArrowLeft size={14} />
        All templates
      </Link>
      <PageHeader
        title={template?.name ?? design.name}
        subtitle={[template ? design.name : "New from built-in template", !template ? "Not saved" : dirty ? "Unsaved changes" : "Saved", "1920×1080"]}
      />
      {warn && (
        <Banner title="Rendering works best in desktop Chrome or Edge">
          This browser may render slowly or not at all. The preview still works.
        </Banner>
      )}
      {params && (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(340px,0.8fr)]">
          {/* preview stays in view while the settings column scrolls */}
          <div className="min-w-0 space-y-5 xl:sticky xl:top-4 xl:max-h-[calc(100vh-2rem)] xl:self-start xl:overflow-y-auto">
            <Panel title="Preview" meta={`${params.duration} s`}>
              <div className="p-4 sm:p-5">
                <PreviewCanvas params={params} onFit={onFit} onMove={onMove} paused={rendering} />
              </div>
            </Panel>
            <Panel title="Render">
              <RenderPanel params={params} toast={push} onRendering={setRendering} />
            </Panel>
          </div>
          <div className="min-w-0 space-y-5">
            <Panel title="Template">
              <div className="flex flex-wrap gap-2 p-4 sm:p-5">
                <button type="button" className={button.controlPrimary} disabled={busy || (!!template && !dirty)} onClick={save}>
                  <Save size={15} />
                  Save
                </button>
                <button type="button" className={button.control} disabled={busy} onClick={() => setNaming(true)}>
                  <SquarePlus size={15} />
                  Save as new
                </button>
              </div>
            </Panel>
            <Panel title="Settings">
              <div className="p-4 sm:p-5">
                <SettingsForm value={params} onChange={setParams} overflow={overflow} />
              </div>
            </Panel>
          </div>
        </div>
      )}
      {naming && (
        <NameDialog
          initial={template ? `${template.name} (copy)` : ""}
          close={(name) => {
            setNaming(false);
            if (name) saveAsNew(name);
          }}
        />
      )}
      <Toasts toasts={toasts} dismiss={dismiss} />
    </AppShell>
  );
}
