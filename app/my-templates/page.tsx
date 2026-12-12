"use client";

import { AppShell, PageHeader } from "../../components/app-shell";
import { BrandIcon, BrandWordmark } from "../../components/mograph/brand-icon";
import { nav } from "../../components/mograph/nav";
import { TemplateLibrary } from "../../components/mograph/template-library";

export default function MyTemplates() {
  return (
    <AppShell nav={nav} activeId="my-templates" brandIcon={<BrandIcon />} brand={<BrandWordmark />}>
      <PageHeader title="My templates" subtitle={["Templates you saved", "Kept in this browser"]} />
      <TemplateLibrary kind="saved" />
    </AppShell>
  );
}
