import type { ReactNode } from "react";
import { APP_NAME, headingFont } from "../lib/ui";

/** Full-screen centered card for sign-in, access denied and setup pages. */
export function CenteredCard({
  title,
  description,
  brandIcon,
  brand = APP_NAME,
  tone = "default",
  wide = false,
  children,
}: {
  title: string;
  description: string;
  brandIcon?: ReactNode;
  brand?: string;
  tone?: "default" | "error";
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <main className="grid min-h-screen place-items-center bg-[#eef1f3] px-5 py-10">
      <section
        className={`w-full rounded-[26px] border bg-white p-7 shadow-[0_18px_48px_rgba(20,34,45,0.08)] sm:p-9 ${wide ? "max-w-[640px]" : "max-w-[420px]"} ${tone === "error" ? "border-[#e5caca] text-center" : "border-[#dfe4e7]"}`}
      >
        {brandIcon && (
          <div className="mb-8 flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-[#003c33] text-lg text-[#edfce9]">
              {brandIcon}
            </span>
            <span className={`text-lg font-medium ${headingFont}`}>
              {brand}
            </span>
          </div>
        )}
        <h1
          className={`text-3xl font-medium tracking-[-0.04em] ${headingFont}`}
        >
          {title}
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#69737c]">{description}</p>
        <div className="mt-7">{children}</div>
      </section>
    </main>
  );
}

/** Dark full-width sign-in button. */
export function ProviderButton({
  mark,
  children,
  onClick,
  disabled,
}: {
  mark: string;
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#17171c] px-4 py-3 text-sm font-medium text-white transition hover:bg-[#2d2d34] disabled:cursor-wait disabled:opacity-60"
    >
      <span className="grid size-6 place-items-center rounded-full bg-white text-sm font-bold text-[#4285f4]">
        {mark}
      </span>
      {children}
    </button>
  );
}
