import * as React from "react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { CheckCircle2, Lightbulb, Users, AlertTriangle } from "lucide-react";
import type { PlanJob } from "@/lib/plan/types";
import { planJob } from "@/lib/plan/engine";
import { loadRates } from "@/lib/brain/rates";
import { usePlanInbox } from "@/lib/plan/inbox";
import InstructionList from "./InstructionList";
import AlternativeRow from "./AlternativeRow";
import BatchOpportunityRow from "./BatchOpportunityRow";

export default function ResultPreview({ job }: { job: PlanJob }) {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const { inbox } = usePlanInbox();

  const result = React.useMemo(() => {
    const rates = loadRates();
    return planJob(job, inbox, rates);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job.id, job.qty, job.pieceW, job.pieceH, job.paper, job.colors, job.sides, job.rotate, job.bleed, inbox.length]);

  const r = result.recommended;

  return (
    <div className={cn("space-y-4 p-4 bg-muted/30 border-t border-border", bn && "font-bn")}>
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
          {/* Recommended */}
          <div className="rounded-xl border-2 border-success/40 bg-success/5 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-success mb-2">
              <CheckCircle2 className="h-4 w-4" />
              {bn ? "সবচেয়ে সস্তা প্ল্যান" : "Cheapest plan"}
            </div>
            <h3 className="text-base font-bold leading-tight">{r.title}</h3>
            <p className="text-xs text-muted-foreground mt-1">{r.strategy}</p>
            <div className="mt-3 flex items-end gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  {bn ? "মোট" : "Total"}
                </p>
                <p className="text-2xl font-bold text-success">
                  ৳{Math.round(r.totalCost).toLocaleString()}
                </p>
              </div>
              <div className="pb-1">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  {bn ? "প্রতি পিস" : "Per piece"}
                </p>
                <p className="text-sm font-semibold">৳{r.perPiece.toFixed(2)}</p>
              </div>
              <div className="pb-1 ml-auto text-right">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  {bn ? "শিট · ups" : "Sheets · ups"}
                </p>
                <p className="text-sm font-semibold">
                  {r.fullSheetsNeeded} · {r.ups}
                </p>
              </div>
            </div>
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
            <div>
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
            <div>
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
