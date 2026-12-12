"use client";

import Link from "next/link";
import type { ComponentType, ReactNode } from "react";
import { APP_NAME, headingFont } from "../lib/ui";

export type NavItem = {
  id: string;
  label: string;
  href: string;
  icon: ComponentType<{ size?: number }>;
};

export const mainClass =
  "mx-auto min-w-0 space-y-5 px-5 pb-24 pt-6 sm:space-y-6 sm:px-7 sm:pb-8 sm:pt-6 lg:px-10 lg:pt-7";

/**
 * Page frame: centered white shell, header with pill navigation on desktop,
 * floating bottom navigation on mobile.
 */
export function AppShell({
  nav,
  activeId,
  brandIcon,
  brand = APP_NAME,
  headerRight,
  children,
}: {
  nav: readonly NavItem[];
  activeId: string;
  brandIcon: ReactNode;
  brand?: ReactNode;
  headerRight?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-white sm:bg-[#eef1f3] sm:p-4 lg:px-6 lg:py-5">
      <div className="mx-auto min-h-screen max-w-[1360px] overflow-clip bg-white sm:min-h-[calc(100vh-32px)] sm:rounded-[26px] sm:border sm:border-[#dfe4e7] sm:shadow-[0_18px_48px_rgba(20,34,45,0.07)]">
        <header className="border-b border-[#e8ebed] bg-white px-5 py-4 sm:px-7 lg:py-4">
          <div className="flex min-w-0 items-center justify-between gap-3">
            <Link
              href="/"
              className={`flex shrink-0 items-center gap-2.5 text-base font-medium tracking-[-0.02em] ${headingFont}`}
            >
              <span className="grid size-8 place-items-center rounded-xl bg-[#003c33] text-[#edfce9]">
                {brandIcon}
              </span>
              <span className="hidden min-[440px]:inline">{brand}</span>
            </Link>
            <nav
              aria-label="Main navigation"
              className="hidden min-w-0 items-center gap-1 overflow-x-auto rounded-full bg-[#f4f6f7] p-1 md:flex"
            >
              {nav.map(({ id, label, href, icon: Icon }) => (
                <Link
                  key={id}
                  href={href}
                  aria-current={activeId === id ? "page" : undefined}
                  className={
                    "flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3 py-2.5 text-[13px] transition-colors lg:px-4 " +
                    (activeId === id
                      ? "bg-[#17171c] text-white shadow-sm"
                      : "text-[#69737c] hover:text-[#17171c]")
                  }
                >
                  <Icon size={14} />
                  {label}
                </Link>
              ))}
            </nav>
            <div className="ml-auto flex min-w-0 items-center gap-3 md:ml-0">
              {headerRight}
            </div>
          </div>
        </header>
        <nav
          aria-label="Mobile navigation"
          className="fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[#d9e0e1] bg-white p-1.5 shadow-[0_10px_26px_rgba(20,34,45,0.18)] md:hidden"
        >
          {nav.map(({ id, label, href, icon: Icon }) => (
            <Link
              key={id}
              href={href}
              aria-label={label}
              title={label}
              aria-current={activeId === id ? "page" : undefined}
              className={
                "grid size-10 place-items-center rounded-full transition " +
                (activeId === id
                  ? "bg-[#17171c] text-white shadow-sm"
                  : "text-[#69737c] hover:bg-[#f4f6f7] hover:text-[#17171c]")
              }
            >
              <Icon size={18} />
            </Link>
          ))}
        </nav>
        <main className={mainClass}>{children}</main>
      </div>
    </div>
  );
}

/** Page heading with optional badge and subtitle parts (joined by "·"). */
export function PageHeader({
  title,
  badge,
  subtitle = [],
}: {
  title: string;
  badge?: ReactNode;
  subtitle?: ReactNode[];
}) {
  return (
    <div className="pb-1 sm:pb-2">
      <div className="flex items-center gap-2">
        <h1
          className={`text-[30px] font-medium tracking-[-0.045em] text-[#17171c] sm:text-[34px] ${headingFont}`}
        >
          {title}
        </h1>
        {badge}
      </div>
      {subtitle.length > 0 && (
        <p className="mt-2 break-words text-[15px] leading-6 text-[#69737c]">
          {subtitle.map((part, index) => (
            <span key={index}>
              {index > 0 && <span className="mx-2 text-[#c5cbd0]">·</span>}
              <span className={index === 0 ? "font-medium" : ""}>{part}</span>
            </span>
          ))}
        </p>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-[18px] border border-[#e1e5e8] bg-white p-6 text-[13px] leading-6 text-[#69737c] sm:p-8">
      <p className="text-base font-semibold tracking-[-0.02em] text-[#17171c]">
        {title}
      </p>
      <div className="mt-1">{children}</div>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
