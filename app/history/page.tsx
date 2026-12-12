"use client";

import { AppShell, PageHeader } from "../../components/app-shell";
import { BrandIcon, BrandWordmark } from "../../components/mograph/brand-icon";
import { nav } from "../../components/mograph/nav";
import { TemplateLibrary } from "../../components/mograph/template-library";

export default function HistoryPage() {
  return (
    <AppShell nav={nav} activeId="history" brandIcon={<BrandIcon />} brand={<BrandWordmark />}>
      <PageHeader title="History" subtitle={["Every clip you rendered", "Kept in this browser"]} />
      <TemplateLibrary kind="history" />
    </AppShell>
  );
}
