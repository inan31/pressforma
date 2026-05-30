// Solution360-style 4-size snapshot — Small / Quarter / Half / Full side-by-side.
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Scenario } from "@/lib/brain/scenarios";

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.round(n));
}
function fmt2(n: number) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(n);
}

export type SnapshotCol = {
  key: string;
  header: { en: string; bn: string };
  sub: { en: string; bn: string };
  scenario: Scenario | undefined;
};

export default function SnapshotTable({
  cols,
  selectedKey,
  onSelect,
  bn,
}: {
  cols: SnapshotCol[];
  selectedKey: string;
  onSelect: (key: string) => void;
  bn: boolean;
}) {
  const feasible = cols.filter((c) => c.scenario?.feasible);
  const cheapest = feasible.length
    ? feasible.reduce((a, b) =>
        (a.scenario!.cost.total < b.scenario!.cost.total ? a : b),
      )
    : null;

  const rows: { label: { en: string; bn: string }; get: (s: Scenario) => string; bold?: boolean }[] = [
    { label: { en: "Ups / sheet", bn: "Ups / শিট" }, get: (s) => `${s.ups}${s.rotated ? " ↻" : ""}` },
    { label: { en: "Sheets to run", bn: "শিট চালাবে" }, get: (s) => fmt(s.sheetsToRun) },
    { label: { en: "23×36 buy", bn: "23×36 কিনতে" }, get: (s) => fmt(s.fullSheetsConsumed) },
    { label: { en: "Plates", bn: "প্লেট" }, get: (s) => `${s.cost.plates}` },
    { label: { en: "Paper ৳", bn: "কাগজ ৳" }, get: (s) => `৳${fmt(s.cost.paperCost)}` },
    { label: { en: "Plate ৳", bn: "প্লেট ৳" }, get: (s) => `৳${fmt(s.cost.plateCost)}` },
    { label: { en: "Printing ৳", bn: "প্রিন্টিং ৳" }, get: (s) => `৳${fmt(s.cost.impressionCost)}` },
    { label: { en: "Cutting ৳", bn: "কাটিং ৳" }, get: (s) => `৳${fmt(s.cost.cuttingCost)}` },
    { label: { en: "TOTAL", bn: "মোট" }, get: (s) => `৳${fmt(s.cost.total)}`, bold: true },
    { label: { en: "Per piece", bn: "প্রতি পিস" }, get: (s) => `৳${fmt2(s.cost.perPiece)}` },
  ];

  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-background/40">
      <table className="w-full text-xs md:text-sm">
        <thead className="bg-muted/40">
          <tr>
            <th className="py-2.5 px-3 text-left text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
              {bn ? "বিস্তারিত" : "Details"}
            </th>
            {cols.map((c) => {
              const isCheap = cheapest?.key === c.key;
              const isSel = selectedKey === c.key;
              const feas = c.scenario?.feasible;
              return (
                <th
                  key={c.key}
                  onClick={() => feas && onSelect(c.key)}
                  className={cn(
                    "py-2.5 px-3 text-center transition cursor-pointer border-l border-border/50",
                    isSel && "bg-primary/8",
                    isCheap && "bg-warning/10",
                    !feas && "opacity-40 cursor-not-allowed",
                  )}
                >
                  <div className="flex items-center justify-center gap-1">
                    {isCheap && <Star className="h-3.5 w-3.5 fill-warning text-warning" />}
                    <span className="font-display font-bold text-sm leading-tight">
                      {bn ? c.header.bn : c.header.en}
                    </span>
                  </div>
                  <div className="text-[10px] text-muted-foreground font-normal mt-0.5">
                    {bn ? c.sub.bn : c.sub.en}
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr key={ri} className={cn("border-t border-border/50", row.bold && "bg-muted/20")}>
              <td className={cn("py-2 px-3 text-muted-foreground", row.bold && "font-bold text-foreground")}>
                {bn ? row.label.bn : row.label.en}
              </td>
              {cols.map((c) => {
                const isCheap = cheapest?.key === c.key;
                const isSel = selectedKey === c.key;
                return (
                  <td
                    key={c.key}
                    onClick={() => c.scenario?.feasible && onSelect(c.key)}
                    className={cn(
                      "py-2 px-3 text-center font-mono border-l border-border/50 cursor-pointer",
                      isSel && "bg-primary/8",
                      isCheap && "bg-warning/5",
                      row.bold && (isCheap ? "text-warning font-bold" : "font-bold"),
                      !c.scenario?.feasible && "text-muted-foreground/40",
                    )}
                  >
                    {c.scenario?.feasible ? row.get(c.scenario) : "—"}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
