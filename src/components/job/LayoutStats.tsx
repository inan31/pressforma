// LayoutStats — compact stats card displayed next to the SVG plate.
// Layout-only: no ৳ amounts. Cost reveal happens in Stage 6.

import { TrendingUp, RotateCw, Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SuggestResult } from "@/lib/job/singleSuggest";

interface Props {
  ups: number;
  /** Uncapped sheet capacity. Shown as a small secondary note when it
   *  differs from `ups` (huge sheet vs small order). */
  rawUps?: number;
  utilization: number; // 0..1
  sheetsNeeded: number;
  suggest?: SuggestResult | null;
  bn: boolean;
}

export default function LayoutStats({ ups, rawUps, utilization, sheetsNeeded, suggest, bn }: Props) {
  const utilPct = Math.round(utilization * 100);
  const utilTone =
    utilPct >= 80 ? "text-success" : utilPct >= 60 ? "text-warning" : "text-destructive";
  const showCapacityNote = typeof rawUps === "number" && rawUps > ups && ups > 0;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-4">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
          {bn ? "প্রতি শীটে" : "Per sheet"}
        </p>
        <div className="flex items-baseline gap-2">
          <span className="font-display text-3xl font-bold tabular-nums">{ups}</span>
          <span className="text-xs text-muted-foreground">ups</span>
        </div>
        {showCapacityNote && (
          <p className="text-[10px] text-muted-foreground mt-1 leading-snug">
            {bn
              ? `এই শীটে আরো ${rawUps - ups} টা বসত — কিন্তু অর্ডার অনুযায়ী শুধু ${ups} দরকার।`
              : `Sheet could fit ${rawUps} — only ${ups} needed for the order.`}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5 flex items-center gap-1">
            <TrendingUp className="h-3 w-3" />
            {bn ? "ব্যবহার" : "Utilization"}
          </p>
          <p className={cn("text-lg font-semibold tabular-nums", utilTone)}>{utilPct}%</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5">
            {bn ? "শীট লাগবে" : "Sheets"}
          </p>
          <p className="text-lg font-semibold tabular-nums">{sheetsNeeded.toLocaleString()}</p>
        </div>
      </div>

      {suggest && suggest.hints.length > 0 && (
        <div className="border-t border-border pt-3 space-y-1.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
            <Lightbulb className="h-3 w-3 text-warning" />
            {bn ? "টিপস" : "Hints"}
          </p>
          <ul className="space-y-1">
            {suggest.hints.map((h, i) => (
              <li
                key={i}
                className="flex items-start gap-1.5 text-[11px] leading-snug text-foreground/80"
              >
                <span className="mt-1 inline-block h-1 w-1 shrink-0 rounded-full bg-primary" />
                <span>{bn ? h.bn : h.en}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {suggest && suggest.rotated && (
        <div className="rounded-md bg-primary/5 border border-primary/20 px-2.5 py-1.5 text-[11px] text-primary flex items-center gap-1.5">
          <RotateCw className="h-3 w-3" />
          {bn ? "ঘুরিয়ে বসালে বেশি ups আসে" : "Rotation gives more ups"}
        </div>
      )}
    </div>
  );
}
