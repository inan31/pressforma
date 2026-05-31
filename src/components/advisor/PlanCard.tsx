import { Sparkles, Scissors, Printer, ShoppingBag, Crop } from "lucide-react";
import type { CandidatePlan } from "@/lib/advisor/types";

type Props = {
  plan: CandidatePlan;
  bn: boolean;
  isBest?: boolean;
  diffFromBest?: number;
};

const ICONS = {
  buy: ShoppingBag,
  cut: Scissors,
  print: Printer,
  finalcut: Crop,
};

export default function PlanCard({ plan, bn, isBest, diffFromBest }: Props) {
  return (
    <div
      className={`rounded-2xl border p-5 md:p-6 space-y-4 ${
        isBest
          ? "border-primary/60 bg-gradient-to-br from-primary/10 via-card to-card shadow-[0_8px_40px_-12px_hsl(var(--primary)/0.4)]"
          : "border-border bg-card"
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            {isBest && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                <Sparkles className="h-3 w-3" />
                {bn ? "বেস্ট প্ল্যান" : "Best plan"}
              </span>
            )}
            <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
              {plan.variantLabel} · {plan.fullSheetLabel}
            </span>
          </div>
          <h3 className="font-display text-lg md:text-xl font-bold tracking-tight">
            {bn ? plan.tierNameBn : plan.tierNameEn} — {plan.ups} ups
            {plan.rotated && (
              <span className="text-xs font-normal text-muted-foreground ml-1.5">
                ({bn ? "ঘুরানো" : "rotated"})
              </span>
            )}
          </h3>
        </div>
        <div className="text-right shrink-0">
          <div className="font-display text-2xl md:text-3xl font-bold text-primary">
            ৳{Math.round(plan.total).toLocaleString("en-US")}
          </div>
          <div className="text-[10px] font-mono text-muted-foreground">
            ৳{plan.perPiece.toFixed(2)} {bn ? "/ পিস" : "/ pc"}
          </div>
          {!isBest && diffFromBest != null && diffFromBest > 0 && (
            <div className="text-[10px] font-medium text-warning mt-0.5">
              +৳{Math.round(diffFromBest)} {bn ? "বেশি" : "more"}
            </div>
          )}
        </div>
      </div>

      {/* Stages */}
      <ol className="space-y-2">
        {plan.stages.map((s, i) => {
          const Icon = ICONS[s.kind];
          return (
            <li key={i} className="flex items-start gap-3 rounded-lg bg-surface/60 p-2.5">
              <div className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
                <Icon className="h-3.5 w-3.5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium leading-snug">{bn ? s.bn : s.en}</p>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                {i + 1}
              </span>
            </li>
          );
        })}
      </ol>

      {/* Cost breakdown */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pt-2 border-t border-border/60">
        <Stat label={bn ? "কাগজ" : "Paper"} value={`৳${Math.round(plan.paperCost)}`} sub={`${plan.fullSheetsBought} sht`} />
        <Stat label={bn ? "প্লেট" : "Plate"} value={`৳${Math.round(plan.plateCost)}`} sub={`${plan.plates} pcs`} />
        <Stat label={bn ? "ইম্প্রেশন" : "Print"} value={`৳${Math.round(plan.impressionCost)}`} sub={`${plan.sheetsToRun} run`} />
        <Stat label={bn ? "কাটিং" : "Cutting"} value={`৳${Math.round(plan.cuttingCost)}`} sub={plan.cutsFromFull > 1 ? `${plan.cutsFromFull}-up` : "—"} />
      </div>

      {plan.notes.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {plan.notes.map((n, i) => (
            <span key={i} className="rounded-full bg-muted/60 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
              {n}
            </span>
          ))}
        </div>
      )}

      {plan.warnings.length > 0 && (
        <div className="rounded-lg border border-warning/40 bg-warning/10 p-2.5 space-y-0.5">
          {plan.warnings.map((w, i) => (
            <p key={i} className="text-[11px] text-warning">⚠ {w}</p>
          ))}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-lg bg-surface/60 p-2 text-center">
      <div className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="font-display text-sm font-bold">{value}</div>
      <div className="text-[9px] font-mono text-muted-foreground">{sub}</div>
    </div>
  );
}
