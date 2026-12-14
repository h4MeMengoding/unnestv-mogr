"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, SquarePlus } from "lucide-react";
import { AppShell, PageHeader } from "../../components/app-shell";
import { BrandIcon, BrandWordmark } from "../../components/mograph/brand-icon";
import { Banner, Toasts, useToasts } from "../../components/feedback";
import { Panel } from "../../components/panel";
import { BulkForm, blankRows } from "../../components/mograph/bulk-form";
import { NameDialog } from "../../components/mograph/name-dialog";
import { nav } from "../../components/mograph/nav";
import { PreviewCanvas } from "../../components/mograph/preview-canvas";
import { RenderPanel } from "../../components/mograph/render-panel";
import { SettingsForm } from "../../components/mograph/settings-form";
import { useRender } from "../../components/mograph/use-render";
import { track } from "../../lib/analytics";
import { applyRow, isFilled, type BulkRow } from "../../lib/mograph/bulk";
import { historyStore, recordRender, templateStore } from "../../lib/mograph/templates";
import { zipFileName } from "../../lib/mograph/render/ffmpeg-args";
import { detectCapabilities, isChromium } from "../../lib/mograph/capability";
import { PRESETS } from "../../lib/mograph/presets";
import type { CaptionParams, PresetId } from "../../lib/mograph/types";
import { button } from "../../lib/ui";

const fallback = PRESETS["caption-berita"].defaults;
/** Fills the page until the URL has been read; the "skeleton" class hides its values. Two text fields, like most designs. */
const placeholder = PRESETS["lt-formal"].defaults;

export default function Editor() {
  const router = useRouter();
  const [params, setParams] = useState<CaptionParams>(placeholder);
  const [loading, setLoading] = useState(true);
  const [savedJson, setSavedJson] = useState("");
  const [template, setTemplate] = useState<{ id: string; name: string } | null>(null);
  const [fromHistory, setFromHistory] = useState(false);
  const [overflow, setOverflow] = useState(false);
  const [warn, setWarn] = useState(false);
  const [naming, setNaming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState<BulkRow[]>(blankRows);
  const [renderedRows, setRenderedRows] = useState<BulkRow[] | null>(null);
  const [activeRow, setActiveRow] = useState<number | null>(null);
  const { toasts, push, dismiss } = useToasts();
  const { render, rendering, screen } = useRender(push, remember);

  // read the URL once on load: ?template=<id> (saved), ?history=<id> (rendered before) or ?design=<id> (built-in)
  // before paint, so opening a design from the gallery does not flash the skeleton
  useLayoutEffect(() => {
    setWarn(!detectCapabilities().ok || !isChromium());
    const q = new URLSearchParams(location.search);
    const id = q.get("template");
    const past = q.get("history");
    const start = (p: CaptionParams) => {
      setParams(p);
      setSavedJson(JSON.stringify(p));
      setLoading(false);
    };
    if (id || past) {
      (id ? templateStore.get(id) : historyStore.get(past!))
        .then((t) => {
          // a history entry opens as a new, unsaved template, so the entry itself never changes
          if (id) setTemplate({ id: t.id, name: t.name });
          else setFromHistory(true);
          start(t.params);
          track("template_opened", { template: PRESETS[t.params.preset].name, source: id ? "saved" : "history" });
        })
        .catch((e: Error) => {
          push("error", `Could not open the template: ${e.message}`);
          start(fallback);
        });
    } else {
      const design = q.get("design");
      const picked = design && Object.hasOwn(PRESETS, design) ? PRESETS[design as PresetId] : null;
      start(picked?.defaults ?? fallback);
      if (picked) track("template_opened", { template: picked.name, source: "built-in" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dirty = !loading && JSON.stringify(params) !== savedJson;

  const unsaved = dirty || (rows !== renderedRows && rows.some(isFilled));

  useEffect(() => {
    if (!unsaved) return;
    const warnLeave = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warnLeave);
    return () => removeEventListener("beforeunload", warnLeave);
  }, [unsaved]);

  const onFit = useCallback((o: boolean) => setOverflow(o), []);
  const onMove = useCallback((pos: { x: number; y: number }) => setParams((p) => ({ ...p, ...pos })), []);

  async function remember(clips: CaptionParams[]) {
    try {
      for (const p of clips) await recordRender(p);
    } catch (e) {
      push("error", `Could not add this render to History: ${(e as Error).message}`);
    }
  }

  async function save() {
    if (!template) return setNaming(true);
    setBusy(true);
    try {
      await templateStore.update(template.id, { params });
      setSavedJson(JSON.stringify(params));
      track("template_saved", { template: design.name, as: "update" });
      push("success", `Saved "${template.name}"`);
    } catch (e) {
      push("error", `Save failed: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  async function saveAsNew(name: string) {
    setBusy(true);
    try {
      const t = await templateStore.create(name, params);
      setTemplate({ id: t.id, name: t.name });
      setSavedJson(JSON.stringify(params));
      router.replace(`/editor?template=${t.id}`);
      track("template_saved", { template: design.name, as: "new" });
      push("success", `Saved "${t.name}"`);
    } catch (e) {
      push("error", `Save failed: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  const design = PRESETS[params.preset];
  // the bulk row being edited, or the template itself
  const row = activeRow === null ? undefined : rows[activeRow];
  const shown = row && isFilled(row) ? applyRow(params, row) : params;
  const skeleton = { className: loading ? "skeleton" : "", inert: loading, "aria-hidden": loading };
  return (
    <AppShell nav={nav} activeId="editor" brandIcon={<BrandIcon />} brand={<BrandWordmark />}>
      <Link href="/" className="inline-flex items-center gap-2 text-[13px] text-[#69737c] hover:text-[#17171c]">
        <ArrowLeft size={14} />
        All templates
      </Link>
      {loading && (
        <p role="status" className="sr-only">
          Loading template
        </p>
      )}
      <div {...skeleton}>
        <PageHeader
          title={template?.name ?? design.name}
          subtitle={[template ? design.name : fromHistory ? "From history" : "New from built-in template", !template ? "Not saved" : dirty ? "Unsaved changes" : "Saved", "1920×1080"]}
        />
      </div>
      {warn && (
        <Banner title="Rendering works best in desktop Chrome or Edge">
          This browser may render slowly or not at all. The preview still works.
        </Banner>
      )}
      <div {...skeleton}>
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(340px,0.8fr)]">
          {/* preview stays in view while the settings column scrolls */}
          <div className="min-w-0 space-y-5 xl:sticky xl:top-4 xl:max-h-[calc(100vh-2rem)] xl:self-start xl:overflow-y-auto">
            <Panel title="Preview" meta={`${params.duration} s`}>
              <div className="p-4 sm:p-5">
                <PreviewCanvas params={shown} onFit={onFit} onMove={onMove} paused={rendering} />
              </div>
            </Panel>
            <Panel title="Render">
              <RenderPanel params={params} disabled={rendering} onRender={() => render([shown])} />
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
                <SettingsForm
                  value={params}
                  onChange={setParams}
                  overflow={overflow}
                  bulk={
                    <BulkForm
                      params={params}
                      rows={rows}
                      onRows={setRows}
                      active={activeRow}
                      onActive={setActiveRow}
                      disabled={rendering}
                      onRender={async (clips) => {
                        if (await render(clips, zipFileName(template?.name ?? design.name))) setRenderedRows(rows);
                      }}
                    />
                  }
                />
              </div>
            </Panel>
          </div>
        </div>
      </div>
      {screen}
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
