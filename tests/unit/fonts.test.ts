import { expect, test, vi } from "vitest";
import { FONTS, loadFont } from "@/lib/mograph/fonts";

function stubFontFace(load: () => Promise<unknown>) {
  const added: { family: string; weight: string }[] = [];
  vi.stubGlobal(
    "FontFace",
    class {
      family: string;
      weight: string;
      constructor(family: string, _src: string, d: { weight: string }) {
        this.family = family;
        this.weight = d.weight;
      }
      load = load;
    },
  );
  const set = { add: (f: { family: string; weight: string }) => added.push(f) } as unknown as FontFaceSet;
  return { set, added };
}

test("every font serves three same-origin weights under a private family name", () => {
  for (const f of Object.values(FONTS)) {
    expect(f.family.startsWith("UTV ")).toBe(true);
    expect(f.url(700)).toMatch(/^\/fonts\/[a-z-]+-latin-700-normal\.woff2$/);
  }
  expect(Object.keys(FONTS)).toHaveLength(7);
});

test("loadFont adds 400/600/700/800 faces once loaded", async () => {
  const { set, added } = stubFontFace(async () => undefined);
  await loadFont(set, "montserrat");
  expect(added.map((f) => f.weight)).toEqual(["400", "600", "700", "800"]);
  expect(added[0].family).toBe("UTV Montserrat");
});

test("loadFont rejects with the font label when a file fails to load", async () => {
  const { set, added } = stubFontFace(() => Promise.reject(new Error("404")));
  await expect(loadFont(set, "fira-sans")).rejects.toThrow("Font Fira Sans failed to load");
  expect(added).toHaveLength(0);
});

test("loadFont loads a font into a set only once, and retries after a failure", async () => {
  let calls = 0;
  let fail = true;
  const { set, added } = stubFontFace(async () => {
    calls++;
    if (fail) throw new Error("offline");
  });
  await expect(loadFont(set, "poppins")).rejects.toThrow();
  fail = false;
  await Promise.all([loadFont(set, "poppins"), loadFont(set, "poppins"), loadFont(set, "poppins")]);
  expect(calls).toBe(8); // 4 weights failed once, then 4 weights loaded once for all three calls
  expect(added).toHaveLength(4);
});
