import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StepBox } from "@/components/press/StepUI";
import { usePresetLists, saveSizes, savePapers, savePlates, resetPresetLists, type SizePreset, type PaperPreset, type PlatePreset } from "@/lib/settings/presets";
import { loadMachines, saveMachines, BUILTIN, type Machine } from "@/lib/magazine/machines";
import { newId } from "@/lib/gang/compute";

const n = (v: string) => { const x = parseFloat(v); return Number.isFinite(x) ? x : 0; };

export default function SettingsPage() {
  const { sizes, papers, plates } = usePresetLists();
  const upPl = (id: string, p: Partial<PlatePreset>) => savePlates(plates.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const [ms, setMs] = useState<Machine[]>(loadMachines);
  const upMs = (l: Machine[]) => { setMs(l); saveMachines(l); };
  const upS = (id: string, p: Partial<SizePreset>) => saveSizes(sizes.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const upP = (id: string, p: Partial<PaperPreset>) => savePapers(papers.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const upM = (id: string, p: Partial<Machine>) => upMs(ms.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const del = <T,>(ok: () => T) => { if (window.confirm("মুছবেন?")) ok(); };

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-3 py-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">সেটিং — প্রচলিত মাপ, মেশিন, কাগজ, প্লেট</h1>
        <Button variant="outline" onClick={() => { if (window.confirm("সব তালিকা শুরুর অবস্থায় ফেরত যাবে?")) { resetPresetLists(); upMs(BUILTIN.map((m) => ({ ...m }))); } }}>শুরুর তালিকায় ফেরত</Button>
      </div>
      <p className="text-sm text-muted-foreground">এখানে যা লিখবেন, Job, Gang, Magazine-এর "প্রচলিত মাপ" বাক্সে সেটাই আসবে। প্রতিটা কাজে চাইলে হাতে বদলানো যাবে। সব মাপ ইঞ্চিতে।</p>

      <StepBox n={1} title="কাজের প্রচলিত মাপ" hint="যেমন A4 8.5 × 11.25">
        <div className="space-y-2">
          {sizes.map((x) => (
            <div key={x.id} className="flex flex-wrap items-center gap-2">
              <Input value={x.name} onChange={(e) => upS(x.id, { name: e.target.value })} className="h-10 w-44" placeholder="নাম" />
              <Input inputMode="decimal" defaultValue={x.w} onBlur={(e) => upS(x.id, { w: n(e.target.value) })} className="h-10 w-20" />
              <span>×</span>
              <Input inputMode="decimal" defaultValue={x.h} onBlur={(e) => upS(x.id, { h: n(e.target.value) })} className="h-10 w-20" />
              <Button size="icon" variant="ghost" className="text-destructive" onClick={() => del(() => saveSizes(sizes.filter((y) => y.id !== x.id)))}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
          <Button variant="outline" onClick={() => saveSizes([...sizes, { id: newId(), name: "নতুন মাপ", w: 0, h: 0 }])}><Plus className="h-4 w-4" /> মাপ যোগ</Button>
        </div>
      </StepBox>

      <StepBox n={2} title="মেশিন" hint="নাম, মাপ, প্লেট রেট, ছাপার রেট (প্রতি রং প্রতি 1000)">
        <div className="space-y-2">
          {ms.map((m) => (
            <div key={m.id} className="flex flex-wrap items-center gap-2">
              <Input value={m.name} onChange={(e) => upM(m.id, { name: e.target.value })} className="h-10 w-36" />
              <Input inputMode="decimal" defaultValue={m.w} onBlur={(e) => upM(m.id, { w: n(e.target.value) })} className="h-10 w-20" />
              <span>×</span>
              <Input inputMode="decimal" defaultValue={m.h} onBlur={(e) => upM(m.id, { h: n(e.target.value) })} className="h-10 w-20" />
              <Input inputMode="decimal" value={m.plateRate} placeholder="প্লেট ৳" onChange={(e) => upM(m.id, { plateRate: e.target.value })} className="h-10 w-24" />
              <Input inputMode="decimal" value={m.printRate} placeholder="ছাপা ৳/1000" onChange={(e) => upM(m.id, { printRate: e.target.value })} className="h-10 w-28" />
              <Button size="icon" variant="ghost" className="text-destructive" onClick={() => del(() => upMs(ms.filter((y) => y.id !== m.id)))}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
          <Button variant="outline" onClick={() => upMs([...ms, { id: newId(), name: "নতুন মেশিন", w: 0, h: 0, plateRate: "", printRate: "", enabled: true }])}><Plus className="h-4 w-4" /> মেশিন যোগ</Button>
        </div>
      </StepBox>

      <StepBox n={3} title="কাগজ" hint="নাম, ফুল শিটের মাপ, দাম (প্রতি শিট বা প্রতি রিম = 500 শিট)">
        <div className="space-y-2">
          {papers.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-2">
              <Input value={p.name} onChange={(e) => upP(p.id, { name: e.target.value })} className="h-10 w-48" placeholder="যেমন 120 গ্রাম আর্ট পেপার" />
              <Input inputMode="decimal" defaultValue={p.w} onBlur={(e) => upP(p.id, { w: n(e.target.value) })} className="h-10 w-20" />
              <span>×</span>
              <Input inputMode="decimal" defaultValue={p.h} onBlur={(e) => upP(p.id, { h: n(e.target.value) })} className="h-10 w-20" />
              <Input inputMode="decimal" value={p.price} placeholder="দাম ৳" onChange={(e) => upP(p.id, { price: e.target.value })} className="h-10 w-24" />
              <select value={p.unit} onChange={(e) => upP(p.id, { unit: e.target.value as PaperPreset["unit"] })} className="h-10 rounded-md border-2 border-border bg-background px-2 text-sm">
                <option value="sheet">প্রতি শিট</option>
                <option value="ream">প্রতি রিম</option>
              </select>
              <Button size="icon" variant="ghost" className="text-destructive" onClick={() => del(() => savePapers(papers.filter((y) => y.id !== p.id)))}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
          <Button variant="outline" onClick={() => savePapers([...papers, { id: newId(), name: "", w: 23, h: 36, price: "", unit: "sheet" }])}><Plus className="h-4 w-4" /> কাগজ যোগ</Button>
        </div>
      </StepBox>

      <StepBox n={4} title="প্লেটের দাম" hint="যেমন GTO প্লেট, ডিমাই প্লেট — দামের তালিকার প্লেট ঘরে বাছলে দাম নিজে বসবে">
        <div className="space-y-2">
          {plates.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-2">
              <Input value={p.name} onChange={(e) => upPl(p.id, { name: e.target.value })} className="h-10 w-48" placeholder="নাম" />
              <Input inputMode="decimal" value={p.price} placeholder="দাম ৳" onChange={(e) => upPl(p.id, { price: e.target.value.replace(/[^\d.]/g, "") })} className="h-10 w-28" />
              <span className="text-xs text-muted-foreground">প্রতি প্লেট</span>
              <Button size="icon" variant="ghost" className="text-destructive" onClick={() => del(() => savePlates(plates.filter((y) => y.id !== p.id)))}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
          <Button variant="outline" onClick={() => savePlates([...plates, { id: newId(), name: "নতুন প্লেট", price: "" }])}><Plus className="h-4 w-4" /> প্লেট যোগ</Button>
        </div>
      </StepBox>
    </div>
  );
}
