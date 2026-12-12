import type { CSSProperties } from "react";
import { APP_NAME } from "../../lib/ui";

/** Brand mark: a tiny lower third that animates in, holds and leaves, on a loop (styles in globals.css). The favicon copies it in lib/brand-frames.ts. */
export function BrandIcon() {
  return (
    <svg className="brand-icon" width={20} height={20} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <rect className="brand-icon-bar" x="2" y="4" width="3" height="12" rx="1.5" />
      <rect className="brand-icon-line" x="7" y="5" width="11" height="4" rx="1.5" />
      <rect className="brand-icon-line brand-icon-line-2" x="7" y="11" width="7" height="4" rx="1.5" />
    </svg>
  );
}

// MOGR as single strokes, in drawing order: an arched M, a ring, an open G and an R.
// Stems run past the baseline, where the viewBox cuts them flat.
const LETTERS = [
  "M5 30V11.5a6 6 0 0 1 12 0V23V11.5a6 6 0 0 1 12 0V30",
  "M48 5.5a10.75 10.75 0 1 1-.01 0a10.75 10.75 0 0 1 1.5.1",
  "M85.9 8A10.75 10.75 0 1 0 89.75 16.25",
  "M99 30V5.5h8a6.25 6.25 0 0 1 0 12.5H101.5L112 32",
];

/**
 * The app name drawn like an After Effects "trim paths" title: a gold line runs ahead, the letter follows it.
 * The O holds a play button and the G's bar is a small lower third. Loops, or draws once in light colours with
 * the class "brand-once" (styles in globals.css).
 */
export function BrandWordmark({ className = "" }: { className?: string }) {
  return (
    <svg className={className} width={94} height={22} viewBox="2.5 3 113.5 26.5" role="img" aria-label={APP_NAME}>
      {LETTERS.map((d, i) => (
        <g key={i} style={{ "--delay": `${i * 0.35}s` } as CSSProperties}>
          <path className="brand-lead" d={d} pathLength={1} />
          <path className="brand-ink" d={d} pathLength={1} />
        </g>
      ))}
      <path className="brand-play" d="M45 11.6v9.3l7.6-4.65z" style={{ "--delay": "0.9s" } as CSSProperties} />
      <path className="brand-lead" d="M80 16.25H92.25" pathLength={1} style={{ "--delay": "1.2s" } as CSSProperties} />
    </svg>
  );
}
