"use client";

import { useEffect, useState } from "react";
import { FileArchive, Plus, Trash2, X } from "lucide-react";
import { track } from "../../lib/analytics";
import { applyRow, bulkColumns, isFilled, MAX_ROWS, MAX_TEXT, parseCells, pasteCells, type BulkRow } from "../../lib/mograph/bulk";
import { loadFont } from "../../lib/mograph/fonts";
import { PRESETS } from "../../lib/mograph/presets";
import type { CaptionParams } from "../../lib/mograph/types";
import { button } from "../../lib/ui";
import { ConfirmDialog, Notice } from "../feedback";

export const blankRows = (): BulkRow[] => [[], [], []];

const cellId = (row: number, column: number) => `bulk-${row}-${column}`;

/** Indexes of the rows whose text does not fit even at the smallest size the design allows. */
function useTooLong(params: CaptionParams, rows: BulkRow[]) {
  const [tooLong, setTooLong] = useState<number[]>([]);
  useEffect(() => {
    let live = true;
    loadFont(document.fonts, params.font)
      .catch(() => {}) // the render reports a font that fails to load
      .then(() => {
        if (!live) return;
        const ctx = document.createElement("canvas").getContext("2d")!;
        const { fit } = PRESETS[params.preset];
        setTooLong(rows.flatMap((row, i) => (isFilled(row) && fit(ctx, applyRow(params, row)).overflow ? [i] : [])));
      });
    return () => {
      live = false;
    };
  }, [params, rows]);
  return tooLong;
}

/** A small spreadsheet: one row of texts per clip. The row being edited shows in the preview. */
export function BulkForm({
  params,
  rows,
  onRows,
  active,
  onActive,
  disabled,
  onRender,
}: {
  /** The open template: look, position and timing for every clip. */
  params: CaptionParams;
  rows: BulkRow[];
  onRows: (rows: BulkRow[]) => void;
  /** Row shown in the preview. */
  active: number | null;
  onActive: (row: number | null) => void;
  disabled: boolean;
  onRender: (clips: CaptionParams[]) => void;
}) {
  const columns = bulkColumns(params.preset);
  const clips = rows.filter(isFilled);
  const tooLong = useTooLong(params, rows);
  const [cut, setCut] = useState(false);
  const [clearing, setClearing] = useState(false);

  // the preview goes back to the template's own text when this tab closes
  useEffect(() => () => onActive(null), [onActive]);

  function update(next: BulkRow[]) {
    setCut(next.length > MAX_ROWS);
    onRows(next.slice(0, MAX_ROWS));
  }

  function addRow(column = 0) {
    update([...rows, []]);
    requestAnimationFrame(() => document.getElementById(cellId(rows.length, column))?.focus());
  }

  return (
    <div className="space-y-4">
      <p className="text-[13px] leading-5 text-[#69737c]">
        One row is one clip. Type here, or copy rows from Excel or Google Sheets and paste them into the first cell. All
        clips share this template&apos;s style, layout and timing.
      </p>

      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-y-1.5 text-[13px]">
          <thead>
            <tr>
              <th className="w-6">
                <span className="sr-only">Clip</span>
              </th>
              {columns.map((c) => (
                <th key={c} scope="col" className="min-w-24 px-1 text-left text-xs font-medium uppercase tracking-[0.06em] text-[#2f373e]">
                  {c}
                </th>
              ))}
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                <th scope="row" className={`pr-1 text-right font-normal tabular-nums ${active === i ? "text-[#17171c]" : "text-[#8b959c]"}`}>
                  {i + 1}
                </th>
                {columns.map((c, j) => (
                  <td key={c} className="px-1">
                    <input
                      id={cellId(i, j)}
                      aria-label={`${c}, clip ${i + 1}`}
                      aria-invalid={tooLong.includes(i)}
                      autoComplete="off"
                      maxLength={MAX_TEXT}
                      value={row[j] ?? ""}
                      className="h-9 w-full min-w-0 rounded-lg border border-[#b4bcc3] bg-white px-2 outline-none focus:border-[#003c33] focus:ring-2 focus:ring-[#003c33]/20 aria-invalid:border-[#c98a2b] aria-invalid:bg-[#fffaf0]"
                      onFocus={() => onActive(i)}
                      onChange={(e) => update(pasteCells(rows, [[e.target.value]], i, j, columns.length))}
                      onPaste={(e) => {
                        const cells = parseCells(e.clipboardData.getData("text/plain"));
                        if (cells.length === 1 && cells[0].length === 1) return; // plain text: let the browser insert it
                        e.preventDefault();
                        update(pasteCells(rows, cells, i, j, columns.length));
                        track("bulk_pasted", { template: PRESETS[params.preset].name, rows: cells.length });
                      }}
                      onKeyDown={(e) => {
                        if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
                        if (i + 1 < rows.length) document.getElementById(cellId(i + 1, j))?.focus();
                        else if (rows.length < MAX_ROWS) addRow(j);
                      }}
                    />
                  </td>
                ))}
                <td>
                  <button
                    type="button"
                    aria-label={`Remove clip ${i + 1}`}
                    title="Remove row"
                    disabled={rows.length === 1}
                    onClick={() => {
                      onActive(null);
                      update(rows.toSpliced(i, 1));
                    }}
                    className="grid size-8 place-items-center rounded-lg text-[#69737c] hover:bg-[#f4f6f7] hover:text-[#17171c] disabled:opacity-30"
                  >
                    <X size={14} aria-hidden />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" className={button.secondary} disabled={rows.length >= MAX_ROWS} onClick={() => addRow()}>
          <Plus size={14} aria-hidden />
          Add row
        </button>
        <button type="button" className={button.secondary} disabled={clips.length === 0} onClick={() => setClearing(true)}>
          <Trash2 size={14} aria-hidden />
          Clear
        </button>
      </div>

      {cut && <Notice>Only the first {MAX_ROWS} rows were kept. Render them, then paste the rest.</Notice>}
      {tooLong.length > 0 && (
        <Notice>
          Text is too long in {tooLong.length === 1 ? "row" : "rows"} {tooLong.map((i) => i + 1).join(", ")}. It has already been shrunk as far
          as it can go.
        </Notice>
      )}

      <button
        type="button"
        className={`${button.controlPrimary} w-full`}
        disabled={disabled || clips.length === 0}
        onClick={() => onRender(clips.map((row) => applyRow(params, row)))}
      >
        <FileArchive size={15} aria-hidden />
        {clips.length === 0 ? "Render .zip" : `Render ${clips.length} ${clips.length === 1 ? "clip" : "clips"} to .zip`}
      </button>

      {clearing && (
        <ConfirmDialog
          title="Clear all rows?"
          body={`This removes the text of ${clips.length} ${clips.length === 1 ? "clip" : "clips"}.`}
          confirmLabel="Clear"
          icon={<Trash2 size={16} />}
          close={(ok) => {
            if (ok) {
              onActive(null);
              update(blankRows());
            }
            setClearing(false);
          }}
        />
      )}
    </div>
  );
}
