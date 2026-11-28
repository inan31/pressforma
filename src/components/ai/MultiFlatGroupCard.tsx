import { useMemo, useState } from "react";
import { ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { calcDieline } from "@/lib/ai/estimator/dielines";
import { fmtDim } from "@/lib/ai/estimator/normalize";
import { recommendSheets, type SheetFitRow } from "@/lib/ai/estimator/sheetFit";
import {
  buildAiAutoGangBridge,
  buildAiBridge,
  type AiAutoGangBridge,
  type AiJobBridge,
} from "@/lib/ai/estimator/apply";
import type { JobSpec } from "@/lib/ai/estimator/schema";

type Props = {
  items: JobSpec[];
  onOpenAutoGang: (bridge: AiAutoGangBridge) => void;
  onApplySingle: (bridge: AiJobBridge) => void;
};

/** Clean card for 2+ flat designs (e.g. 4 different Cash Memos) — no dieline, routes all to Auto Gang. */
export default function MultiFlatGroupCard({ items, onOpenAutoGang, onApplySingle }: Props) {
  const first = items[0];
  const refDieline = useMemo(
    () =>
      first
        ? calcDieline({
            productType: "flat_print",
            dim1: first.dim1,
            dim2: first.dim2,
            dim3: null,
            unit: first.unit,
          })
        : null,
    [first],
  );

  const totalQty = items.reduce((sum, it) => sum + (it.qty ?? 0), 0);
  const sheetRows = useMemo<SheetFitRow[]>(
    () => (refDieline ? recommendSheets(refDieline, totalQty || 1000) : []),
    [refDieline, totalQty],
  );

  const [pickedSheetId, setPickedSheetId] = useState<string | null>(null);
  const [showMoreSheets, setShowMoreSheets] = useState(false);
  const pickedSheet = sheetRows.find((r) => r.id === pickedSheetId) ?? sheetRows[0] ?? null;

  const ready = items.every((it) => it.dim1 && it.dim2);

  return (
    <div className="space-y-3 rounded-2xl border border-border/70 bg-surface p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-foreground">
            {items.length} Different Designs — Auto Gang Recommended
          </p>
          <p className="text-xs text-muted-foreground">
            Gang-pack all designs together on shared press sheets for lowest paper &amp; plate cost.
          </p>
        </div>
        <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
          Auto Gang
        </span>
      </div>

      {/* Compact list of designs */}
      <div className="divide-y divide-border/50 rounded-xl border border-border/60 bg-background">
        {items.map((it, i) => {
          const d = calcDieline({ productType: "flat_print", dim1: it.dim1, dim2: it.dim2, dim3: null, unit: it.unit });
          const sizeLabel = it.dim1 && it.dim2 ? `${it.dim1}×${it.dim2} ${it.unit}` : "Size missing";
          const colLabel = it.colorsFront
            ? it.sides === "double"
              ? `${it.colorsFront}/${it.colorsBack ?? it.colorsFront} col`
              : `${it.colorsFront} col`
            : "";
          return (
            <div key={i} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
              <div className="min-w-0">
                <span className="font-semibold text-foreground">{i + 1}. {it.productName || `Design ${i + 1}`}</span>
                <span className="ml-2 text-muted-foreground tabular-nums">
                  {sizeLabel}
                  {it.qty ? ` · ${it.qty.toLocaleString("en-US")} pcs` : ""}
                  {colLabel ? ` · ${colLabel}` : ""}
                </span>
              </div>
              {d && (
                <button
                  type="button"
                  onClick={() => onApplySingle(buildAiBridge(it, d, "single", pickedSheet))}
                  className="text-[11px] font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                >
                  Single Job
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Best full sheet suggestion */}
      {pickedSheet && (
        <div className="rounded-xl bg-muted/40 px-3 py-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-foreground">
              Best sheet: <span className="font-semibold">{pickedSheet.sheetName}</span>
              {" — "}
              {pickedSheet.option.upsPerSheet} ups/sheet,{" "}
              <span className={pickedSheet.option.wastePct <= 18 ? "font-semibold text-success" : "font-semibold text-warning"}>
                {Math.round(pickedSheet.option.wastePct)}% waste
              </span>
              {" "}({pickedSheet.machine.name})
            </span>
            {sheetRows.length > 1 && (
              <button
                type="button"
                onClick={() => setShowMoreSheets((s) => !s)}
                className="inline-flex items-center gap-0.5 font-medium text-muted-foreground hover:text-foreground"
              >
                {showMoreSheets ? "Hide" : `Other sheets (${sheetRows.length - 1})`}
                {showMoreSheets ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>
            )}
          </div>

          {showMoreSheets && sheetRows.length > 1 && (
            <div className="mt-2 grid gap-1.5 border-t border-border/60 pt-2 sm:grid-cols-2">
              {sheetRows.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => setPickedSheetId(row.id)}
                  className={cn(
                    "rounded-lg border px-2.5 py-1.5 text-left transition",
                    pickedSheet?.id === row.id ? "border-navbar bg-background font-semibold" : "border-transparent bg-background/60 hover:border-border",
                  )}
                >
                  <span className="block text-foreground">{row.sheetName} ({row.machine.name})</span>
                  <span className="text-[11px] text-muted-foreground">
                    {row.option.upsPerSheet} ups · {Math.round(row.option.wastePct)}% waste ({fmtDim(row.sheetW, "in")} × {fmtDim(row.sheetH, "in")})
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <span className="text-[11px] text-muted-foreground">
          Reply to add paper, colours, or sheet size before opening.
        </span>
        <Button
          type="button"
          variant="soft"
          size="sm"
          disabled={!ready}
          className="h-8 gap-1 px-3 text-xs font-semibold"
          onClick={() => onOpenAutoGang(buildAiAutoGangBridge(items, pickedSheet))}
        >
          Send all {items.length} to Auto Gang <ArrowRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}