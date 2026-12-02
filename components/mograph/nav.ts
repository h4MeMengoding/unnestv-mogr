import { Clapperboard, LayoutGrid } from "lucide-react";
import type { NavItem } from "../app-shell";

export const nav: NavItem[] = [
  { id: "templates", label: "Templates", href: "/", icon: LayoutGrid },
  { id: "editor", label: "Editor", href: "/editor", icon: Clapperboard },
];
