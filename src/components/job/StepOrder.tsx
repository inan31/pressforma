// Stage 1+2+3 — Step 1: Order + inline Paper picker.
// - Order controls (single or multi) on top.
// - Inline paper picker right inside the same card (Stage 2).
// - Single ↔ Multi switching is non-destructive; promotion + return helpers
//   are exposed via callback props (Stage 3).

import { ArrowRightLeft, RotateCcw } from "lucide-react";
import ModeToggle, { type JobMode } from "@/components/job/ModeToggle";
import SingleJobForm, { type SingleJob } from "@/components/job/SingleJobForm";
import SheetEditor from "@/components/sheet-editor/SheetEditor";
import InlinePaperPicker from "@/components/job/InlinePaperPicker";
import { AdvancedDrawer, type AdvancedSettings } from "@/components/combo/AdvancedDrawer";
import type { CJob } from "@/components/combo/JobInputList";
import type { StockOption } from "@/lib/job/v2Adapter";
import type { SheetState } from "@/lib/sheet-editor/types";

interface Props {
  mode: JobMode;
  onModeChange: (m: JobMode) => void;
  single: SingleJob;
  onSingleChange: (s: SingleJob) => void;
  multi: CJob[];
  onMultiChange: React.Dispatch<React.SetStateAction<CJob[]>>;
  sheetState: SheetState;
  onSheetStateChange: (next: SheetState) => void;
  sheet: { w: number; h: number; id: string; label: string } | null;
  gripper: number;
  bn: boolean;

  // Paper props
  stocks: StockOption[];
  stockId: string;
  onStockSelect: (id: string) => void;
  customMode: boolean;
  onCustomToggle: (on: boolean) => void;
  customSheet: { w: number; h: number; label: string };
  onCustomChange: (next: { w: number; h: number; label: string }) => void;
  selectedStock: StockOption | null;

  // Stage 3 — non-destructive mode switching
  singleHasWork: boolean;
  onPromoteToMulti: () => void;
  onEditMultiAsSingle: () => void;
  onResetSingle: () => void;
  onResetMulti: () => void;

  // Stage 8 — Advanced settings drawer
  advanced: AdvancedSettings;
  onAdvancedChange: (next: AdvancedSettings) => void;
}

export default function StepOrder({
  mode,
  onModeChange,
  single,
  onSingleChange,
  multi,
  onMultiChange,
  sheetState,
  onSheetStateChange,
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
  singleHasWork,
  onPromoteToMulti,
  onEditMultiAsSingle,
  onResetSingle,
  onResetMulti,
  advanced,
  onAdvancedChange,
}: Props) {
  void onMultiChange;
  const canEditMultiAsSingle = mode === "multi" && multi.length === 1;
  const canPromoteToMulti = mode === "single" && singleHasWork;

  return (
    <div className="space-y-4">
      {/* ── Mode toggle (header is provided by outer SectionDivider) ── */}
      <div className="space-y-2">
        <div className="flex items-center justify-end gap-3 flex-wrap">
          <ModeToggle
            value={mode}
            onChange={onModeChange}
            bn={bn}
            singleHasWork={singleHasWork}
            multiCount={multi.length}
          />
        </div>


        {/* Cross-mode helpers */}
        <div className="flex items-center gap-2 flex-wrap text-[11px]">
          {canPromoteToMulti && (
            <button
              type="button"
              onClick={onPromoteToMulti}
              className="inline-flex items-center gap-1 rounded border border-primary/30 bg-primary/5 px-2 py-0.5 text-primary hover:bg-primary/10 transition"
              title={bn ? "এই জবটি একাধিকে নিয়ে যান" : "Send this job into Multi mode"}
            >
              <ArrowRightLeft className="h-3 w-3" />
              {bn ? "একাধিকে নিয়ে যান" : "Use in Multi"}
            </button>
          )}
          {canEditMultiAsSingle && (
            <button
              type="button"
              onClick={onEditMultiAsSingle}
              className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5 text-muted-foreground hover:text-foreground transition"
              title={bn ? "এই জবটি এককে এডিট করুন" : "Edit this job in Single mode"}
            >
              <ArrowRightLeft className="h-3 w-3" />
              {bn ? "এককে এডিট" : "Edit as single"}
            </button>
          )}
          {mode === "single" && singleHasWork && (
            <button
              type="button"
              onClick={onResetSingle}
              className="inline-flex items-center gap-1 rounded border border-border bg-background px-2 py-0.5 text-muted-foreground hover:text-destructive transition ml-auto"
              title={bn ? "একক জব রিসেট" : "Reset single job"}
            >
              <RotateCcw className="h-3 w-3" />
              {bn ? "রিসেট" : "Reset"}
            </button>
          )}
          {mode === "multi" && multi.length > 0 && (
            <button
              type="button"
              onClick={onResetMulti}
              className="inline-flex items-center gap-1 rounded border border-border bg-background px-2 py-0.5 text-muted-foreground hover:text-destructive transition ml-auto"
              title={bn ? "একাধিক জব রিসেট" : "Reset multi jobs"}
            >
              <RotateCcw className="h-3 w-3" />
              {bn ? "রিসেট" : "Reset"}
            </button>
          )}
        </div>
      </div>

      {/* ── Job entry ──────────────────────────────────────────── */}
      {mode === "single" ? (
        <div className="rounded-lg border border-border bg-surface/30 p-3 md:p-4">
          <SingleJobForm value={single} onChange={onSingleChange} bn={bn} />
        </div>
      ) : (
        <SheetEditor
          state={sheetState}
          onChange={onSheetStateChange}
          sheet={sheet}
          gripper={gripper}
          bn={bn}
        />
      )}

      {/* ── Inline paper picker (always visible) ───────────────── */}
      <div className="rounded-lg border border-border bg-surface/30 p-3 md:p-4">
        <InlinePaperPicker
          stocks={stocks}
          selectedId={stockId}
          onSelect={onStockSelect}
          customMode={customMode}
          onCustomToggle={onCustomToggle}
          customSheet={customSheet}
          onCustomChange={onCustomChange}
          selectedStock={selectedStock}
          bn={bn}
          advancedSlot={<AdvancedDrawer value={advanced} onChange={onAdvancedChange} bn={bn} />}
        />
      </div>
    </div>
  );
}
