"use client";

import Link from "next/link";
import { Pin } from "lucide-react";
import { AppShell, PageHeader } from "../components/app-shell";
import { BrandIcon, BrandWordmark } from "../components/mograph/brand-icon";
import { Badge } from "../components/feedback";
import { DesignThumb } from "../components/mograph/design-thumb";
import { nav } from "../components/mograph/nav";
import { PagedGrid } from "../components/mograph/paged-grid";
import { PRESETS } from "../lib/mograph/presets";
import { button, cardClass } from "../lib/ui";

export default function Gallery() {
  return (
    <AppShell nav={nav} activeId="templates" brandIcon={<BrandIcon />} brand={<BrandWordmark />}>
      <PageHeader title="Templates" subtitle={["Pick a template to start", "1920×1080", "ProRes 4444 with alpha"]} />
      <PagedGrid label="Template pages">
        {Object.values(PRESETS)
          .toSorted((a, b) => Number(!!b.pinned) - Number(!!a.pinned))
          .map((d) => (
            <article key={d.id} className={cardClass}>
              <DesignThumb params={d.defaults} />
              <div className="px-1">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <p className="text-[15px] font-semibold tracking-[-0.02em]">{d.name}</p>
                  {d.pinned && (
                    <Badge>
                      <Pin size={11} aria-hidden className="mr-1 inline align-[-1px]" />
                      Pinned
                    </Badge>
                  )}
                </div>
              </div>
              <Link href={`/editor?design=${d.id}`} className={`${button.primary} w-full`}>
                Use template
              </Link>
            </article>
          ))}
      </PagedGrid>
    </AppShell>
  );
}
