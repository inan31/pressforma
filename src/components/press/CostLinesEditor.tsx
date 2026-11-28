import { Plus, X } from "lucide-react";
import { boxCalc, toBoxes, useCostGroups, type Boxes, type CostFields, type CostCtx } from "@/lib/press/costLine";

export type CostLineRow = CostFields & { id: string; label: string };

const nid = () => Math.random().toString(36).slice(2, 10);
export const cleanNum = (v: string) => v.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/[।]/g, ".").replace(/[^\d.]/g, "");
const money = (x: number) => `৳${(Math.round(x * 100) / 100).toLocaleString("en-US")}`;
const inp = "w-full min-w-0 rounded-md border border-border bg-background h-11 px-1.5 py-1.5 text-center text-base sm:h-auto sm:text-sm tabular-nums outline-none focus:border-primary";

/** [ ] × [ ] × [ ] × [ ] = [Total] — filled boxes multiply; with none filled, the typed total counts. */
export function BoxRow({ f, total, onChange, needTwo = false, totalLabel = "মোট" }: { f: Boxes; total: string; onChange: (f: Boxes, total: string) => void; needTwo?: boolean; totalLabel?: string }) {
  const r = boxCalc(f, total);
  const filled = f.filter((x) => x.trim() !== "").length;
  const auto = filled > 0;
  // Settings rates: one box is only a rate — the total shows once a second box is filled.
  const shown = auto ? (needTwo && filled < 2 ? "" : String(+r.amount.toPrecision(10))) : total;
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 sm:flex sm:gap-1">
      {f.map((v, i) => (
        <span key={i} className={`flex min-w-0 flex-1 items-center gap-1 ${i % 2 === 1 ? "col-span-2 sm:col-span-1" : ""}`}>
          <input inputMode="decimal" className={inp} value={v} onChange={(e) => { const nf = [...f] as Boxes; nf[i] = cleanNum(e.target.value); onChange(nf, total); }} />
          <span className={`text-muted-foreground ${i === 3 ? "hidden sm:inline" : ""}`}>{i < 3 ? "×" : "="}</span>
        </span>
      ))}
      <input inputMode="decimal" aria-label={totalLabel} className={`${inp} col-span-3 h-11 border-2 border-primary font-semibold sm:h-auto sm:flex-[1.4]`}
        value={shown} placeholder={totalLabel}
        onChange={(e) => onChange(["", "", "", ""], cleanNum(e.target.value))} />
    </div>
  );
}

/** Universal cost box used everywhere: name, pick from Settings, 4 multiply boxes + total. */
export default function CostLinesEditor<T extends CostLineRow>({ lines, onChange, ctx, addLabel = "খরচ যোগ" }: {
  lines: T[]; onChange: (l: T[]) => void; ctx: CostCtx; addLabel?: string;
}) {
  const groups = useCostGroups();
  const presets = groups.flatMap((g) => g.items);
  const norm = (l: T): T => { const b = toBoxes(l, ctx); return { id: l.id, label: l.label, presetId: l.presetId, f: b.f, total: b.total } as T; };
  const set = (id: string, p: Partial<CostLineRow>) => onChange(lines.map((l) => (l.id === id ? ({ ...norm(l), ...p } as T) : l)));
  const pick = (id: string, pid: string) => {
    const p = presets.find((x) => x.id === pid);
    if (!p) return set(id, { presetId: "" });
    set(id, { presetId: p.id, label: p.name, f: [...p.f] as Boxes, total: p.total ?? "" });
  };
  return (
    <div className="space-y-2">
      {lines.map((raw, li) => {
        const tone = `var(--${["piece", "combo", "work-blue", "rough", "accent", "home-icon-red"][li % 6]})`;
        const b = toBoxes(raw, ctx);
        return (
          <div key={raw.id} className="relative mt-4 space-y-1.5 rounded-lg border-2 border-l-[8px] p-3 pt-4 first:mt-3 sm:p-2 sm:pt-4" style={{ borderColor: `hsl(${tone})` }}>
            <span className="absolute -top-3 left-2 rounded-full px-2.5 py-0.5 text-xs font-bold shadow" style={{ background: `hsl(${tone})`, color: "hsl(var(--primary-foreground))" }}>খরচ {li + 1}</span>
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center">
              <input className="h-11 sm:h-auto w-full min-w-0 rounded-md border border-border bg-background px-2 py-1.5 text-sm outline-none focus:border-primary" value={raw.label} placeholder="নিজের খরচ" onChange={(e) => set(raw.id, { label: e.target.value })} />
              <select className="h-11 w-full shrink-0 rounded-md border border-border bg-background px-2 py-1.5 text-sm sm:h-auto sm:w-32 sm:text-xs" value={raw.presetId ?? ""} onChange={(e) => pick(raw.id, e.target.value)}>
                <option value="">সেটিং থেকে নিন…</option>
                {groups.map((g) => <optgroup key={g.id} label={g.name + (g.id.startsWith("c:") ? " (বাজারদর)" : "")}>{g.items.filter((p) => p.name.trim()).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>)}
              </select>
              <button type="button" aria-label="মুছুন" onClick={() => onChange(lines.filter((x) => x.id !== raw.id))} className="inline-flex h-10 shrink-0 items-center justify-center gap-1 self-end rounded-md bg-destructive px-3 text-sm font-semibold text-destructive-foreground sm:h-8 sm:w-8 sm:bg-transparent sm:px-0 sm:text-muted-foreground sm:hover:text-destructive"><X className="h-4 w-4" /><span className="sm:hidden">মুছুন</span></button>
            </div>
            <BoxRow f={b.f} total={b.total} onChange={(f, total) => set(raw.id, { f, total })} />
            <div className="text-right text-sm"><b className="tabular-nums">{money(boxCalc(b.f, b.total).amount)}</b></div>
          </div>
        );
      })}
      <button type="button" onClick={() => onChange([...lines, { id: nid(), label: "নিজের খরচ", f: ["", "", "", ""], total: "" } as T])}
        className="inline-flex items-center gap-1 rounded-md border border-dashed border-border px-2.5 py-1.5 text-xs hover:bg-muted">
        <Plus className="h-3.5 w-3.5" /> {addLabel}
      </button>
      <p className="text-[10px] text-muted-foreground">যে ঘরে সংখ্যা দেবেন শুধু সেগুলো গুণ হবে। কোনো ঘর না ভরে শুধু মোটে টাকা লিখলেও হবে।</p>
    </div>
  );
}
