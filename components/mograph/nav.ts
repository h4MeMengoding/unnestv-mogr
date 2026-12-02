import { Bookmark, Clapperboard } from "lucide-react";
import type { NavItem } from "../app-shell";

export const nav: NavItem[] = [
  { id: "editor", label: "Editor", href: "/", icon: Clapperboard },
  { id: "template", label: "Template saya", href: "/template", icon: Bookmark },
];
