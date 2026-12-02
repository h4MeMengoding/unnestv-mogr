export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export const easeOutQuart = (p: number) => 1 - (1 - p) ** 4;

export const easeInOutCubic = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);

/** CSS-style cubic-bezier(x1, y1, x2, y2) timing function: solves x(u) = p, returns y(u). */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const x = (u: number) => ((ax * u + bx) * u + cx) * u;
  const dx = (u: number) => (3 * ax * u + 2 * bx) * u + cx;
  const y = (u: number) => ((ay * u + by) * u + cy) * u;
  return (p: number) => {
    if (p <= 0) return 0;
    if (p >= 1) return 1;
    let u = p;
    for (let i = 0; i < 8; i++) {
      const err = x(u) - p;
      if (Math.abs(err) < 1e-7) return y(u);
      const d = dx(u);
      if (Math.abs(d) < 1e-6) break;
      u -= err / d;
    }
    // Newton stalled: bisect
    let lo = 0, hi = 1;
    u = p;
    for (let i = 0; i < 30; i++) {
      if (x(u) < p) lo = u;
      else hi = u;
      u = (lo + hi) / 2;
    }
    return y(u);
  };
}

/** Long, soft deceleration (like After Effects' strong ease-out): fast start, very gentle landing. */
export const smoothOut = cubicBezier(0.16, 1, 0.3, 1);

/** Entrance progress that starts at `start` s and lasts `len` s, mirrored at the end so what enters first leaves last. */
export function inOut(t: number, d: number, start: number, len = 0.7) {
  const p = (x: number) => smoothOut(clamp01((x - start) / len));
  return p(t) * p(d - t);
}
