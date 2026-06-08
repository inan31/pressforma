// Phase 2 — Cutting overlay: dashed lines + numbered badges.

import * as React from "react";
import type { CutLine } from "@/lib/sheet-editor/cuttingAnalyzer";

interface Props {
  cuts: CutLine[];
  pxPerIn: number;
}

export default function CuttingOverlay({ cuts, pxPerIn }: Props) {
  if (cuts.length === 0) return null;
  return (
    <g pointerEvents="none">
      {cuts.map((c, i) => {
        if (c.orientation === "h") {
          const y = c.pos * pxPerIn;
          return (
            <g key={i}>
              <line x1={c.from * pxPerIn} y1={y} x2={c.to * pxPerIn} y2={y}
                stroke="#0ea5e9" strokeWidth={1.5} strokeDasharray="6 4" opacity={0.85} />
              <circle cx={c.from * pxPerIn + 10} cy={y} r={8} fill="#0ea5e9" />
              <text x={c.from * pxPerIn + 10} y={y + 3} fontSize={10} fontWeight={700} textAnchor="middle" fill="#fff">{c.order}</text>
            </g>
          );
        }
        const x = c.pos * pxPerIn;
        return (
          <g key={i}>
            <line x1={x} y1={c.from * pxPerIn} x2={x} y2={c.to * pxPerIn}
              stroke="#0ea5e9" strokeWidth={1.5} strokeDasharray="6 4" opacity={0.85} />
            <circle cx={x} cy={c.from * pxPerIn + 10} r={8} fill="#0ea5e9" />
            <text x={x} y={c.from * pxPerIn + 13} fontSize={10} fontWeight={700} textAnchor="middle" fill="#fff">{c.order}</text>
          </g>
        );
      })}
    </g>
  );
}
