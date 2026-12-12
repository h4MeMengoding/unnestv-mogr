import { Bookmark, Clapperboard, History, LayoutGrid } from "lucide-react";
import type { NavItem } from "../app-shell";

export const nav: NavItem[] = [
  { id: "templates", label: "Templates", href: "/", icon: LayoutGrid },
  { id: "my-templates", label: "My templates", href: "/my-templates", icon: Bookmark },
  { id: "history", label: "History", href: "/history", icon: History },
  { id: "editor", label: "Editor", href: "/editor", icon: Clapperboard },
];
