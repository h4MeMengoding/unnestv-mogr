// Ready-made colour pairs for the editor. Picking one sets accent and background; both stay editable.
// UNNES colours are taken from unnes.ac.id's own CSS.
export const UNNES = { navy: "#002C55", gold: "#F7CA17", blue: "#005CB1" } as const;

export interface Palette {
  id: string;
  name: string;
  accent: string;
  background: string;
}

// `name` is not shown; it is the swatch's accessible name and tooltip.
export const PALETTES: Palette[] = [
  { id: "unnes", name: "UNNES", accent: UNNES.gold, background: UNNES.navy },
  { id: "unnes-white", name: "UNNES White", accent: "#FFFFFF", background: UNNES.navy },
  { id: "unnes-blue", name: "UNNES Blue", accent: UNNES.gold, background: UNNES.blue },
  { id: "unnes-blue-white", name: "UNNES Blue White", accent: "#FFFFFF", background: UNNES.blue },
  // the colours of the UNNES TV lower third that Name & Title was matched to
  { id: "unnes-tv", name: "UNNES TV", accent: "#FEFEFE", background: "#0A3473" },
  { id: "unnes-midnight", name: "UNNES Midnight", accent: UNNES.gold, background: "#00162F" },
  { id: "news-red", name: "News Red", accent: "#D7262E", background: "#111827" },
  { id: "maroon-gold", name: "Maroon Gold", accent: UNNES.gold, background: "#7F1D1D" },
  { id: "orange", name: "Orange", accent: "#F97316", background: "#1C1917" },
  { id: "amber", name: "Amber", accent: "#FBBF24", background: "#451A03" },
  { id: "lime", name: "Lime", accent: "#A3E635", background: "#1A2E05" },
  { id: "emerald", name: "Emerald", accent: "#34D399", background: "#064E3B" },
  { id: "teal", name: "Teal", accent: "#2DD4BF", background: "#134E4A" },
  { id: "sky", name: "Sky", accent: "#38BDF8", background: "#0C4A6E" },
  { id: "violet", name: "Violet", accent: "#A78BFA", background: "#2E1065" },
  { id: "rose", name: "Rose", accent: "#FB7185", background: "#4C0519" },
  { id: "slate", name: "Slate", accent: "#CBD5E1", background: "#1E293B" },
  { id: "mono", name: "Mono", accent: "#FFFFFF", background: "#111111" },
];

/** The palette whose colours the params use exactly (case-insensitive), if any. */
export const paletteOf = (p: { accent: string; background: string }) =>
  PALETTES.find((x) => x.accent.toLowerCase() === p.accent.toLowerCase() && x.background.toLowerCase() === p.background.toLowerCase());
