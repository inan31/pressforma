import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CutPlan } from "@/lib/cutting/splitter";
import { pieceFitsTier, type PressTier } from "@/lib/brain/pressTiers";
import CutDiagram from "./CutDiagram";

type Props = {
  plan: CutPlan;
  tiers: PressTier[];
  lang: "bn" | "en";
};

const fmt = (n: number) =>
  Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, "");

const MM_PER_IN = 25.4;

export default function CutResultCard({ plan, tiers, lang }: Props) {
  const bn = lang === "bn";

  // Title
  const kindLabel =
    plan.kind === "halving"
      ? bn ? "অর্ধেক ভাগ" : "Halving"
      : plan.kind === "grid"
      ? bn ? "গ্রিড ভাগ" : "Grid"
      : bn ? "কাস্টম" : "Custom";

  // Fit check against press tiers
  const fits = tiers.map((t) => {
    const r = pieceFitsTier(t, {
      pieceWMm: plan.pieceW * MM_PER_IN,
      pieceHMm: plan.pieceH * MM_PER_IN,
      bleedMm: 3,
      gripperMm: 10,
    });
    return { tier: t, ...r };
  });

  const smallestFit = fits.find((f) => f.fits);

  return (
    <div className="rounded-xl border border-border bg-surface/60 overflow-hidden shadow-sm">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/30">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-bold text-foreground">
            {plan.pieces} {bn ? "টুকরা" : "pieces"}
          </span>
          <span className="text-xs text-muted-foreground">·</span>
          <span className="text-xs font-mono text-muted-foreground">
            {plan.cols} × {plan.rows}
          </span>
          <span className="text-xs text-muted-foreground">·</span>
          <span className="text-xs text-muted-foreground">{kindLabel}</span>
          {plan.aseries && (
            <span className="ml-1 rounded-full bg-accent/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent-foreground border border-accent/40">
              {plan.aseries}
            </span>
          )}
        </div>
        <div className="text-xs font-mono font-semibold text-primary">
          {fmt(plan.pieceW)}″ × {fmt(plan.pieceH)}″
        </div>
      </div>

      <div className="p-4 bg-background">
        <CutDiagram plan={plan} className="w-full h-auto max-h-[280px]" />
      </div>

      <div className="px-4 py-3 border-t border-border bg-muted/20">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
          {bn ? "মেশিনে ফিট" : "Press fit"}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {fits.map((f) => (
            <span
              key={f.tier.id}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium border",
                f.fits
                  ? f === smallestFit
                    ? "bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/40"
                    : "bg-muted/50 text-muted-foreground border-border"
                  : "bg-destructive/10 text-destructive/80 border-destructive/30 line-through opacity-60",
              )}
              title={f.rotated ? "Rotated" : undefined}
            >
              {f.fits ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
              {bn ? f.tier.name_bn : f.tier.name_en}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
