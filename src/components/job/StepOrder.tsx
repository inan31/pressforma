// Stage 3 — Step 1: Order
// Single / Multi mode toggle + the existing single-job form OR multi-job tray.
//
// Paper picker has moved to Step 2, so the legacy SingleJobForm prop is fed a
// throwaway noop for `onPaperChange` (we hide its paper section visually via
// a wrapping <div> + CSS where helpful, but the existing component is reused
// as-is for behavior continuity).

import ModeToggle, { type JobMode } from "@/components/job/ModeToggle";
import SingleJobForm, { type SingleJob } from "@/components/job/SingleJobForm";
import MultiJobTrayInterface from "@/components/job/MultiJobTrayInterface";
import type { CJob } from "@/components/combo/JobInputList";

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
}: Props) {
  return (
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
          {/* Hide the legacy in-form paper picker (we pick paper in Step 2). */}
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
  );
}
