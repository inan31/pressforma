// Stage 8 — compact chip multi-select for per-job finishing options.
import * as React from "react";
import { cn } from "@/lib/utils";
import {
  FINISHING_ORDER,
  FINISHING_LABELS,
  type FinishingType,
} from "@/lib/job/finishing";

interface Props {
  value: FinishingType[];
  onChange: (next: FinishingType[]) => void;
  bn: boolean;
  compact?: boolean;
}

export default function FinishingPicker({ value, onChange, bn, compact }: Props) {
  const toggle = (t: FinishingType) => {
    onChange(value.includes(t) ? value.filter((x) => x !== t) : [...value, t]);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {bn ? "ফিনিশিং / অ্যাড-অন" : "Finishing / Add-ons"}
        </p>
        {value.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="text-[10px] text-muted-foreground hover:text-foreground transition-colors"
          >
            {bn ? "মুছে দিন" : "Clear"}
          </button>
        )}
      </div>
      <div className={cn("flex flex-wrap gap-1.5", compact && "gap-1")}>
        {FINISHING_ORDER.map((t) => {
          const active = value.includes(t);
          const meta = FINISHING_LABELS[t];
          return (
            <button
              key={t}
              type="button"
              onClick={() => toggle(t)}
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all",
                active
                  ? "border-accent bg-accent/15 text-accent shadow-sm"
                  : "border-border bg-surface text-muted-foreground hover:text-foreground hover:bg-muted/60",
                compact && "px-2 py-0.5 text-[10px]",
              )}
            >
              <span aria-hidden className="text-[10px] leading-none">{meta.emoji}</span>
              <span>{bn ? meta.bn : meta.en}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
