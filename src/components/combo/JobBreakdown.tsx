import { useMemo } from "react";
import { cn } from "@/lib/utils";
import type { ComboResult } from "@/lib/combo";
import { TrendingDown, Package, Layers } from "lucide-react";

interface JobBreakdownProps {
  result: ComboResult;
  bn?: boolean;
}

export function JobBreakdown({ result, bn }: JobBreakdownProps) {
  const sheetW = result.chosenStock.w;
  const sheetH = result.chosenStock.h;

  const rows = useMemo(() => {
    return result.perJob.map((pj) => {
      const job = pj.job;
      const qty = job.qty;
      const ups = pj.upsPerSheet;
      const sheets = pj.sheetsNeeded;
      const surplus = pj.surplus;
      const unitCost = pj.unitCost;
      const allocatedCost = pj.allocatedCost;
      const areaPct = pj.areaPct;

      // Cost if this job were printed ALONE on same stock
      const aloneUps = Math.max(1, Math.floor(sheetW / (job.pieceW + job.bleed * 2)) * Math.floor((sheetH - 10) / (job.pieceH + job.bleed * 2)));
      const aloneSheets = Math.ceil(qty / aloneUps);
      const aloneCost = aloneSheets * (result.totalRunCost ? result.totalRunCost / result.totalSheets : 0) * (areaPct / 100);

      const savingsVsAlone = aloneCost - allocatedCost;

      return {
        name: job.name,
        qty,
        pieceW: job.pieceW,
        pieceH: job.pieceH,
        ups,
        sheets,
        surplus,
        unitCost,
        allocatedCost,
        areaPct,
        savingsVsAlone: Math.max(0, savingsVsAlone),
        produced: ups * sheets,
      };
    });
  }, [result, sheetW, sheetH]);

  if (rows.length === 0) return null;

  return (
    <div className="rounded-xl border border-border bg-surface/60 p-4 space-y-4">
      <div className="flex items-center gap-2">
        <Package className="h-4 w-4 text-primary" />
        <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
          {bn ? "প্রতিটি জবের বিস্তারিত খরচ বিশ্লেষণ" : "Per-Job Detailed Cost Breakdown"}
        </p>
      </div>

      <div className="space-y-3">
        {rows.map((row) => (
          <div
            key={row.name}
            className="rounded-lg border border-border bg-background/40 p-3 space-y-2"
          >
            {/* Header */}
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold">{row.name}</p>
                <span className="text-[10px] text-muted-foreground">
                  {row.pieceW}×{row.pieceH}mm
                </span>
              </div>
              <span className="text-xs font-bold text-primary">
                ৳{Math.round(row.allocatedCost).toLocaleString()} {bn ? "মোট" : "total"}
              </span>
            </div>

            {/* Stats grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              <MiniStat label={bn ? "অর্ডার" : "Ordered"} value={`${row.qty.toLocaleString()}`} />
              <MiniStat label={bn ? "প্রতি শীটে" : "Per Sheet"} value={`${row.ups} ups`} />
              <MiniStat label={bn ? "মোট শীট" : "Sheets Used"} value={`${row.sheets}`} />
              <MiniStat label={bn ? "তৈরি হবে" : "Produced"} value={`${row.produced}`} accent={row.surplus > 0} />
            </div>

            {/* Cost bar */}
            <div className="space-y-1">
              <div className="flex justify-between text-[10px] uppercase tracking-wider text-muted-foreground">
                <span>{bn ? "প্লেট এরিয়া দখল" : "Plate Area Share"}</span>
                <span>{row.areaPct.toFixed(1)}%</span>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${Math.min(100, row.areaPct)}%` }}
                />
              </div>
            </div>

            {/* Cost per piece highlight */}
            <div className="flex items-center justify-between rounded-md bg-primary/5 border border-primary/20 px-3 py-2">
              <div className="flex items-center gap-2">
                <Layers className="h-3.5 w-3.5 text-primary" />
                <span className="text-xs font-medium">{bn ? "প্রতি পিসের খরচ" : "Cost Per Piece"}</span>
              </div>
              <span className="text-base font-bold text-primary">৳{row.unitCost.toFixed(2)}</span>
            </div>

            {row.surplus > 0 && (
              <p className="text-[10px] text-success">
                {bn
                  ? `কম্বো করার ফলে ${row.surplus} টি অতিরিক্ত তৈরি হবে (উদ্বৃত্ত)`
                  : `${row.surplus} extra pieces will be produced as surplus from combo printing`}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function MiniStat({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-md border border-border/60 bg-surface/30 px-2 py-1.5">
      <p className="text-[9px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={cn("text-xs font-semibold mt-0.5", accent ? "text-success" : "text-foreground")}>
        {value}
      </p>
    </div>
  );
}
