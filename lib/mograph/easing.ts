export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export const easeOutQuart = (p: number) => 1 - (1 - p) ** 4;

export const easeInOutCubic = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);

/** Entrance progress that starts at `start` s and lasts `len` s, mirrored at the end so what enters first leaves last. */
export function inOut(t: number, d: number, start: number, len = 0.5) {
  const p = (x: number) => easeOutQuart(clamp01((x - start) / len));
  return p(t) * p(d - t);
}
