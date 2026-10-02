import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { newId, num, type ItemExtra } from "@/lib/gang/compute";

const money = (n: number) => `৳${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

/** One product's own costs (binding, lamination...). Per piece × pieces, or a fixed total. */
export default function ExtrasEditor({ extras, pieces, onChange }: { extras: ItemExtra[]; pieces: number; onChange: (x: ItemExtra[]) => void }) {
  const upd = (id: string, patch: Partial<ItemExtra>) => onChange(extras.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  return (
    <div className="space-y-1.5">
      {extras.map((e) => (
        <div key={e.id} className="flex flex-wrap items-center gap-2">
          <Input value={e.label} placeholder="যেমন বাইন্ডিং, ল্যামিনেশন" onChange={(ev) => upd(e.id, { label: ev.target.value })} className="h-8 w-44 text-sm" />
          <Input inputMode="decimal" value={e.amount} placeholder="টাকা" onChange={(ev) => upd(e.id, { amount: ev.target.value })} className="h-8 w-20 text-sm" />
          <div className="inline-flex rounded-md border border-border overflow-hidden text-[11px]">
            {([["piece", "প্রতি পিস"], ["total", "মোট"]] as const).map(([p, label]) => (
              <button key={p} type="button" onClick={() => upd(e.id, { per: p })} className={`px-2 py-1 ${e.per === p ? "bg-primary text-primary-foreground" : "bg-background hover:bg-muted"}`}>{label}</button>
            ))}
          </div>
          {e.per === "piece" && num(e.amount) > 0 && <span className="text-xs text-muted-foreground">= {money(num(e.amount) * pieces)}</span>}
          <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => onChange(extras.filter((x) => x.id !== e.id))}><Trash2 className="h-3.5 w-3.5" /></Button>
        </div>
      ))}
      <Button type="button" size="sm" variant="outline" className="border-primary text-primary" onClick={() => onChange([...extras, { id: newId(), label: "", amount: "", per: "piece" }])}>
        <Plus className="h-4 w-4" /> খরচ যোগ
      </Button>
    </div>
  );
}

/** Sum of a product's own costs. */
export function extrasTotal(extras: ItemExtra[] | undefined, pieces: number) {
  return (extras ?? []).reduce((a, e) => a + (e.per === "piece" ? num(e.amount) * pieces : num(e.amount)), 0);
}
