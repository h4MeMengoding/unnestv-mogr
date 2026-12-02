"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown, Monitor, Settings2 } from "lucide-react";
import { StatusDot } from "./feedback";

export type PickerItem = {
  id: string;
  label: string;
  online: boolean;
  detail?: string;
};

/** Header dropdown to switch the active item (device, project, workspace). */
export function Picker({
  title,
  items,
  selectedId,
  select,
  manageHref,
  manageLabel = "Manage",
  pending = 0,
}: {
  title: string;
  items: readonly PickerItem[];
  selectedId: string | null;
  select: (id: string) => void;
  manageHref?: string;
  manageLabel?: string;
  pending?: number;
}) {
  const selected = items.find((item) => item.id === selectedId);
  const online = items.filter((item) => item.online).length;
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function openMenu() {
    setActiveIndex(
      Math.max(
        0,
        items.findIndex((item) => item.id === selectedId),
      ),
    );
    setOpen(true);
  }

  function choose(id: string) {
    if (id !== selectedId) select(id);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function onKeyDown(event: KeyboardEvent) {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        openMenu();
      }
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % items.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => (index - 1 + items.length) % items.length);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const item = items[activeIndex];
      if (item) choose(item.id);
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  }

  return (
    <div className="flex min-w-0 items-center gap-2">
      {items.length > 0 && (
        <div ref={rootRef} className="relative min-w-0">
          <button
            ref={triggerRef}
            type="button"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            aria-activedescendant={
              open && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined
            }
            onClick={() => (open ? setOpen(false) : openMenu())}
            onKeyDown={onKeyDown}
            className={
              "flex min-w-0 items-center gap-2 rounded-full border bg-white py-1.5 pl-3 pr-2.5 text-[13px] text-[#17171c] outline-none transition-colors hover:border-[#b4bcc3] focus-visible:border-[#003c33] " +
              (open ? "border-[#003c33]" : "border-[#dfe4e7]")
            }
          >
            <StatusDot
              online={Boolean(selected?.online)}
              label={selected?.online ? "Online" : "Offline"}
            />
            <span className="sr-only">{title}: </span>
            <span className="min-w-0 max-w-40 truncate font-medium sm:max-w-56">
              {selected?.label ?? "Select"}
            </span>
            <ChevronDown
              size={14}
              className={
                "shrink-0 text-[#69737c] transition-transform " +
                (open ? "rotate-180" : "")
              }
            />
          </button>
          {open && (
            <div className="absolute right-0 top-full z-50 mt-2">
              <div className="w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[#dfe4e7] bg-white text-[13px] shadow-[0_12px_32px_-12px_rgba(23,23,28,0.25)]">
                <div className="flex items-center justify-between border-b border-[#eef1f3] px-3 py-2 text-[11px] uppercase tracking-wide text-[#69737c]">
                  <span>{title}</span>
                  <span>
                    {online}/{items.length} online
                  </span>
                </div>
                <ul
                  id={listId}
                  role="listbox"
                  aria-label={title}
                  className="max-h-72 overflow-y-auto p-1"
                >
                  {items.map((item, index) => {
                    const active = item.id === selectedId;
                    return (
                      <li
                        key={item.id}
                        id={`${listId}-${index}`}
                        role="option"
                        aria-selected={active}
                        onClick={() => choose(item.id)}
                        className={
                          "flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 " +
                          (index === activeIndex ? "bg-[#f2f5f4] " : "") +
                          (active ? "text-[#003c33]" : "text-[#17171c]") +
                          " hover:bg-[#f2f5f4]"
                        }
                      >
                        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#f2f5f4] text-[#4a535c]">
                          <Monitor size={15} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">
                            {item.label}
                          </span>
                          <span className="flex items-center gap-1.5 text-[11px] text-[#69737c]">
                            <StatusDot online={item.online} />
                            {item.online ? "Online" : "Offline"}
                            {item.detail && (
                              <span className="truncate">· {item.detail}</span>
                            )}
                          </span>
                        </span>
                        {active && (
                          <Check
                            size={15}
                            className="shrink-0 text-[#003c33]"
                          />
                        )}
                      </li>
                    );
                  })}
                </ul>
                {manageHref && (
                  <Link
                    href={manageHref}
                    className="flex items-center gap-2 border-t border-[#eef1f3] px-3 py-2.5 text-[12px] text-[#4a535c] hover:bg-[#f8faf9] hover:text-[#17171c]"
                  >
                    <Settings2 size={14} />
                    {manageLabel}
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      )}
      {pending > 0 && (
        <span className="shrink-0 whitespace-nowrap rounded-full bg-[#fff2e8] px-2.5 py-1.5 text-[11px] font-medium text-[#a54e2d]">
          {pending} pending
        </span>
      )}
    </div>
  );
}
