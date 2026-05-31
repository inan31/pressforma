// Phase 7B — Tier compare strip.
// Educational widget: shows the user, for the current job, how much it
// would cost on each of the 4 BD press tiers (GTO / Demai / DC / Double
// Demai) with the smallest fitting tier highlighted as BEST.
//
// Pure display — does NOT change the main recommendation engine.

import * as React from "react";
import { Cpu, Check } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { loadRates } from "@/lib/brain/rates";
import { pickBestTier } from "@/lib/brain/pressTiers";
import type { PlanJob } from "@/lib/plan/types";

export default function TierCompareStrip({ job }: { job: PlanJob }) {
  const { lang } = useI18n();
  const bn = lang === "bn";

  const result = React.useMemo(() => {
    const rates = loadRates();
    return pickBestTier(
      {
        pieceWMm: job.pieceW,
        pieceHMm: job.pieceH,
        bleedMm: job.bleed,
        qty: job.qty,
        colors: job.colors,
        sides: job.sides,
        rotate: job.rotate,
      },
      rates.customTiers,
    );
  }, [job.pieceW, job.pieceH, job.bleed, job.qty, job.colors, job.sides, job.rotate]);

  const best = result.best;
  const bestId = best?.tier.id;

  return (
    <div className={cn("rounded-xl border border-border bg-background p-4", bn && "font-bn")}>
      <div className="flex items-center justify-between mb-3">
        <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
          <Cpu className="h-3.5 w-3.5" />
          {bn ? "কোন মেশিনে ছাপলে কত খরচ?" : "Cost by press machine"}
        </h4>
        <span className="text-[10px] text-muted-foreground">
          {bn ? "শুধু plate + print" : "plate + print only"}
        </span>
      </div>

      <ul className="divide-y divide-border/50">
        {result.all.map((c) => {
          const isBest = c.tier.id === bestId;
          const diff = best ? c.total - best.total : 0;
          return (
            <li
              key={c.tier.id}
              className={cn(
                "flex items-center justify-between gap-3 py-2 text-sm",
                !c.fits && "opacity-50",
              )}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={cn(
                    "inline-grid h-5 w-5 place-items-center rounded-full text-[10px] font-bold shrink-0",
                    isBest
                      ? "bg-success text-success-foreground"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {isBest ? <Check className="h-3 w-3" /> : "·"}
                </span>
                <div className="min-w-0">
                  <p className="font-semibold leading-tight truncate">
                    {bn ? c.tier.name_bn : c.tier.name_en}
                    <span className="ml-1.5 text-[10px] font-normal text-muted-foreground">
                      {c.tier.maxWIn}×{c.tier.maxHIn}″
                    </span>
                  </p>
                  <p className="text-[10px] text-muted-foreground leading-tight">
                    {c.fits
                      ? bn
                        ? `plate ৳${c.plateCost} + print ৳${c.printCost}`
                        : `plate ৳${c.plateCost} + print ৳${c.printCost}`
                      : bn
                        ? "এই মেশিনে fit হচ্ছে না"
                        : "doesn't fit on this press"}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                {c.fits ? (
                  <>
                    <p className={cn("font-bold tabular-nums", isBest ? "text-success" : "text-foreground")}>
                      ৳{c.total.toLocaleString()}
                    </p>
                    {isBest ? (
                      <p className="text-[10px] font-bold uppercase tracking-wider text-success">
                        {bn ? "সবচেয়ে সস্তা" : "Best"}
                      </p>
                    ) : diff > 0 ? (
                      <p className="text-[10px] text-muted-foreground">
                        +৳{diff.toLocaleString()} {bn ? "বেশি" : "more"}
                      </p>
                    ) : null}
                  </>
                ) : (
                  <p className="text-[10px] text-muted-foreground">—</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {best && (
        <p className="mt-3 pt-3 border-t border-border/50 text-[11px] text-muted-foreground leading-relaxed">
          {result.reasoning}
        </p>
      )}
    </div>
  );
}
