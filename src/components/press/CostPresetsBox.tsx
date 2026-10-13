import { Plus, Trash2, ArrowUp, ArrowDown, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCostGroups, saveCostGroups, type CostGroup, type CostPreset } from "@/lib/press/costLine";
import { isCentral } from "@/lib/central";
import { BoxRow } from "@/components/press/CostLinesEditor";

const nid = () => Math.random().toString(36).slice(2, 10);
const mv = <T,>(l: T[], i: number, d: number) => { const j = i + d; if (j < 0 || j >= l.length) return l; const c = [...l]; [c[i], c[j]] = [c[j], c[i]]; return c; };

/** Grouped cost editor (ভাগ → জিনিস). Used by member Settings and the owner's central editor. */
export function CostGroupsEditor({ groups, onChange }: { groups: CostGroup[]; onChange: (g: CostGroup[]) => void }) {
  const patch = (gid: string, p: Partial<CostGroup>) => onChange(groups.map((g) => (g.id === gid ? { ...g, ...p } : g)));
  const upItem = (g: CostGroup, id: string, p: Partial<CostPreset>) => patch(g.id, { items: g.items.map((x) => (x.id === id ? { ...x, ...p } : x)) });
  return (
    <div className="space-y-3">
      {groups.map((g, gi) => (
        <div key={g.id} className="space-y-2 rounded-xl border-2 border-primary/30 p-3">
          <div className="flex items-center gap-1">
            <Input value={g.name} onChange={(e) => patch(g.id, { name: e.target.value })} className="h-10 font-bold" placeholder="ভাগের নাম, যেমন লেমিনেশন" />
            <Button size="icon" variant="ghost" aria-label="উপরে" onClick={() => onChange(mv(groups, gi, -1))}><ArrowUp className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" aria-label="নিচে" onClick={() => onChange(mv(groups, gi, 1))}><ArrowDown className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" className="text-destructive" aria-label="ভাগ মুছুন" onClick={() => { if (window.confirm("পুরো ভাগ মুছবেন?")) onChange(groups.filter((x) => x.id !== g.id)); }}><Trash2 className="h-4 w-4" /></Button>
          </div>
          {g.items.map((p, i) => (
            <div key={p.id} className="ml-2 space-y-2 rounded-lg border border-border p-2">
              <div className="flex items-center gap-1">
                <Input value={p.name} onChange={(e) => upItem(g, p.id, { name: e.target.value })} className="h-9" placeholder="যেমন ম্যাট লেমিনেশন" />
                <Button size="icon" variant="ghost" aria-label="উপরে" onClick={() => patch(g.id, { items: mv(g.items, i, -1) })}><ArrowUp className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" aria-label="নিচে" onClick={() => patch(g.id, { items: mv(g.items, i, 1) })}><ArrowDown className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" className="text-destructive" aria-label="মুছুন" onClick={() => patch(g.id, { items: g.items.filter((x) => x.id !== p.id) })}><Trash2 className="h-4 w-4" /></Button>
              </div>
              <BoxRow f={p.f} total={p.total ?? ""} onChange={(f, total) => upItem(g, p.id, { f, total })} />
            </div>
          ))}
          <Button size="sm" variant="outline" className="ml-2" onClick={() => patch(g.id, { items: [...g.items, { id: nid(), name: "", f: ["", "", "", ""], total: "" }] })}><Plus className="h-4 w-4" /> এই ভাগে জিনিস যোগ</Button>
        </div>
      ))}
      <Button variant="outline" onClick={() => onChange([...groups, { id: nid(), name: "নতুন ভাগ", items: [] }])}><Plus className="h-4 w-4" /> নতুন ভাগ</Button>
    </div>
  );
}

/** Member Settings: read-only বাজারদর groups on top (with copy), own editable groups below. */
export default function CostPresetsBox() {
  const all = useCostGroups();
  const central = all.filter(isCentral), own = all.filter((g) => !isCentral(g));
  const copy = (g: CostGroup) => saveCostGroups([...own, { id: nid(), name: g.name + " (নিজের)", items: g.items.map((i) => ({ ...i, id: nid(), f: [...i.f] as CostPreset["f"] })) }]);
  return (
    <div className="space-y-4">
      {central.map((g) => (
        <div key={g.id} className="space-y-1 rounded-xl border-2 border-accent/50 bg-accent/5 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><strong>{g.name} <span className="ml-1 rounded bg-accent px-1.5 py-0.5 text-[10px] text-accent-foreground">বাজারদর</span></strong>
            <Button size="sm" variant="outline" onClick={() => copy(g)}><Copy className="h-4 w-4" /> নিজের কপি বানান</Button></div>
          {g.items.map((i) => <p key={i.id} className="text-sm">• {i.name} <span className="text-muted-foreground tabular-nums">{i.f.filter(Boolean).join(" × ") || i.total}</span></p>)}
        </div>
      ))}
      <CostGroupsEditor groups={own} onChange={saveCostGroups} />
    </div>
  );
}
