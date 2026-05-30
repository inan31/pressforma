import { Star, AlertTriangle, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Scenario } from "@/lib/brain/scenarios";

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.round(n));
}
function fmt2(n: number) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(n);
}

export default function ScenarioTable({
  scenarios,
  cheapestId,
  baselineTotal,
  selectedId,
  onSelect,
  bn,
}: {
  scenarios: Scenario[];
  cheapestId: string | null;
  baselineTotal: number;
  selectedId: string;
  onSelect: (id: string) => void;
  bn: boolean;
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-background/40">
      <table className="w-full text-xs md:text-sm">
        <thead className="bg-muted/40">
          <tr className="text-left text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
            <th className="py-2 px-2 w-8"></th>
            <th className="py-2 px-2">#</th>
            <th className="py-2 px-2">{bn ? "কৌশল" : "Strategy"}</th>
            <th className="py-2 px-2 text-right">Ups</th>
            <th className="py-2 px-2 text-right">{bn ? "শিট" : "Sheets"}</th>
            <th className="py-2 px-2 text-right">{bn ? "প্লেট" : "Plate"}</th>
            <th className="py-2 px-2 text-right">{bn ? "কাগজ" : "Paper"}</th>
            <th className="py-2 px-2 text-right">{bn ? "ছাপা" : "Impr"}</th>
            <th className="py-2 px-2 text-right">{bn ? "কাটিং" : "Cut"}</th>
            <th className="py-2 px-2 text-right font-bold">{bn ? "মোট ৳" : "Total ৳"}</th>
            <th className="py-2 px-2 text-right">৳/pc</th>
            <th className="py-2 px-2 text-right">{bn ? "সঞ্চয়" : "Save"}</th>
          </tr>
        </thead>
        <tbody>
          {scenarios.map((s) => {
            const isCheap = s.id === cheapestId;
            const isSel = s.id === selectedId;
            const saved = baselineTotal - s.cost.total;
            return (
              <tr
                key={s.id}
                onClick={() => onSelect(s.id)}
                className={cn(
                  "border-t border-border/50 cursor-pointer transition",
                  isSel ? "bg-primary/8" : "hover:bg-muted/30",
                  !s.feasible && "opacity-50"
                )}
              >
                <td className="px-2 py-2">
                  {isCheap && <Star className="h-3.5 w-3.5 fill-warning text-warning" />}
                </td>
                <td className="px-2 py-2 font-mono font-bold">{s.rank}</td>
                <td className="px-2 py-2">
                  <div className="font-semibold text-foreground leading-tight">{s.title}</div>
                  <div className="text-[10px] text-muted-foreground leading-tight mt-0.5">{s.strategy}</div>
                  {s.warnings.length > 0 && (
                    <div className="flex items-center gap-1 mt-1 text-[10px] text-warning">
                      <AlertTriangle className="h-3 w-3" />
                      {s.warnings.join(" · ")}
                    </div>
                  )}
                </td>
                <td className="px-2 py-2 text-right font-mono">{s.ups}</td>
                <td className="px-2 py-2 text-right font-mono">{fmt(s.sheetsToRun)}</td>
                <td className="px-2 py-2 text-right font-mono">{fmt(s.cost.plateCost)}</td>
                <td className="px-2 py-2 text-right font-mono">{fmt(s.cost.paperCost)}</td>
                <td className="px-2 py-2 text-right font-mono">{fmt(s.cost.impressionCost)}</td>
                <td className="px-2 py-2 text-right font-mono">{fmt(s.cost.cuttingCost)}</td>
                <td className={cn("px-2 py-2 text-right font-mono font-bold", isCheap && "text-warning")}>
                  ৳{fmt(s.cost.total)}
                </td>
                <td className="px-2 py-2 text-right font-mono text-muted-foreground">৳{fmt2(s.cost.perPiece)}</td>
                <td className="px-2 py-2 text-right font-mono">
                  {!s.feasible ? (
                    <X className="h-3 w-3 inline text-destructive" />
                  ) : saved > 0 ? (
                    <span className="text-success">−৳{fmt(saved)}</span>
                  ) : saved < 0 ? (
                    <span className="text-destructive">+৳{fmt(-saved)}</span>
                  ) : (
                    <Check className="h-3 w-3 inline text-muted-foreground" />
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
