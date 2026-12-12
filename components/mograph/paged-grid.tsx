"use client";

import { useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { button } from "../../lib/ui";

const ROWS = 3;
// Tailwind's sm and xl breakpoints, matching the grid classes below.
const SM = "(min-width: 40rem)";
const XL = "(min-width: 80rem)";

function subscribe(onChange: () => void) {
  const queries = [SM, XL].map((q) => matchMedia(q));
  queries.forEach((q) => q.addEventListener("change", onChange));
  return () => queries.forEach((q) => q.removeEventListener("change", onChange));
}
const columns = () => (matchMedia(XL).matches ? 3 : matchMedia(SM).matches ? 2 : 1);

/** Card grid that shows three rows at a time. `label` names the page controls for screen readers. */
export function PagedGrid({ label, children }: { label: string; children: ReactNode[] }) {
  const size = ROWS * useSyncExternalStore(subscribe, columns, () => 3);
  // First visible item, not the page number, so a resize keeps the same cards in view.
  const [first, setFirst] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const pages = Math.max(1, Math.ceil(children.length / size));
  const page = Math.min(Math.floor(first / size), pages - 1);

  function go(to: number) {
    setFirst(to * size);
    if (ref.current!.getBoundingClientRect().top < 0) ref.current!.scrollIntoView();
  }

  return (
    <div ref={ref} className="scroll-mt-14 space-y-4">
      {/* the server always sends nine cards: hide what will not fit in three rows until the real size is known */}
      <div className="grid gap-3 max-sm:[&>*:nth-child(n+4)]:hidden sm:max-xl:[&>*:nth-child(n+7)]:hidden sm:grid-cols-2 xl:grid-cols-3">
        {children.slice(page * size, (page + 1) * size)}
      </div>
      {pages > 1 && (
        <nav aria-label={label} className="flex items-center justify-center gap-3">
          <button type="button" className={button.secondary} disabled={page === 0} onClick={() => go(page - 1)}>
            <ChevronLeft size={14} aria-hidden />
            Previous
          </button>
          <span aria-live="polite" className="min-w-24 text-center text-[13px] tabular-nums text-[#69737c]">
            Page {page + 1} of {pages}
          </span>
          <button type="button" className={button.secondary} disabled={page === pages - 1} onClick={() => go(page + 1)}>
            Next
            <ChevronRight size={14} aria-hidden />
          </button>
        </nav>
      )}
    </div>
  );
}
