"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  CheckCircle2,
  CircleAlert,
  Info,
  TriangleAlert,
  X,
} from "lucide-react";
import { button } from "../lib/ui";

export type ToastKind = "success" | "error" | "info";
export type Toast = { id: string; kind: ToastKind; message: string };

/** Toast state: keeps the last 4, each dismissed after 6 s. */
export function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = (id: string) =>
    setToasts((current) => current.filter((toast) => toast.id !== id));
  function push(kind: ToastKind, message: string) {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setToasts((current) => [...current, { id, kind, message }].slice(-4));
    window.setTimeout(() => dismiss(id), 6000);
  }
  return { toasts, push, dismiss };
}

const toastStyles = {
  success: {
    Icon: CheckCircle2,
    tone: "border-[#b8d9c8] bg-[#f4fbf6] text-[#17623d]",
  },
  error: {
    Icon: CircleAlert,
    tone: "border-[#e5caca] bg-[#fff7f7] text-[#9b2929]",
  },
  info: { Icon: Info, tone: "border-[#d9e1ec] bg-[#f7faff] text-[#315579]" },
};

export function Toasts({
  toasts,
  dismiss,
}: {
  toasts: Toast[];
  dismiss: (id: string) => void;
}) {
  return (
    <div
      className="pointer-events-none fixed bottom-20 right-4 z-50 flex w-[min(92vw,380px)] flex-col gap-3 sm:bottom-6 sm:right-6"
      aria-live="polite"
      aria-label="Notifications"
    >
      {toasts.map((toast) => {
        const { Icon, tone } = toastStyles[toast.kind];
        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-[13px] shadow-[0_12px_30px_rgba(20,34,45,0.12)] ${tone}`}
          >
            <Icon size={17} className="mt-0.5 shrink-0" />
            <p className="min-w-0 flex-1 break-words leading-5">
              {toast.message}
            </p>
            <button
              aria-label="Dismiss notification"
              className="shrink-0 opacity-70 hover:opacity-100"
              onClick={() => dismiss(toast.id)}
            >
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

/** Native modal <dialog>: focus moves in, Escape cancels, focus returns. */
export function ConfirmDialog({
  title,
  body,
  confirmLabel,
  icon,
  close,
}: {
  title: string;
  body: string;
  confirmLabel: string;
  icon?: ReactNode;
  close: (ok: boolean) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    const opener =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    if (dialog && !dialog.open && typeof dialog.showModal === "function")
      dialog.showModal();
    cancelRef.current?.focus();
    return () => {
      if (dialog?.open) dialog.close();
      opener?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="confirm-title"
      aria-describedby="confirm-body"
      onCancel={(event) => {
        event.preventDefault();
        close(false);
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close(false);
      }}
      className="m-auto w-[min(calc(100vw-32px),384px)] rounded-2xl border border-[#dfe5e3] bg-white p-0 text-[#17171c] shadow-[0_18px_50px_rgba(16,35,31,0.2)] backdrop:bg-[#10231f]/35 backdrop:backdrop-blur-[2px]"
    >
      <div className="p-5">
        <div className="flex items-start gap-3">
          {icon && (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e7f4ef] text-[#006052]">
              {icon}
            </div>
          )}
          <div className="min-w-0">
            <h3
              id="confirm-title"
              className="break-words text-base font-semibold"
            >
              {title}
            </h3>
            <p
              id="confirm-body"
              className="mt-1 break-words text-sm leading-5 text-[#69737c]"
            >
              {body}
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={() => close(false)}
            className={button.secondary}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => close(true)}
            className={button.dangerSolid}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}

/** Inline warning line. */
export function Notice({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-xl border border-[#ecd9b8] bg-[#fffaf0] px-4 py-3 text-[13px] leading-5 text-[#7a5516]"
    >
      <TriangleAlert size={16} className="mt-0.5 shrink-0" />
      <p>{children}</p>
    </div>
  );
}

const bannerTones = {
  warning: "border-[#ecd9a8] bg-[#fff8e6] text-[#6b4e07]",
  success: "border-[#c8ddd5] bg-[#f1faf6] text-[#155b4d]",
  error: "border-[#e5caca] bg-[#fff7f7] text-[#9b2929]",
};

/** Page-level banner with title, text and optional action button. */
export function Banner({
  tone = "warning",
  title,
  children,
  action,
}: {
  tone?: keyof typeof bannerTones;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div
      role="status"
      className={`flex flex-col gap-3 rounded-xl border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between ${bannerTones[tone]}`}
    >
      <div className="min-w-0">
        <p className="font-medium">{title}</p>
        {children && (
          <p className="mt-0.5 break-words text-[13px] opacity-80">
            {children}
          </p>
        )}
      </div>
      {action && <div className="shrink-0 text-[#17171c]">{action}</div>}
    </div>
  );
}

export function StatusDot({
  online,
  label,
}: {
  online: boolean;
  label?: string;
}) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={
        "size-2 shrink-0 rounded-full " +
        (online
          ? "bg-[#1f9d55] shadow-[0_0_0_3px_rgba(31,157,85,0.15)]"
          : "bg-[#b7bec4]")
      }
    />
  );
}

const badgeTones = {
  pending: "bg-[#fff2e8] text-[#a54e2d]",
  positive: "bg-[#f0faf3] text-[#17623d]",
  neutral: "bg-[#f0f2f3] text-[#69737c]",
};

export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: keyof typeof badgeTones;
  children: ReactNode;
}) {
  return (
    <span
      className={`rounded-md px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.06em] ${badgeTones[tone]}`}
    >
      {children}
    </span>
  );
}
