// Phase 2 — Ghost rectangles over empty regions of the sheet.
// Clicking a hint places the suggested product (or many of them) in
// that region, calling the provided onPlace callback.

import * as React from "react";
import type { FitHint } from "@/lib/sheet-editor/emptySpace";
import type { ProductDef } from "@/lib/sheet-editor/types";

interface Props {
  hints: FitHint[];
  products: ProductDef[];
  pxPerIn: number;
  bn: boolean;
  onPlace: (hint: FitHint, fillAll: boolean) => void;
}

export default function EmptySpaceHints({ hints, products, pxPerIn, bn, onPlace }: Props) {
  if (hints.length === 0) return null;
  return (
    <g pointerEvents="all">
      {hints.map((h, idx) => {
        const prod = products.find((p) => p.id === h.productId);
        if (!prod) return null;
        const x = h.rect.x * pxPerIn;
        const y = h.rect.y * pxPerIn;
        const w = h.rect.w * pxPerIn;
        const hpx = h.rect.h * pxPerIn;
        const labelText = `${h.count} × ${prod.name.slice(0, 12)}`;
        const showLabel = w > 60 && hpx > 22;
        return (
          <g key={idx} style={{ cursor: "pointer" }}>
            <rect
              x={x} y={y} width={w} height={hpx}
              fill={prod.color} fillOpacity={0.08}
              stroke={prod.color} strokeOpacity={0.55} strokeWidth={1.25} strokeDasharray="4 3"
              onClick={(e) => { e.stopPropagation(); onPlace(h, false); }}
            />
            {/* faint grid showing the fit */}
            {h.cols > 1 && Array.from({ length: h.cols - 1 }, (_, i) => (
              <line key={`vc${i}`}
                x1={(h.rect.x + (i + 1) * h.pieceW) * pxPerIn}
                x2={(h.rect.x + (i + 1) * h.pieceW) * pxPerIn}
                y1={y} y2={y + hpx}
                stroke={prod.color} strokeOpacity={0.25} strokeDasharray="2 3" />
            ))}
            {h.rows > 1 && Array.from({ length: h.rows - 1 }, (_, i) => (
              <line key={`hr${i}`}
                x1={x} x2={x + w}
                y1={(h.rect.y + (i + 1) * h.pieceH) * pxPerIn}
                y2={(h.rect.y + (i + 1) * h.pieceH) * pxPerIn}
                stroke={prod.color} strokeOpacity={0.25} strokeDasharray="2 3" />
            ))}
            {showLabel && (
              <g pointerEvents="none">
                <rect
                  x={x + 4} y={y + 4}
                  width={Math.min(w - 8, labelText.length * 6 + 14)} height={16}
                  rx={3} fill="#0f172a" fillOpacity={0.78}
                />
                <text x={x + 11} y={y + 16} fontSize={10} fill="#fff" fontWeight={600}>
                  {labelText}
                </text>
              </g>
            )}
            {/* fill-all button if >1 */}
            {h.count > 1 && showLabel && (
              <g style={{ cursor: "pointer" }} onClick={(e) => { e.stopPropagation(); onPlace(h, true); }}>
                <rect
                  x={x + w - 56} y={y + 4} width={52} height={16} rx={3}
                  fill={prod.color} fillOpacity={0.92}
                />
                <text x={x + w - 30} y={y + 16} fontSize={10} fill="#fff" fontWeight={700} textAnchor="middle">
                  {bn ? `সব ${h.count}` : `Fill ${h.count}`}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}
