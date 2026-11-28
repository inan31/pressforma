import { Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCostGroups, saveCostGroups, type CostGroup, type CostPreset } from "@/lib/press/costLine";
import { isCentral } from "@/lib/central";
import { BoxRow } from "@/components/press/CostLinesEditor";

const nid = () => Math.random().toString(36).slice(2, 10);
const mv = <T,>(l: T[], i: number, d: number) => { const j = i + d; if (j < 0 || j >= l.length) return l; const c = [...l]; [c[i], c[j]] = [c[j], c[i]]; return c; };

/** Grouped cost editor (ভাগ → জিনিস). Used by member Settings and the owner's central editor. */
export const GROUP_TONES = [
  "border-primary/70 bg-primary/5", "border-accent/70 bg-accent/5", "border-success/70 bg-success/5",
  "border-warning/70 bg-warning/5", "border-destructive/60 bg-destructive/5",
];
export const GROUP_TEXT = ["text-primary", "text-accent", "text-success", "text-warning", "text-destructive"];

export function CostGroupsEditor({ groups, onChange, admin = false }: { groups: CostGroup[]; onChange: (g: CostGroup[]) => void; admin?: boolean }) {
  const patch = (gid: string, p: Partial<CostGroup>) => onChange(groups.map((g) => (g.id === gid ? { ...g, ...p } : g)));
  const upItem = (g: CostGroup, id: string, p: Partial<CostPreset>) => patch(g.id, { items: g.items.map((x) => (x.id === id ? { ...x, ...p } : x)) });
  return (
    <div className="space-y-3">
      {groups.map((g, gi) => (
        <div key={g.id} className={`space-y-2 rounded-2xl border-[3px] p-3 ${GROUP_TONES[gi % GROUP_TONES.length]}`}>
          <div className="flex flex-wrap items-center gap-1 [&>button]:shrink-0">
            <Input value={g.name} onChange={(e) => patch(g.id, { name: e.target.value })} className={`h-10 min-w-0 basis-full sm:basis-0 sm:flex-1 bg-background text-base font-bold ${GROUP_TEXT[gi % GROUP_TEXT.length]}`} placeholder={admin ? "Group name, e.g. Lamination" : "ভাগের নাম, যেমন লেমিনেশন"} />
            <Button size="icon" variant="ghost" aria-label={admin ? "Move up" : "উপরে"} onClick={() => onChange(mv(groups, gi, -1))}><ArrowUp className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" aria-label={admin ? "Move down" : "নিচে"} onClick={() => onChange(mv(groups, gi, 1))}><ArrowDown className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" className="text-destructive" aria-label={admin ? "Delete group" : "ভাগ মুছুন"} onClick={() => { if (window.confirm(admin ? "Delete this entire group?" : "পুরো ভাগ মুছবেন?")) onChange(groups.filter((x) => x.id !== g.id)); }}><Trash2 className="h-4 w-4" /></Button>
          </div>
          {g.items.map((p, i) => (
            <div key={p.id} className="ml-2 space-y-2 rounded-lg border border-border bg-background p-2">
              <div className="flex flex-wrap items-center gap-1 [&>button]:shrink-0">
                <Input value={p.name} onChange={(e) => upItem(g, p.id, { name: e.target.value })} className="h-10 min-w-0 basis-full sm:basis-0 sm:flex-1" placeholder={admin ? "e.g. Matte Lamination" : "যেমন ম্যাট লেমিনেশন"} />
                <Button size="icon" variant="ghost" aria-label={admin ? "Move up" : "উপরে"} onClick={() => patch(g.id, { items: mv(g.items, i, -1) })}><ArrowUp className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" aria-label={admin ? "Move down" : "নিচে"} onClick={() => patch(g.id, { items: mv(g.items, i, 1) })}><ArrowDown className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" className="text-destructive" aria-label={admin ? "Delete" : "মুছুন"} onClick={() => patch(g.id, { items: g.items.filter((x) => x.id !== p.id) })}><Trash2 className="h-4 w-4" /></Button>
              </div>
              {admin && <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={!!p.refOnly} onChange={(e) => upItem(g, p.id, { refOnly: e.target.checked })} /> Reference only (members cannot copy)</label>}
              {admin && <Input className="h-9 text-sm" value={p.note || ""} placeholder="Details / note (e.g. per sq in, 15×20, 500 copies)" onChange={(e) => upItem(g, p.id, { note: e.target.value })} />}
              <BoxRow needTwo f={p.f} total={p.total ?? ""} totalLabel={admin ? "Total" : "মোট"} onChange={(f, total) => upItem(g, p.id, { f, total })} />
            </div>
          ))}
          <Button size="sm" variant="outline" className="ml-2" onClick={() => patch(g.id, { items: [...g.items, { id: nid(), name: "", f: ["", "", "", ""], total: "" }] })}><Plus className="h-4 w-4" /> {admin ? "Add item to group" : "এই ভাগে জিনিস যোগ"}</Button>
        </div>
      ))}
      <Button variant="outline" onClick={() => onChange([...groups, { id: nid(), name: admin ? "New group" : "নতুন ভাগ", items: [] }])}><Plus className="h-4 w-4" /> {admin ? "Add group" : "নতুন ভাগ"}</Button>
    </div>
  );
}

/** Member Settings: read-only বাজারদর groups on top (with copy), own editable groups below. */
export default function CostPresetsBox() {
  const all = useCostGroups();
  const central = all.filter(isCentral), own = all.filter((g) => !isCentral(g));
  return (
    <div className="space-y-4">
      {central.length > 0 && <p className="rounded-lg border-2 border-accent/50 bg-accent/5 p-2 text-sm">বাজারদরের {central.length}টি খরচের ভাগ কাজের "সেটিং থেকে নিন"-এ আসছে। সব দেখতে ও কপি করতে <a href="/market-rates" className="font-semibold text-primary underline">বাজারদর পাতা</a> খুলুন।</p>}
      <CostGroupsEditor groups={own} onChange={saveCostGroups} />
    </div>
  );
}
