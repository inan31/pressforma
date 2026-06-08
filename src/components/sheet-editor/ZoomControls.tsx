// Phase 3 — zoom controls for the sheet canvas.

import * as React from "react";
import { ZoomIn, ZoomOut, Maximize2 } from "lucide-react";

interface Props {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  bn: boolean;
}

export default function ZoomControls({ zoom, onZoomIn, onZoomOut, onFit, bn }: Props) {
  const btn = "grid h-7 w-7 place-items-center rounded text-muted-foreground hover:text-foreground hover:bg-muted transition";
  return (
    <div className="flex items-center gap-0.5 rounded-md border border-border bg-surface/40 px-1 py-0.5">
      <button type="button" className={btn} onClick={onZoomOut} title={bn ? "ছোট করুন" : "Zoom out"}>
        <ZoomOut className="h-3.5 w-3.5" />
      </button>
      <div className="text-[10px] font-mono text-muted-foreground tabular-nums px-1 min-w-[2.2rem] text-center">
        {Math.round(zoom * 100)}%
      </div>
      <button type="button" className={btn} onClick={onZoomIn} title={bn ? "বড় করুন" : "Zoom in"}>
        <ZoomIn className="h-3.5 w-3.5" />
      </button>
      <button type="button" className={btn} onClick={onFit} title={bn ? "ফিট" : "Fit"}>
        <Maximize2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
