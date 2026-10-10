import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCostPresets, saveCostPresets, MODE_LABEL, type CostMode, type CostPreset } from "@/lib/press/costLine";

const clean = (v: string) => v.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/[^\d.]/g, "");

/** Settings list of ready-made costs (lamination, foil, die…). Picking one in a job only copies the values. */
export default function CostPresetsBox() {
  const list = useCostPresets();
  const up = (id: string, p: Partial<CostPreset>) => saveCostPresets(list.map((x) => (x.id === id ? { ...x, ...p } : x)));
  return (
    <div className="space-y-2">
      {list.map((p) => (
        <div key={p.id} className="flex flex-wrap items-center gap-2 rounded-lg border-2 border-border p-2">
          <Input value={p.name} onChange={(e) => up(p.id, { name: e.target.value })} className="h-10 w-48" placeholder="যেমন ম্যাট লেমিনেশন" />
          <select value={p.mode} onChange={(e) => up(p.id, { mode: e.target.value as CostMode })} className="h-10 rounded-md border border-input bg-background px-2 text-sm">
            {(Object.keys(MODE_LABEL) as CostMode[]).map((m) => <option key={m} value={m}>{MODE_LABEL[m]}</option>)}
          </select>
          {p.mode === "fixed" && <Input inputMode="decimal" value={p.amount ?? ""} placeholder="টাকা (খালি রাখা যায়)" onChange={(e) => up(p.id, { amount: clean(e.target.value) })} className="h-10 w-36" />}
          {p.mode === "setup" && <Input inputMode="decimal" value={p.setup ?? ""} placeholder="বানানো ৳" onChange={(e) => up(p.id, { setup: clean(e.target.value) })} className="h-10 w-28" />}
          {p.mode !== "fixed" && <Input inputMode="decimal" value={p.rate ?? ""} placeholder={p.mode === "setup" ? "মারার দর ৳" : "দর ৳"} onChange={(e) => up(p.id, { rate: clean(e.target.value) })} className="h-10 w-28" />}
          {p.mode === "setup" && <Input inputMode="decimal" value={p.runPer ?? ""} placeholder="প্রতি 1000" onChange={(e) => up(p.id, { runPer: clean(e.target.value) })} className="h-10 w-24" />}
          <Button size="icon" variant="ghost" className="ml-auto text-destructive" onClick={() => saveCostPresets(list.filter((x) => x.id !== p.id))}><Trash2 className="h-4 w-4" /></Button>
        </div>
      ))}
      <Button variant="outline" onClick={() => saveCostPresets([...list, { id: Math.random().toString(36).slice(2, 10), name: "", mode: "fixed", amount: "" }])}><Plus className="h-4 w-4" /> খরচ যোগ</Button>
    </div>
  );
}
