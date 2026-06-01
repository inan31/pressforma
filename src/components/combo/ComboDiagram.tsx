import { useState, useRef, useCallback } from "react";
import { cn } from "@/lib/utils";
import type { ComboJobResult } from "@/lib/combo";

interface ComboDiagramProps {
  sheetW: number;
  sheetH: number;
  gripper: number;
  perJob: ComboJobResult[];
  bn?: boolean;
}

type TooltipData = {
  jobId: string;
  rectIdx: number;
  clientX: number;
  clientY: number;
  jobName: string;
  allocatedCost: number;
  unitCost: number;
  areaPct: number;
  sheetsNeeded: number;
  upsPerSheet: number;
  surplus: number;
  color: string;
};

export function ComboDiagram({
  sheetW,
  sheetH,
  gripper,
  perJob,
  bn,
}: ComboDiagramProps) {
  const [hovered, setHovered] = useState<TooltipData | null>(null);
  const [locked, setLocked] = useState<TooltipData | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const maxW = 720, maxH = 420;
  if (sheetW <= 0 || sheetH <= 0) {
    return <p className="text-xs text-muted-foreground text-center py-12">No stock defined</p>;
  }
  const scale = Math.min(maxW / sheetW, maxH / sheetH);
  const w = sheetW * scale, h = sheetH * scale;

  const handleEnter = useCallback((
    e: React.MouseEvent<SVGGElement>,
    r: ComboJobResult,
    rectIdx: number
  ) => {
    setHovered({
      jobId: r.job.id,
      rectIdx,
      clientX: e.clientX,
      clientY: e.clientY,
      jobName: r.job.name,
      allocatedCost: r.allocatedCost,
      unitCost: r.unitCost,
      areaPct: r.areaPct,
      sheetsNeeded: r.sheetsNeeded,
      upsPerSheet: r.upsPerSheet,
      surplus: r.surplus,
      color: r.job.color,
    });
  }, []);

  const handleMove = useCallback((e: React.MouseEvent<SVGGElement>) => {
    setHovered((prev) => prev ? { ...prev, clientX: e.clientX, clientY: e.clientY } : null);
  }, []);

  const handleLeave = useCallback(() => {
    setHovered(null);
  }, []);

  const handleClick = useCallback((
    e: React.MouseEvent<SVGGElement>,
    r: ComboJobResult,
    rectIdx: number
  ) => {
    e.stopPropagation();
    const data: TooltipData = {
      jobId: r.job.id,
      rectIdx,
      clientX: e.clientX,
      clientY: e.clientY,
      jobName: r.job.name,
      allocatedCost: r.allocatedCost,
      unitCost: r.unitCost,
      areaPct: r.areaPct,
      sheetsNeeded: r.sheetsNeeded,
      upsPerSheet: r.upsPerSheet,
      surplus: r.surplus,
      color: r.job.color,
    };
    setLocked((prev) => {
      if (prev && prev.jobId === data.jobId && prev.rectIdx === data.rectIdx) {
        return null; // toggle off
      }
      return data;
    });
    setHovered(null);
  }, []);

  const active = locked ?? hovered;

  return (
    <div
      className="flex justify-center relative"
      onClick={() => setLocked(null)}
    >
      <svg
        ref={svgRef}
        width={w + 40}
        height={h + 30}
        viewBox={`0 0 ${w + 40} ${h + 30}`}
        className="max-w-full overflow-visible select-none"
      >
        <g transform="translate(20, 10)">
          {/* Sheet background */}
          <rect
            x={0} y={0} width={w} height={h}
            fill="hsl(var(--background))"
            stroke="hsl(var(--foreground) / 0.6)"
            strokeWidth={1}
          />
          {/* Gripper zone */}
          <rect
            x={0} y={0} width={w} height={gripper * scale}
            fill="hsl(var(--waste) / 0.25)"
          />
          <text
            x={4}
            y={gripper * scale - 2}
            fontSize={8}
            fill="hsl(var(--muted-foreground))"
            fontFamily="JetBrains Mono"
          >
            GRIPPER {gripper}mm
          </text>
          {/* Grid lines for press operator feel */}
          {Array.from({ length: Math.floor(sheetW / 25.4) }).map((_, i) => (
            <line
              key={`v-${i}`}
              x1={i * 25.4 * scale}
              y1={0}
              x2={i * 25.4 * scale}
              y2={h}
              stroke="hsl(var(--foreground) / 0.04)"
              strokeWidth={0.5}
            />
          ))}
          {Array.from({ length: Math.floor(sheetH / 25.4) }).map((_, i) => (
            <line
              key={`h-${i}`}
              x1={0}
              y1={i * 25.4 * scale}
              x2={w}
              y2={i * 25.4 * scale}
              stroke="hsl(var(--foreground) / 0.04)"
              strokeWidth={0.5}
            />
          ))}
          {/* Job rects */}
          {perJob.map((r) =>
            r.rects.map((rect, i) => {
              const isActive = active?.jobId === r.job.id;
              return (
                <g
                  key={`${r.job.id}-${i}`}
                  onMouseEnter={(e) => handleEnter(e, r, i)}
                  onMouseMove={handleMove}
                  onMouseLeave={handleLeave}
                  onClick={(e) => handleClick(e, r, i)}
                  className="cursor-pointer"
                >
                  <rect
                    x={rect.x * scale}
                    y={rect.y * scale}
                    width={rect.w * scale}
                    height={rect.h * scale}
                    fill={r.job.color}
                    fillOpacity={isActive ? 0.6 : 0.3}
                    stroke={r.job.color}
                    strokeWidth={isActive ? 2.5 : 0.8}
                    className="transition-all duration-150"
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
              );
            })
          )}
        </g>
      </svg>

      {/* Floating tooltip — positioned via fixed to viewport to avoid container issues */}
      {active && (
        <div
          className={cn(
            "fixed z-[100] pointer-events-none bg-popover/95 backdrop-blur-sm border border-border rounded-lg p-3 shadow-2xl text-left",
            "animate-in fade-in zoom-in-95 duration-150"
          )}
          style={{
            left: active.clientX,
            top: active.clientY - 16,
            transform: "translate(-50%, -100%)",
          }}
        >
          <div className="flex items-center gap-2 mb-2">
            <div className="h-2.5 w-2.5 rounded-full" style={{ background: active.color }} />
            <p className="font-bold text-sm truncate max-w-[180px]">{active.jobName}</p>
            {locked && (
              <span className="text-[9px] uppercase tracking-wider text-muted-foreground ml-1">
                {bn ? "(লক)" : "(locked)"}
              </span>
            )}
          </div>
          <div className="space-y-1.5 border-t border-border pt-2">
            <div className="flex justify-between gap-5">
              <span className="text-[10px] text-muted-foreground uppercase">{bn ? "অ্যালোকেটেড খরচ" : "Allocated Cost"}</span>
              <span className="text-xs font-bold text-primary">৳{Math.round(active.allocatedCost).toLocaleString()}</span>
            </div>
            <div className="flex justify-between gap-5">
              <span className="text-[10px] text-muted-foreground uppercase">{bn ? "প্রতি পিসের খরচ" : "Unit Cost"}</span>
              <span className="text-xs font-bold text-accent">৳{active.unitCost.toFixed(2)}</span>
            </div>
            <div className="flex justify-between gap-5">
              <span className="text-[10px] text-muted-foreground uppercase">{bn ? "প্লেট এরিয়া" : "Plate Area"}</span>
              <span className="text-xs font-medium">{active.areaPct.toFixed(1)}%</span>
            </div>
            <div className="flex justify-between gap-5">
              <span className="text-[10px] text-muted-foreground uppercase">{bn ? "প্রতি শীটে" : "Per Sheet"}</span>
              <span className="text-xs font-medium">{active.upsPerSheet} ups</span>
            </div>
            <div className="flex justify-between gap-5">
              <span className="text-[10px] text-muted-foreground uppercase">{bn ? "মোট শীট" : "Total Sheets"}</span>
              <span className="text-xs font-medium">{active.sheetsNeeded}</span>
            </div>
            {active.surplus > 0 && (
              <div className="flex justify-between gap-5">
                <span className="text-[10px] text-muted-foreground uppercase">{bn ? "উদ্বৃত্ত" : "Surplus"}</span>
                <span className="text-xs font-medium text-success">+{active.surplus}</span>
              </div>
            )}
          </div>
          <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-popover border-b border-r border-border rotate-45" />
        </div>
      )}
    </div>
  );
}
