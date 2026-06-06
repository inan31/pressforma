// FillMorePanel — Stage 8.
// Presentational "আরো ভরতে পারেন" chips. Moved out of MultiJobTrayInterface
// so it can live in the Layout section's right column.

import { Sparkles } from "lucide-react";
import type { Preset } from "@/lib/tray/storage";

export interface FillSuggestion {
  preset: Preset;
  maxFits: number;
  maxPerSheet: number;
  sheetsUsed: number;
  /** Extra sheets the solver would actually add if this preset is clicked. 0 = fits in existing sheets. */
  addsSheets: number;
}

interface Props {
  fills: FillSuggestion[];
  onAdd: (presetId: string) => void;
  bn: boolean;
  hasAnyEmptySlot?: boolean;
}

export default function FillMorePanel({ fills, onAdd, bn, hasAnyEmptySlot = false }: Props) {
  if (fills.length === 0) {
    // Stage 9 — show muted hint instead of hiding entirely, so user
    // understands *why* no suggestion appears.
    const msg = !hasAnyEmptySlot
      ? bn
        ? "শিট প্রায় পূর্ণ — অতিরিক্ত জায়গা নেই।"
        : "Sheet is almost full — no extra space."
      : bn
        ? "ফাঁকা জায়গা আছে, কিন্তু কোনো প্রিসেট এত ছোট নয় যে বসবে। ছোট সাইজের পণ্য যোগ করুন।"
        : "Empty space exists, but no preset is small enough to fit. Add a smaller product.";
    return (
      <div className="rounded-xl border border-dashed border-border bg-muted/30 p-3">
        <h3 className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5 mb-1">
          <Sparkles className="h-3.5 w-3.5" />
          {bn ? "আরো ভরতে পারেন" : "You can also fit"}
        </h3>
        <p className="text-[11px] text-muted-foreground leading-relaxed">{msg}</p>
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-accent/40 bg-accent/5 p-3 space-y-2">
      <h3 className="text-[11px] font-semibold text-accent uppercase tracking-wider flex items-center gap-1.5">
        <Sparkles className="h-3.5 w-3.5" />
        {bn ? "আরো ভরতে পারেন" : "You can also fit"}
      </h3>
      <div className="grid grid-cols-1 gap-1.5">
        {fills.map((f) => {
          const name = bn ? f.preset.nameBn : f.preset.nameEn;
          const fitsExisting = f.addsSheets === 0;
          return (
            <button
              key={f.preset.id}
              type="button"
              onClick={() => onAdd(f.preset.id)}
              className="text-left rounded-md border border-border bg-background px-2.5 py-1.5 hover:border-accent hover:bg-accent/5 transition"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="min-w-0 flex-1 flex items-center gap-1.5">
                  <span className="text-base shrink-0">{f.preset.emoji}</span>
                  <span className="truncate text-xs font-medium">+ {name}</span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-xs font-semibold text-accent">
                    {f.maxFits} {bn ? "টি বসবে" : "fit"}
                  </span>
                  <span className="block text-[10px] text-muted-foreground font-mono">
                    {f.maxPerSheet}/{bn ? "শিট" : "sh"}
                  </span>
                </span>
              </div>
              <div className="mt-1">
                {fitsExisting ? (
                  <span className="inline-block rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[9px] font-semibold px-1.5 py-0.5">
                    {bn ? "শিট বাড়বে না" : "No extra sheet"}
                  </span>
                ) : (
                  <span className="inline-block rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[9px] font-semibold px-1.5 py-0.5">
                    {bn
                      ? `+${f.addsSheets} শিট লাগবে`
                      : `+${f.addsSheets} sheet${f.addsSheets > 1 ? "s" : ""}`}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
      <p className="text-[10px] text-muted-foreground leading-relaxed">
        {bn
          ? "সবুজ ব্যাজ = বর্তমান শিটেই বসে যাবে। হলুদ ব্যাজ = অতিরিক্ত শিট লাগবে।"
          : "Green = fits on current sheets. Amber = will need extra sheets."}
      </p>
    </div>
  );
}
