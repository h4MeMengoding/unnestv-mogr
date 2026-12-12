// Shared class strings and formatters. Reuse these instead of writing variants.

/** Time zone used by chart axes, tables and the weekly timeline. */
export const TIME_ZONE = "Asia/Jakarta";

export const APP_NAME = "MOGR";

export const headingFont = "font-[Space_Grotesk,Inter,sans-serif]";

const compactButton =
  "inline-flex h-9 items-center justify-center gap-2 rounded-xl border px-3 text-[13px] font-medium transition disabled:cursor-not-allowed disabled:opacity-50";
const pillButton =
  "inline-flex items-center justify-center gap-2 rounded-full text-[13px] disabled:opacity-50";

export const button = {
  /** Large control button (toolbars, action rows). */
  control:
    "inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#d9d9dd] px-3 text-[13px] font-medium hover:bg-[#f6f7f7] disabled:cursor-not-allowed disabled:opacity-40",
  controlPrimary:
    "inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#003c33] bg-[#003c33] px-3 text-[13px] font-medium text-white hover:bg-[#004c40] disabled:cursor-not-allowed disabled:opacity-40",
  controlDanger:
    "inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#9b3434] bg-[#9b3434] px-4 text-[13px] font-medium text-white hover:bg-[#852d2d]",
  /** Compact buttons inside cards and dialogs. */
  secondary: `${compactButton} border-[#e1e5e8] bg-white text-[#17171c] hover:bg-[#f4f6f7]`,
  primary: `${compactButton} border-[#003c33] bg-[#003c33] text-white hover:bg-[#00544a]`,
  danger: `${compactButton} border-[#e5caca] bg-white text-[#9b2929] hover:bg-[#fff7f7]`,
  dangerSolid: `${compactButton} border-[#9b3434] bg-[#9b3434] text-white hover:bg-[#852d2d]`,
  /** Pill buttons (form footers). */
  pill: `${pillButton} border border-[#dfe4e7] px-4 py-2.5 text-[#69737c] hover:bg-[#f4f6f7]`,
  pillPrimary: `${pillButton} bg-[#003c33] px-5 py-2.5 text-white hover:bg-[#00544a]`,
  /** Dark submit button at the bottom of a settings page. */
  submit:
    "min-h-11 w-full rounded-xl bg-[#17171c] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#003c33] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto",
  /** Underlined "+ Add item" link button. */
  link: "inline-flex items-center gap-2 text-sm underline underline-offset-4 disabled:opacity-40",
  /** Round trash/remove button next to an input. */
  iconRemove:
    "grid size-11 shrink-0 place-items-center rounded-full border border-[#b4bcc3] text-[#4a535c] disabled:opacity-30",
} as const;

/** Template card in a grid. */
export const cardClass = "min-w-0 space-y-3 rounded-2xl border border-[#e1e5e8] bg-white p-3";

export const inputClass =
  "mt-2 w-full rounded-xl border border-[#b4bcc3] bg-white px-3 py-3 text-sm text-[#12161a] outline-none transition placeholder:text-[#6b747d] focus:border-[#003c33] focus:ring-2 focus:ring-[#003c33]/20 disabled:bg-[#eceff1] disabled:text-[#4a535c]";

export const labelClass =
  "block text-xs font-medium tracking-[0.06em] text-[#2f373e] uppercase";

export const selectClass =
  "h-11 rounded-xl border border-[#e1e5e8] bg-white px-3 text-sm text-[#17171c] disabled:opacity-40";

export function formatMetric(
  value: number | null | undefined,
  unit = "",
  digits = 0,
) {
  return value == null
    ? "-"
    : `${value.toLocaleString("en-US", { maximumFractionDigits: digits })}${unit ? " " + unit : ""}`;
}

export function formatTime(value: number | string, seconds = false) {
  return new Date(value).toLocaleTimeString("en-GB", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    ...(seconds ? { second: "2-digit" as const } : {}),
  });
}
