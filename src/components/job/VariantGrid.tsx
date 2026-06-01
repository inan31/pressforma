// Stage 4 + 7 + 11 — variant cards as accessible radio group.
import { useRef } from "react";
import { cn } from "@/lib/utils";
import MiniDiagram from "./MiniDiagram";
import type { JobVariant } from "@/lib/job/variants";
import { formatBDT } from "@/lib/job/cost";

interface Props {
  variants: JobVariant[];
  selectedId: string;
  onSelect: (id: string) => void;
  gripper: number;
  bn?: boolean;
}

export default function VariantGrid({
  variants,
  selectedId,
  onSelect,
  gripper,
  bn,
}: Props) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  if (variants.length === 0) {
    return (
      <div
        role="status"
        className="rounded-lg border border-dashed border-border bg-muted/20 px-4 py-6 text-center text-xs text-muted-foreground"
      >
        {bn ? "কোনো বিকল্প লেআউট পাওয়া যায়নি" : "No alternative layouts available"}
      </div>
    );
  }

  const handleKey = (e: React.KeyboardEvent, idx: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
    const next = (idx + dir + variants.length) % variants.length;
    const nv = variants[next];
    onSelect(nv.id);
    refs.current[nv.id]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={bn ? "বিকল্প লেআউট" : "Layout variants"}
      className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3"
    >
      {variants.map((v, idx) => {
        const selected = v.id === selectedId;
        const hasCost = typeof v.cost === "number";
        return (
          <button
            key={v.id}
            ref={(el) => { refs.current[v.id] = el; }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onSelect(v.id)}
            onKeyDown={(e) => handleKey(e, idx)}
            aria-label={`${bn ? v.labelBn : v.label} — ${v.ups} ups, ${v.sheets} sheets${hasCost ? `, ${formatBDT(v.cost!)}` : ""}`}
            className={cn(
              "group relative flex flex-col gap-2 rounded-lg border-2 bg-background p-2 text-left transition-all min-h-11",
              "hover:border-primary/60 hover:shadow-md",
              selected
                ? "border-primary shadow-md ring-2 ring-primary/20"
                : "border-border",
            )}
          >
            <div className="absolute top-1.5 right-1.5 flex flex-col gap-1 items-end z-10">
              {v.isCheapest && (
                <span className="rounded-full bg-accent text-accent-foreground text-[9px] font-bold px-1.5 py-0.5 leading-none shadow-sm">
                  {bn ? "৳ সস্তা" : "৳ Cheapest"}
                </span>
              )}
              {v.isBest && (
                <span className="rounded-full bg-emerald-500 text-white text-[9px] font-bold px-1.5 py-0.5 leading-none">
                  {bn ? "কম শীট" : "Fewest sheets"}
                </span>
              )}
              {v.isCurrent && (
                <span className="rounded-full bg-primary text-primary-foreground text-[9px] font-bold px-1.5 py-0.5 leading-none">
                  {bn ? "বর্তমান" : "Current"}
                </span>
              )}
            </div>

            <div className="rounded border border-border/60 bg-muted/20 overflow-hidden">
              <MiniDiagram
                sheetW={v.result.chosenStock.w}
                sheetH={v.result.chosenStock.h}
                gripper={gripper}
                perJob={v.result.perJob}
                height={90}
              />
            </div>

            <div className="px-0.5 space-y-0.5">
              <p className="text-[11px] font-semibold leading-tight truncate">
                {bn ? v.labelBn : v.label}
              </p>
              <p className="text-[9px] text-muted-foreground font-mono">
                {v.ups} ups • {v.sheets} {bn ? "শীট" : "sh"} • {v.utilizationPct.toFixed(0)}%
              </p>
              {hasCost && (
                <p
                  className={cn(
                    "text-[10px] font-mono font-bold tabular-nums",
                    v.isCheapest ? "text-accent-foreground" : "text-foreground",
                  )}
                >
                  {formatBDT(v.cost!)}
                  {typeof v.costPerPiece === "number" && (
                    <span className="text-muted-foreground font-normal ml-1">
                      ({v.costPerPiece.toFixed(2)}/{bn ? "পিস" : "pc"})
                    </span>
                  )}
                </p>
              )}
              {v.hint && (
                <p className="text-[9px] text-emerald-600 dark:text-emerald-400 font-medium truncate">
                  ↑ {bn ? v.hint.bn : v.hint.en}
                </p>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
