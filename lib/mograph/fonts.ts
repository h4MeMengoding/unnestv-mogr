import type { FontId, Weight } from "./types";

const WEIGHTS: Weight[] = [400, 600, 700];

const font = (pkg: string, label: string) => ({
  label,
  // Private family name so a system font with the same name is never picked instead.
  family: `UTV ${label}`,
  url: (w: Weight) => `/fonts/${pkg}-latin-${w}-normal.woff2`,
});

export const FONTS: Record<FontId, { label: string; family: string; url(w: Weight): string }> = {
  montserrat: font("montserrat", "Montserrat"),
  "fira-sans": font("fira-sans", "Fira Sans"),
  inter: font("inter", "Inter"),
  poppins: font("poppins", "Poppins"),
  roboto: font("roboto", "Roboto"),
  "open-sans": font("open-sans", "Open Sans"),
  "plus-jakarta-sans": font("plus-jakarta-sans", "Plus Jakarta Sans"),
};

/** Load all weights of a caption font into a document or worker FontFaceSet. */
export async function loadFont(set: FontFaceSet, id: FontId): Promise<void> {
  const f = FONTS[id];
  const faces = WEIGHTS.map((w) => new FontFace(f.family, `url(${f.url(w)})`, { weight: String(w) }));
  try {
    await Promise.all(faces.map((face) => face.load()));
  } catch {
    throw new Error(`Font ${f.label} failed to load`);
  }
  for (const face of faces) set.add(face);
}
