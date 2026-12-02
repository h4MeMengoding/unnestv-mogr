"use client";

import { useEffect, useRef, useState } from "react";
import { button, inputClass } from "../../lib/ui";

/** Modal that asks for a template name. Styled like the kit's ConfirmDialog, which has no input slot. */
export function NameDialog({ initial = "", close }: { initial?: string; close: (name: string | null) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(initial);
  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
      opener?.focus();
    };
  }, []);
  const ok = name.trim().length > 0;
  return (
    <dialog
      ref={ref}
      aria-labelledby="name-title"
      onCancel={(e) => {
        e.preventDefault();
        close(null);
      }}
      className="m-auto w-[min(calc(100vw-32px),384px)] rounded-2xl border border-[#dfe5e3] bg-white p-0 text-[#17171c] shadow-[0_18px_50px_rgba(16,35,31,0.2)] backdrop:bg-[#10231f]/35 backdrop:backdrop-blur-[2px]"
    >
      <form
        className="p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (ok) close(name.trim());
        }}
      >
        <h3 id="name-title" className="text-base font-semibold">
          Save as new template
        </h3>
        <input
          autoFocus
          aria-label="Template name"
          placeholder="Template name"
          maxLength={60}
          className={inputClass}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" className={button.secondary} onClick={() => close(null)}>
            Cancel
          </button>
          <button type="submit" className={button.primary} disabled={!ok}>
            Save
          </button>
        </div>
      </form>
    </dialog>
  );
}
