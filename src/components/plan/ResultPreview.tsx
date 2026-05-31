import * as React from "react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { CheckCircle2, Lightbulb, Users, AlertTriangle } from "lucide-react";
import type { PlanJob } from "@/lib/plan/types";
import { planJob } from "@/lib/plan/engine";
import { layoutSingleJob } from "@/lib/plan/layout";
import { loadRates, PAPER_LABEL } from "@/lib/brain/rates";
import { usePlanInbox } from "@/lib/plan/inbox";
import { usePricingOverride, calcSelling } from "@/lib/plan/pricing";
import { generateScenarios, type BrainJob } from "@/lib/brain/scenarios";
import InstructionList from "./InstructionList";
import AlternativeRow from "./AlternativeRow";
import BatchOpportunityRow from "./BatchOpportunityRow";
import JobLayoutDiagram from "./JobLayoutDiagram";
import PricingStrip from "./PricingStrip";
import JobCardActions from "./JobCardActions";
import TierCompareStrip from "./TierCompareStrip";

export default function ResultPreview({ job }: { job: PlanJob }) {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const { inbox } = usePlanInbox();
  const { pricing } = usePricingOverride(job.id);

  const result = React.useMemo(() => {
    const rates = loadRates();
    return planJob(job, inbox, rates);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job.id, job.qty, job.pieceW, job.pieceH, job.paper, job.colors, job.sides, job.rotate, job.bleed, inbox.length]);

  // Resolve the actual Scenario object for layout
  const layout = React.useMemo(() => {
    if (!result.recommended) return null;
    const rates = loadRates();
    const brainJob: BrainJob = {
      id: job.id, name: job.name,
      pieceW: job.pieceW, pieceH: job.pieceH,
      qty: job.qty, bleed: job.bleed,
      paper: job.paper, colors: job.colors,
      sides: job.sides, rotate: job.rotate,
    };
    const scenarios = generateScenarios(brainJob, rates);
    const s = scenarios.find((x) => x.id === result.recommended!.scenarioId);
    return s ? layoutSingleJob(s, job) : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job, result.recommended?.scenarioId]);

  const r = result.recommended;
  const sellingTotal = r ? calcSelling(r.totalCost, pricing).sellingTotal : 0;

  return (
    <div
      data-job-card
      className={cn("space-y-4 p-4 bg-muted/30 border-t border-border", bn && "font-bn")}
    >
      {!r ? (
        <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
          <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-destructive">
              {bn ? "ছাপা যাচ্ছে না" : "Cannot print"}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {bn
                ? "এই সাইজ standard sheet-এ fit করছে না। আকার কমান অথবা bleed কমান।"
                : "Piece size doesn't fit any standard sheet. Reduce size or bleed."}
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Job Card header — name + meta + actions */}
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-lg font-bold tracking-tight">{job.name}</h2>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {job.qty.toLocaleString()} {bn ? "পিস" : "pcs"} · {job.pieceW}×{job.pieceH} mm ·{" "}
                {bn ? PAPER_LABEL[job.paper]?.bn : PAPER_LABEL[job.paper]?.en} · {job.colors} · {job.sides}
              </p>
            </div>
            <JobCardActions
              job={job}
              recommended={r}
              sellingTotal={sellingTotal}
              profitPct={pricing.profitPct}
            />
          </div>

          {/* Recommended banner */}
          <div className="rounded-xl border-2 border-success/40 bg-success/5 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-success mb-2">
              <CheckCircle2 className="h-4 w-4" />
              {bn ? "সবচেয়ে সস্তা প্ল্যান" : "Cheapest plan"}
            </div>
            <h3 className="text-base font-bold leading-tight">{r.title}</h3>
            <p className="text-xs text-muted-foreground mt-1">{r.strategy}</p>
            <div className="mt-3 grid grid-cols-3 gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{bn ? "মোট কস্ট" : "Total cost"}</p>
                <p className="text-xl font-bold text-success">৳{Math.round(r.totalCost).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{bn ? "প্রতি পিস" : "Per piece"}</p>
                <p className="text-sm font-semibold">৳{r.perPiece.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{bn ? "শিট · ups" : "Sheets · ups"}</p>
                <p className="text-sm font-semibold">{r.fullSheetsNeeded} · {r.ups}</p>
              </div>
            </div>
          </div>

          {/* Tier compare strip (Phase 7B) — educational "why this machine?" */}
          <TierCompareStrip job={job} />

          {/* Finishing breakdown (Phase 5) */}
          {r.finishing.lines.length > 0 && (
            <div className="rounded-xl border border-border bg-background p-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-primary">
                  {bn ? "ফিনিশিং খরচ" : "Finishing cost"}
                </h4>
                <span className="text-sm font-bold text-foreground">
                  ৳{Math.round(r.finishing.total).toLocaleString()}
                </span>
              </div>
              <ul className="space-y-1 text-xs">
                {r.finishing.lines.map((l, i) => (
                  <li key={i} className="flex items-start justify-between gap-3">
                    <span className="text-muted-foreground">• {bn ? l.bn : l.en}</span>
                    <span className="font-semibold tabular-nums shrink-0">
                      ৳{Math.round(l.cost).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="text-[10px] text-muted-foreground mt-2 pt-2 border-t border-border/50">
                {bn
                  ? `প্রিন্ট কস্ট ৳${Math.round(r.printCost).toLocaleString()} + ফিনিশিং ৳${Math.round(r.finishing.total).toLocaleString()} = মোট ৳${Math.round(r.totalCost).toLocaleString()}`
                  : `Print ৳${Math.round(r.printCost).toLocaleString()} + Finishing ৳${Math.round(r.finishing.total).toLocaleString()} = Total ৳${Math.round(r.totalCost).toLocaleString()}`}
              </p>
            </div>
          )}

          {/* Diagram + Pricing two-column on md+, stacked on mobile */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-border bg-background p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-primary mb-3">
                {bn ? "শিট লেআউট" : "Sheet layout"}
              </h4>
              {layout ? (
                <JobLayoutDiagram layout={layout} />
              ) : (
                <p className="text-xs text-muted-foreground text-center py-12">
                  {bn ? "লেআউট প্রিভিউ আপাতত পাওয়া যাচ্ছে না" : "Layout preview unavailable"}
                </p>
              )}
              <p className="text-[11px] text-muted-foreground text-center mt-2">
                {r.sheetLabel}
              </p>
            </div>

            <PricingStrip cost={r.totalCost} qty={job.qty} jobId={job.id} />
          </div>

          {/* Instruction */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-primary mb-2">
              {bn ? "কী করতে হবে" : "What to do"}
            </h4>
            <InstructionList steps={r.instruction} />
          </div>

          {/* Alternatives */}
          {result.alternatives.length > 0 && (
            <div data-no-print>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                <Lightbulb className="h-3.5 w-3.5" />
                {bn ? "অন্য বিকল্প" : "Other options"}
              </div>
              <div className="space-y-1.5">
                {result.alternatives.map((a) => (
                  <AlternativeRow key={a.scenarioId} alt={a} />
                ))}
              </div>
            </div>
          )}

          {/* Batch opportunities */}
          {result.batchOpportunities.length > 0 && (
            <div data-no-print>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-success mb-2">
                <Users className="h-3.5 w-3.5" />
                {bn ? "একসাথে ছাপালে সাশ্রয়" : "Batch & save"}
              </div>
              <div className="space-y-1.5">
                {result.batchOpportunities.map((op, i) => (
                  <BatchOpportunityRow key={i} op={op} />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
