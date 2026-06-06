// FillMorePanel — Stage 8/9.
// Only suggests presets that fit WITHOUT adding extra sheets.
// Empty state shows an info popover explaining why no suggestion is shown.

import { Sparkles, Info } from "lucide-react";
import type { Preset } from "@/lib/tray/storage";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export interface FillSuggestion {
  preset: Preset;
  maxFits: number;
  maxPerSheet: number;
  sheetsUsed: number;
  /** Always 0 — suggestions that need extra sheets are filtered out. Kept for type stability. */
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
    return (
      <div className="rounded-xl border border-dashed border-border bg-muted/30 p-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" />
            {bn ? "আরো ভরতে পারেন" : "You can also fit"}
          </h3>
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="grid h-5 w-5 place-items-center rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/60 transition"
                aria-label={bn ? "কেন খালি?" : "Why empty?"}
                title={bn ? "কেন খালি?" : "Why empty?"}
              >
                <Info className="h-3.5 w-3.5" />
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-72 text-[11px] leading-relaxed">
              <p className="font-semibold text-foreground mb-1.5">
                {bn ? "কেন এখন কিছু দেখাচ্ছে না?" : "Why nothing is shown?"}
              </p>
              <ul className="space-y-1 text-muted-foreground list-disc pl-4">
                {!hasAnyEmptySlot ? (
                  <li>
                    {bn
                      ? "শিট প্রায় পূর্ণ — অতিরিক্ত জায়গা নেই।"
                      : "Sheet is almost full — no spare area."}
                  </li>
                ) : (
                  <>
                    <li>
                      {bn
                        ? "ফাঁকা জায়গা আছে, কিন্তু কোনো প্রিসেট এতে বসে না।"
                        : "Empty space exists, but no preset fits in it."}
                    </li>
                    <li>
                      {bn
                        ? "যেগুলো বসে, সেগুলো যোগ করলে শিট সংখ্যা বেড়ে যেত — তাই বাদ।"
                        : "Anything that could fit would have forced extra sheets — filtered out."}
                    </li>
                    <li>
                      {bn
                        ? "ছোট সাইজের পণ্য Settings → Product থেকে যোগ করুন।"
                        : "Add a smaller product from Settings → Product."}
                    </li>
                  </>
                )}
              </ul>
            </PopoverContent>
          </Popover>
        </div>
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
                <span className="inline-block rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[9px] font-semibold px-1.5 py-0.5">
                  {bn ? "শিট বাড়বে না" : "No extra sheet"}
                </span>
              </div>
            </button>
          );
        })}
      </div>
      <p className="text-[10px] text-muted-foreground leading-relaxed">
        {bn
          ? "শুধু সেই পণ্যগুলো দেখানো হচ্ছে যা বর্তমান শিটেই বসে যাবে।"
          : "Only products that fit within current sheets are shown."}
      </p>
    </div>
  );
}
