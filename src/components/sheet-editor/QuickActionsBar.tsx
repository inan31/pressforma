// Phase 2 — Quick actions bar (Fill row / Fill column / Mirror / Distribute).
// Shown when selection has ≥1 placement. Delegates work to parent.

import * as React from "react";
import { ArrowRightLeft, ArrowDownUp, FlipHorizontal2, AlignHorizontalSpaceAround } from "lucide-react";

interface Props {
  selectedCount: number;
  onFillRow: () => void;
  onFillCol: () => void;
  onMirror: () => void;
  onDistribute: () => void;
  bn: boolean;
}

export default function QuickActionsBar({ selectedCount, onFillRow, onFillCol, onMirror, onDistribute, bn }: Props) {
  if (selectedCount === 0) return null;
  const btn = "grid h-7 w-7 place-items-center rounded text-muted-foreground hover:text-primary hover:bg-primary/10 transition";
  return (
    <div className="flex items-center gap-1 rounded-md border border-border bg-surface/60 px-1.5 py-1">
      <span className="text-[10px] text-muted-foreground px-1">
        {selectedCount} {bn ? "নির্বাচিত" : "selected"}
      </span>
      <div className="h-4 w-px bg-border mx-0.5" />
      <button type="button" className={btn} onClick={onFillRow} title={bn ? "সারি ভরাও" : "Fill row"}>
        <ArrowRightLeft className="h-3.5 w-3.5" />
      </button>
      <button type="button" className={btn} onClick={onFillCol} title={bn ? "কলাম ভরাও" : "Fill column"}>
        <ArrowDownUp className="h-3.5 w-3.5" />
      </button>
      <button type="button" className={btn} onClick={onMirror} title={bn ? "মিরর" : "Mirror"}>
        <FlipHorizontal2 className="h-3.5 w-3.5" />
      </button>
      <button type="button" className={btn} disabled={selectedCount < 3} onClick={onDistribute} title={bn ? "সমান দূরত্বে সাজান" : "Distribute evenly"}>
        <AlignHorizontalSpaceAround className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
