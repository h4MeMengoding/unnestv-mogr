"use client";

import { Download } from "lucide-react";
import type { CaptionParams } from "../../lib/mograph/types";
import { button } from "../../lib/ui";

export function RenderPanel({ params, disabled, onRender }: { params: CaptionParams; disabled: boolean; onRender: () => void }) {
  return (
    <div className="space-y-4 p-4 sm:p-5">
      <p className="text-[13px] leading-5 text-[#69737c]">
        1920×1080 · {params.fps} fps · {params.duration} s · ProRes 4444 with alpha. Rendered on this device, nothing is
        uploaded.
      </p>
      <button type="button" className={button.controlPrimary} disabled={disabled} onClick={onRender}>
        <Download size={15} />
        Render .mov
      </button>
    </div>
  );
}
