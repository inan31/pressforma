// Stage 4 + 7 — 4 layout thumbnail cards w/ optional ৳ chip. Click to switch.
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
  if (variants.length === 0) return null;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {variants.map((v) => {
        const selected = v.id === selectedId;
        const hasCost = typeof v.cost === "number";
        return (
          <button
            key={v.id}
            type="button"
            onClick={() => onSelect(v.id)}
            className={cn(
              "group relative flex flex-col gap-2 rounded-lg border-2 bg-background p-2 text-left transition-all",
              "hover:border-primary/60 hover:shadow-md",
              selected
                ? "border-primary shadow-md ring-2 ring-primary/20"
                : "border-border",
            )}
          >
            {/* badges */}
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

            {/* thumbnail */}
            <div className="rounded border border-border/60 bg-muted/20 overflow-hidden">
              <MiniDiagram
                sheetW={v.result.chosenStock.w}
                sheetH={v.result.chosenStock.h}
                gripper={gripper}
                perJob={v.result.perJob}
                height={90}
              />
            </div>

            {/* label */}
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
