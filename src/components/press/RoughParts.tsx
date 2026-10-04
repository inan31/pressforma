import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import BlankCalc from "@/components/press/BlankCalc";
import { newSheet, sheetTotals, type BlankSheet } from "@/lib/press/blank";
import { taka } from "@/lib/press/engine";

type RoughPart = { id: string; sheets: BlankSheet[] };
const notice = (bn: boolean) => bn
  ? "শুধু রাফ হিসাব — অর্ডারের মোট দাম বা কোটেশনে যোগ হবে না।"
  : "Rough calculation only — excluded from order total and quotation.";

export function useRoughParts(orderId: string, scope: string, bn = true) {
  const key = `rough-parts-v1:${orderId}:${scope}`;
  const [parts, setParts] = useState<RoughPart[]>(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(stored) ? stored : [];
    } catch { return []; }
  });
  const [activeId, setActiveId] = useState<string | null>(null);
  const change = (next: RoughPart[]) => {
    setParts(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* storage unavailable */ }
  };
  const add = () => {
    const id = crypto.randomUUID();
    change([...parts, { id, sheets: [newSheet(bn ? "হিসাব 1" : "Sheet 1")] }]);
    setActiveId(id);
  };
  const remove = (id: string) => {
    change(parts.filter((p) => p.id !== id));
    if (activeId === id) setActiveId(null);
  };
  const update = (id: string, sheets: BlankSheet[]) => change(parts.map((p) => p.id === id ? { ...p, sheets } : p));
  const active = parts.find((p) => p.id === activeId);

  return {
    activeId, close: () => setActiveId(null),
    tabs: parts.map((part, i) => (
      <div key={part.id} className="relative min-w-0">
        <Button type="button" variant="outline" onClick={() => setActiveId(part.id)}
          aria-current={activeId === part.id ? "true" : undefined}
          className={`h-full min-h-24 w-full flex-col items-start gap-1 whitespace-normal rounded-md border-[3px] px-3 py-3 pr-9 text-left ${activeId === part.id ? "border-rough bg-rough text-rough-foreground hover:bg-rough hover:text-rough-foreground" : "border-rough/70 bg-rough/10 text-foreground hover:border-rough hover:bg-rough/20"}`}>
          <span className="text-xs font-semibold">{bn ? `রাফ ${i + 1}` : `Rough ${i + 1}`}</span>
          <span className="w-full break-words text-base font-bold">{bn ? "ব্ল্যাংক — রাফ হিসাব" : "Blank — rough calculation"}</span>
          <span className="text-sm font-semibold tabular-nums">{taka(part.sheets.reduce((sum, s) => sum + sheetTotals(s).total, 0))} · {bn ? "মোটে নয়" : "Not in total"}</span>
        </Button>
        <Button type="button" size="icon" variant="outline" onClick={() => remove(part.id)}
          aria-label={bn ? "রাফ হিসাব মুছুন" : "Remove rough calculation"}
          className="absolute right-2 top-2 h-7 w-7 border-2 border-rough bg-card text-rough hover:text-destructive"><X className="h-4 w-4" /></Button>
      </div>
    )),
    addButton: (
      <Button type="button" variant="outline" onClick={add}
        className="h-auto min-h-20 w-full justify-start gap-3 whitespace-normal rounded-md border-2 border-dashed border-rough bg-rough/10 px-3 py-3 text-left hover:border-rough hover:bg-rough/20">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rough text-rough-foreground"><Plus className="h-6 w-6" /></span>
        <span className="min-w-0"><span className="block font-bold text-rough">{bn ? "ব্ল্যাংক — রাফ হিসাব" : "Blank — rough calculation"}</span><span className="block text-xs text-foreground">{notice(bn)}</span></span>
      </Button>
    ),
    editor: active ? (
      <section className="mb-6 space-y-4 rounded-md border-[3px] border-rough bg-rough/10 p-3 sm:p-5">
        <div className="border-b-2 border-rough/50 pb-3">
          <h3 className="text-lg font-bold text-rough">{bn ? "ব্ল্যাংক — রাফ হিসাব" : "Blank — rough calculation"}</h3>
          <p className="text-sm font-semibold text-foreground">{notice(bn)}</p>
        </div>
        <BlankCalc bn={bn} rough sheets={active.sheets} onSheetsChange={(sheets) => update(active.id, sheets)} />
      </section>
    ) : null,
  };
}
