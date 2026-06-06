// Stage 1 (restored) — Step 1: Order + Paper combined.
// Order controls (single or multi) live on top. Paper/board picker is rendered
// in the same stage immediately below, in a clearly separated card, so the
// user can set quantity, size AND paper together — matching real press work.

import ModeToggle, { type JobMode } from "@/components/job/ModeToggle";
import SingleJobForm, { type SingleJob } from "@/components/job/SingleJobForm";
import MultiJobTrayInterface from "@/components/job/MultiJobTrayInterface";
import StepPaper from "@/components/job/StepPaper";
import type { CJob } from "@/components/combo/JobInputList";
import type { StockOption } from "@/lib/job/v2Adapter";

interface Props {
  mode: JobMode;
  onModeChange: (m: JobMode) => void;
  single: SingleJob;
  onSingleChange: (s: SingleJob) => void;
  multi: CJob[];
  onMultiChange: React.Dispatch<React.SetStateAction<CJob[]>>;
  sheet: { w: number; h: number; id: string; label: string } | null;
  gripper: number;
  bn: boolean;

  // Paper props (merged from old Step 2)
  stocks: StockOption[];
  stockId: string;
  onStockSelect: (id: string) => void;
  customMode: boolean;
  onCustomToggle: (on: boolean) => void;
  customSheet: { w: number; h: number; label: string };
  onCustomChange: (next: { w: number; h: number; label: string }) => void;
  selectedStock: StockOption | null;
}

export default function StepOrder({
  mode,
  onModeChange,
  single,
  onSingleChange,
  multi,
  onMultiChange,
  sheet,
  gripper,
  bn,
  stocks,
  stockId,
  onStockSelect,
  customMode,
  onCustomToggle,
  customSheet,
  onCustomChange,
  selectedStock,
}: Props) {
  return (
    <div className="space-y-4">
      {/* ── Order block ─────────────────────────────────────────── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-sm font-bold leading-tight">
              {bn ? "অর্ডার" : "Order"}
            </h2>
            <p className="text-[11px] text-muted-foreground">
              {bn ? "জব, পরিমাণ ও সাইজ দিন" : "Enter job, quantity & size"}
            </p>
          </div>
          <ModeToggle value={mode} onChange={onModeChange} bn={bn} />
        </div>

        {mode === "single" ? (
          <div className="rounded-lg border border-border bg-surface/30 p-3 md:p-4 [&_select]:hidden [&_label:has(select)]:hidden">
            {/* Hide the legacy in-form paper picker — paper card below owns it. */}
            <SingleJobForm
              value={single}
              onChange={onSingleChange}
              paperKey="art-card-300"
              onPaperChange={() => {}}
              bn={bn}
            />
          </div>
        ) : (
          <MultiJobTrayInterface
            jobs={multi}
            onJobsChange={onMultiChange}
            sheet={sheet}
            gripper={gripper}
            bn={bn}
          />
        )}
      </div>

      {/* ── Paper block (same stage) ────────────────────────────── */}
      <div className="rounded-lg border border-border bg-surface/30 p-3 md:p-4">
        <StepPaper
          stocks={stocks}
          selectedId={stockId}
          onSelect={onStockSelect}
          customMode={customMode}
          onCustomToggle={onCustomToggle}
          customW={customSheet.w}
          customH={customSheet.h}
          customLabel={customSheet.label}
          onCustomChange={onCustomChange}
          selectedStock={selectedStock}
          bn={bn}
        />
      </div>
    </div>
  );
}
