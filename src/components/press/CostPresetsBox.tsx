import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCostPresets, saveCostPresets, type CostPreset } from "@/lib/press/costLine";
import { BoxRow } from "@/components/press/CostLinesEditor";

/** Settings list of ready-made costs. Each is the same 4-box + total; picking in a job only copies values. */
export default function CostPresetsBox() {
  const list = useCostPresets();
  const up = (id: string, p: Partial<CostPreset>) => saveCostPresets(list.map((x) => (x.id === id ? { ...x, ...p } : x)));
  return (
    <div className="space-y-2">
      {list.map((p) => (
        <div key={p.id} className="space-y-2 rounded-lg border-2 border-border p-2">
          <div className="flex items-center gap-2">
            <Input value={p.name} onChange={(e) => up(p.id, { name: e.target.value })} className="h-10" placeholder="যেমন ম্যাট লেমিনেশন" />
            <Button size="icon" variant="ghost" className="text-destructive" onClick={() => saveCostPresets(list.filter((x) => x.id !== p.id))}><Trash2 className="h-4 w-4" /></Button>
          </div>
          <BoxRow f={p.f} total={p.total ?? ""} onChange={(f, total) => up(p.id, { f, total })} />
        </div>
      ))}
      <Button variant="outline" onClick={() => saveCostPresets([...list, { id: Math.random().toString(36).slice(2, 10), name: "", f: ["", "", "", ""], total: "" }])}><Plus className="h-4 w-4" /> খরচ যোগ</Button>
    </div>
  );
}
