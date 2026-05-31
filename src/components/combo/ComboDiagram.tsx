import { useState } from "react";
import { cn } from "@/lib/utils";
import type { ComboJobResult } from "@/lib/combo";

interface ComboDiagramProps {
  sheetW: number;
  sheetH: number;
  gripper: number;
  perJob: ComboJobResult[];
  bn?: boolean;
}

export function ComboDiagram({
  sheetW,
  sheetH,
  gripper,
  perJob,
  bn
}: ComboDiagramProps) {
  const [hoveredRect, setHoveredRect] = useState<{
    jobId: string;
    rectIdx: number;
    x: number;
    y: number;
    jobName: string;
    allocatedCost: number;
    unitCost: number;
    areaPct: number;
  } | null>(null);

  const maxW = 720, maxH = 420;
  if (sheetW <= 0 || sheetH <= 0) {
    return <p className="text-xs text-muted-foreground text-center py-12">No stock defined</p>;
  }
  const scale = Math.min(maxW / sheetW, maxH / sheetH);
  const w = sheetW * scale, h = sheetH * scale;

  return (
    <div className="flex justify-center relative">
      <svg width={w + 40} height={h + 30} viewBox={`0 0 ${w + 40} ${h + 30}`} className="max-w-full overflow-visible">
        <g transform="translate(20, 10)">
          <rect x={0} y={0} width={w} height={h} fill="hsl(var(--background))" stroke="hsl(var(--foreground) / 0.6)" strokeWidth={1} />
          <rect x={0} y={0} width={w} height={gripper * scale} fill="hsl(var(--waste) / 0.25)" />
          <text x={4} y={gripper * scale - 2} fontSize={8} fill="hsl(var(--muted-foreground))" fontFamily="JetBrains Mono">
            GRIPPER {gripper}mm
          </text>
          {perJob.map((r) =>
            r.rects.map((rect, i) => (
              <g 
                key={`${r.job.id}-${i}`}
                onMouseEnter={(e) => {
                  const svg = e.currentTarget.ownerSVGElement;
                  if (!svg) return;
                  const point = svg.createSVGPoint();
                  point.x = (rect.x + rect.w/2) * scale + 20;
                  point.y = (rect.y + rect.h/2) * scale + 10;
                  const ctm = svg.getScreenCTM();
                  if (!ctm) return;
                  const screenPoint = point.matrixTransform(ctm);
                  
                  setHoveredRect({
                    jobId: r.job.id,
                    rectIdx: i,
                    x: (rect.x + rect.w/2) * scale + 20,
                    y: rect.y * scale,
                    jobName: r.job.name,
                    allocatedCost: r.allocatedCost,
                    unitCost: r.unitCost,
                    areaPct: r.areaPct,
                  });
                }}
                onMouseLeave={() => setHoveredRect(null)}
                className="cursor-help"
              >
                <rect
                  x={rect.x * scale}
                  y={rect.y * scale}
                  width={rect.w * scale}
                  height={rect.h * scale}
                  fill={r.job.color}
                  fillOpacity={hoveredRect?.jobId === r.job.id ? 0.6 : 0.3}
                  stroke={r.job.color}
                  strokeWidth={hoveredRect?.jobId === r.job.id ? 2 : 0.8}
                  className="transition-all"
                />
                {rect.w * scale > 40 && rect.h * scale > 20 && (
                  <text
                    x={rect.x * scale + (rect.w * scale) / 2}
                    y={rect.y * scale + (rect.h * scale) / 2}
                    fontSize={Math.max(6, Math.min(9, rect.w * scale / 8))}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="hsl(var(--foreground))"
                    fontFamily="JetBrains Mono"
                    className="pointer-events-none select-none"
                  >
                    {r.job.name}
                  </text>
                )}
              </g>
            ))
          )}
        </g>
      </svg>

      {/* Tooltip */}
      {hoveredRect && (
        <div 
          className="absolute z-50 pointer-events-none bg-popover/95 backdrop-blur-sm border border-border rounded-lg p-3 shadow-xl text-left animate-in fade-in zoom-in duration-150"
          style={{ 
            left: hoveredRect.x,
            top: hoveredRect.y - 10,
            transform: 'translate(-50%, -100%)'
          }}
        >
          <div className="flex items-center gap-2 mb-2">
            <div className="h-2 w-2 rounded-full" style={{ background: perJob.find(j => j.job.id === hoveredRect.jobId)?.job.color }} />
            <p className="font-bold text-sm truncate max-w-[150px]">{hoveredRect.jobName}</p>
          </div>
          <div className="space-y-1.5 border-t border-border pt-2">
            <div className="flex justify-between gap-4">
              <span className="text-[10px] text-muted-foreground uppercase">{bn ? "অ্যালোকেটেড খরচ" : "Allocated Cost"}</span>
              <span className="text-xs font-bold text-primary">৳{Math.round(hoveredRect.allocatedCost).toLocaleString()}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[10px] text-muted-foreground uppercase">{bn ? "প্রতি পিসের খরচ" : "Unit Cost"}</span>
              <span className="text-xs font-bold text-accent">৳{hoveredRect.unitCost.toFixed(2)}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[10px] text-muted-foreground uppercase">{bn ? "প্লেট এরিয়া" : "Plate Area"}</span>
              <span className="text-xs font-medium">{hoveredRect.areaPct.toFixed(1)}%</span>
            </div>
          </div>
          <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-popover border-b border-r border-border rotate-45" />
        </div>
      )}
    </div>
  );
}