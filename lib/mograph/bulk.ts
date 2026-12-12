// Bulk rendering: one row of texts per clip; everything else comes from the open template.
import { PRESETS } from "./presets";
import type { CaptionParams, PresetId } from "./types";

/** One text per column of `bulkColumns`. Missing cells are empty. */
export type BulkRow = string[];

export const MAX_ROWS = 100;
export const MAX_TEXT = 120;

/** The design's text fields, in the order of the Text tab. */
export function bulkColumns(preset: PresetId): string[] {
  const { lines, label } = PRESETS[preset].fields;
  return label ? [...lines, label] : lines;
}

export const isFilled = (row: BulkRow) => row.some((cell) => cell?.trim());

export function applyRow(p: CaptionParams, row: BulkRow): CaptionParams {
  const { lines, label } = PRESETS[p.preset].fields;
  return { ...p, lines: lines.map((_, i) => (row[i] ?? "").trim()), label: label ? (row[lines.length] ?? "").trim() : p.label };
}

/** Cells copied from Excel, Google Sheets or Numbers: tabs between cells, line breaks between rows, quotes around cells that contain either. */
export function parseCells(text: string): string[][] {
  const rows: string[][] = [[]];
  // a quoted or a bare cell, then what ends it
  for (const [, quoted, bare, end] of text.replace(/\r\n?/g, "\n").replace(/\n$/, "").matchAll(/(?:"((?:[^"]|"")*)"(?=[\t\n]|$)|([^\t\n]*))(\t|\n|$)/g)) {
    const cell = quoted?.replaceAll('""', '"') ?? bare;
    rows.at(-1)!.push(cell.replace(/\s+/g, " ").trim().slice(0, MAX_TEXT));
    if (end === "\n") rows.push([]);
    if (end === "") break;
  }
  return rows;
}

/** Puts pasted cells into the table with their top-left corner at (row, column). Cells past the last column are dropped. */
export function pasteCells(rows: BulkRow[], cells: string[][], row: number, column: number, columns: number): BulkRow[] {
  const next = rows.map((r) => [...r]);
  cells.forEach((line, i) => {
    const target = (next[row + i] ??= []);
    line.slice(0, columns - column).forEach((cell, j) => (target[column + j] = cell));
  });
  // Array.from: a cell skipped to the left of the paste is undefined
  return next.map((r) => Array.from(r, (cell) => cell ?? ""));
}

/** Two clips with the same text would overwrite each other when the zip is opened: "a.mov", "a-2.mov". */
export function uniqueNames(names: string[]): string[] {
  const used = new Set<string>();
  return names.map((name) => {
    let free = name;
    for (let n = 2; used.has(free); n++) free = name.replace(/(\.\w+)?$/, `-${n}$1`);
    used.add(free);
    return free;
  });
}
