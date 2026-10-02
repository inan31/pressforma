import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { newId, num, type ItemExtra } from "@/lib/gang/compute";

const money = (n: number) => `৳${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

/** One product's own costs (binding, lamination...). Per piece × pieces, or a fixed total. */
export default function ExtrasEditor({ extras, pieces, onChange }: { extras: ItemExtra[]; pieces: number; onChange: (x: ItemExtra[]) => void }) {
  const upd = (id: string, patch: Partial<ItemExtra>) => onChange(extras.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const cutting = extras.find((e) => e.label === "কাটিং চার্জ" && e.per === "total");
  const others = extras.filter((e) => e !== cutting);
  const setCutting = (amount: string) => {
    if (cutting) onChange(extras.map((e) => e.id === cutting.id ? { ...e, amount } : e));
    else if (amount) onChange([...extras, { id: newId(), label: "কাটিং চার্জ", amount, per: "total" }]);
  };
  return (
    <div className="space-y-3">
      <h3 className="text-xs font-bold text-muted-foreground">৬. অন্যান্য</h3>
      <label className="block text-xs text-muted-foreground">
        কাটিং চার্জ (৳)
        <Input inputMode="decimal" value={cutting?.amount ?? ""} onChange={(ev) => setCutting(ev.target.value)} className="mt-1 h-10 w-full text-sm text-foreground" />
      </label>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">অন্যান্য চার্জ</span>
        <Button type="button" size="sm" variant="outline" className="h-8 px-2 text-xs" onClick={() => onChange([...extras, { id: newId(), label: "", amount: "", per: "piece" }])}>
          <Plus className="h-3.5 w-3.5" /> নতুন লাইন
        </Button>
      </div>
      {others.length === 0 && <p className="text-xs text-muted-foreground">কোনো লাইন নেই। ইচ্ছেমতো নাম দিয়ে যোগ করুন (ডেলিভারি, ডাই, প্যাকিং…)।</p>}
      {others.map((e) => (
        <div key={e.id} className="flex flex-wrap items-center gap-2">
          <Input value={e.label} placeholder="যেমন বাইন্ডিং, ল্যামিনেশন" aria-label="খরচের নাম" onChange={(ev) => upd(e.id, { label: ev.target.value })} className="h-9 min-w-[150px] flex-1 text-sm" />
          <Input inputMode="decimal" value={e.amount} placeholder="টাকা" aria-label="খরচের টাকা" onChange={(ev) => upd(e.id, { amount: ev.target.value })} className="h-9 w-20 text-sm" />
          <div className="inline-flex overflow-hidden rounded-md border border-border text-xs">
            {([["piece", "প্রতি পিস"], ["total", "মোট"]] as const).map(([p, label]) => (
              <Button key={p} type="button" variant="ghost" size="sm" onClick={() => upd(e.id, { per: p })} className={`h-9 rounded-none px-2 text-xs shadow-none ${e.per === p ? "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground" : "bg-background"}`}>{label}</Button>
            ))}
          </div>
          <Button type="button" size="icon" variant="ghost" className="h-9 w-9 text-destructive" aria-label="খরচের লাইন মুছুন" onClick={() => onChange(extras.filter((x) => x.id !== e.id))}><Trash2 className="h-4 w-4" /></Button>
          {e.per === "piece" && num(e.amount) > 0 && <span className="basis-full text-xs text-muted-foreground">= {money(num(e.amount) * pieces)}</span>}
        </div>
      ))}
    </div>
  );
}

/** Sum of a product's own costs. */
export function extrasTotal(extras: ItemExtra[] | undefined, pieces: number) {
  return (extras ?? []).reduce((a, e) => a + (e.per === "piece" ? num(e.amount) * pieces : num(e.amount)), 0);
}
