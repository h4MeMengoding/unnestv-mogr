import { expect, test } from "vitest";
import { applyRow, bulkColumns, isFilled, parseCells, pasteCells, uniqueNames } from "@/lib/mograph/bulk";
import { PRESETS } from "@/lib/mograph/presets";
import { isCaptionParams } from "@/lib/mograph/validate";

test("columns follow the design's text fields", () => {
  expect(bulkColumns("lt-formal")).toEqual(["Name", "Title"]);
  expect(bulkColumns("pill-tag")).toEqual(["Text"]);
});

test("every design accepts a row, and keeps its look", () => {
  for (const { id, defaults } of Object.values(PRESETS)) {
    const p = applyRow(defaults, bulkColumns(id).map((c) => ` ${c} `));
    expect(isCaptionParams(p)).toBe(true);
    expect(p).toMatchObject({ lines: PRESETS[id].fields.lines, accent: defaults.accent, x: defaults.x });
    expect(p.label).toBe(PRESETS[id].fields.label ?? defaults.label);
    expect(isCaptionParams(applyRow(defaults, ["x"]))).toBe(true); // short row
  }
});

test("parseCells reads what spreadsheets copy", () => {
  expect(parseCells("Budi\tDosen\r\nSiti\tRektor\r\n")).toEqual([["Budi", "Dosen"], ["Siti", "Rektor"]]);
  expect(parseCells('"two\nlines"\t"say ""hi"""\n\tb')).toEqual([["two lines", 'say "hi"'], ["", "b"]]);
  expect(parseCells('"Bung" Tomo\tx')).toEqual([['"Bung" Tomo', "x"]]);
  expect(parseCells("one")).toEqual([["one"]]);
  expect(parseCells("a\t")).toEqual([["a", ""]]);
  expect(parseCells("x".repeat(500))[0][0]).toHaveLength(120);
});

test("pasting fills down and right, adds rows and ignores extra columns", () => {
  expect(pasteCells([["a", "b"], [], ["keep", "c"]], [["1", "2", "3"], ["4", "5", "6"]], 0, 1, 2)).toEqual([["a", "1"], ["", "4"], ["keep", "c"]]);
  expect(pasteCells([[]], [["1"], ["2"]], 0, 0, 2)).toEqual([["1"], ["2"]]);
  expect(isFilled(["", " "])).toBe(false);
});

test("names inside the zip never repeat", () => {
  expect(uniqueNames(["a.mov", "a.mov", "a-2.mov", "b.mov"])).toEqual(["a.mov", "a-2.mov", "a-2-2.mov", "b.mov"]);
});
