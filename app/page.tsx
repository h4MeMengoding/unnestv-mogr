"use client";

import { Clapperboard } from "lucide-react";
import { AppShell, PageHeader } from "../components/app-shell";
import { nav } from "../components/mograph/nav";

export default function Page() {
  return (
    <AppShell nav={nav} activeId="editor" brandIcon={<Clapperboard size={17} />}>
      <PageHeader title="Editor" subtitle={["Caption", "ProRes 4444"]} />
    </AppShell>
  );
}
