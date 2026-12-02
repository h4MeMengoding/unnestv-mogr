export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export const easeOutQuart = (p: number) => 1 - (1 - p) ** 4;

export const easeInOutCubic = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
