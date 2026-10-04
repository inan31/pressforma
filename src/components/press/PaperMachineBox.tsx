// Shared "কাগজ ও মেশিন" box — Magazine and Diary use exactly this, so both look and work the same.
// Machine list + rates come from settings (useMachines); editing here saves back to the same list.
import { Plus, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import PresetSelect from "@/components/press/PresetSelect";
import { usePresetLists, paperSheetPrice } from "@/lib/settings/presets";
import { useMachines, saveMachines, type Machine } from "@/lib/magazine/machines";
import { newId, num } from "@/lib/press/segment";

type Sheet = { sheetW: string; sheetH: string; sheetPrice: string };

export default function PaperMachineBox({ sheetW, sheetH, sheetPrice, onSheet, noRate = [], children }: Sheet & {
  onSheet: (p: Partial<Sheet>) => void; noRate?: string[]; children?: React.ReactNode;
}) {
  const ms = useMachines();
  const { papers } = usePresetLists();
  const setMs = (n: Machine[]) => saveMachines(n);
  const setM = (id: string, p: Partial<Machine>) => setMs(ms.map((m) => (m.id === id ? { ...m, ...p } : m)));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        <PresetSelect label="কাগজ / ফুল শিট — প্রচলিত মাপ" options={papers.map((p) => ({ id: p.id, label: p.name, w: p.w, h: p.h }))}
          w={sheetW} h={sheetH}
          onPick={(o) => { const p = papers.find((x) => x.id === o.id); const pr = p ? paperSheetPrice(p) : ""; onSheet({ sheetW: String(o.w), sheetH: String(o.h), ...(pr ? { sheetPrice: pr } : {}) }); }}
          onW={(v) => onSheet({ sheetW: v })} onH={(v) => onSheet({ sheetH: v })} />
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          শিটের দাম
          <Input inputMode="decimal" value={sheetPrice} onChange={(e) => onSheet({ sheetPrice: e.target.value })} className="w-20 h-9 text-sm text-foreground" />
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        {ms.map((m) => (
          <label key={m.id} className={`flex items-center gap-2 rounded-lg border-2 px-3 py-2 text-sm ${m.enabled ? "border-primary bg-primary/5" : "border-border"}`}>
            <input type="checkbox" checked={m.enabled} onChange={(e) => setM(m.id, { enabled: e.target.checked })} />
            <b>{m.name}</b> <span className="text-xs text-muted-foreground">{m.w}×{m.h}</span>
          </label>
        ))}
      </div>
      <details open={noRate.length > 0 || undefined} className="rounded-lg bg-muted/40 p-3 space-y-2">
        <summary className="cursor-pointer text-xs font-semibold">মেশিন আর রেট (আরও সেটিং)</summary>
        {children}
        <div className="flex gap-2 text-[11px] text-muted-foreground pl-[11.5rem]"><span className="w-20">প্লেট রেট</span><span className="w-20">ছাপা /1000</span></div>
        <div className="space-y-1.5">
          {ms.map((m) => (
            <div key={m.id} className="flex flex-wrap items-center gap-2 text-xs">
              <label className="flex items-center gap-1 w-44">
                <input type="checkbox" checked={m.enabled} onChange={(e) => setM(m.id, { enabled: e.target.checked })} />
                {m.builtin ? <b>{m.name} {m.w}×{m.h}</b> : (
                  <span className="flex gap-1">
                    <Input placeholder="নাম" value={m.name} onChange={(e) => setM(m.id, { name: e.target.value })} className="h-7 w-16 text-xs" />
                    <Input placeholder="চওড়া" inputMode="decimal" value={String(m.w || "")} onChange={(e) => setM(m.id, { w: num(e.target.value) })} className="h-7 w-12 text-xs" />
                    <Input placeholder="লম্বা" inputMode="decimal" value={String(m.h || "")} onChange={(e) => setM(m.id, { h: num(e.target.value) })} className="h-7 w-12 text-xs" />
                  </span>
                )}
              </label>
              <Input placeholder="প্লেট রেট" inputMode="decimal" value={m.plateRate} onChange={(e) => setM(m.id, { plateRate: e.target.value })} className="h-7 w-20 text-xs" />
              <Input placeholder="ছাপা /1000" inputMode="decimal" value={m.printRate} onChange={(e) => setM(m.id, { printRate: e.target.value })} className="h-7 w-20 text-xs" />
              {!m.builtin && <button onClick={() => setMs(ms.filter((x) => x.id !== m.id))} className="rounded border border-border px-1.5"><X className="h-3 w-3" /></button>}
            </div>
          ))}
          <button onClick={() => setMs([...ms, { id: newId(), name: "", w: 0, h: 0, plateRate: "", printRate: "", enabled: true }])}
            className="rounded-md border border-border px-2 py-1 text-xs hover:bg-muted"><Plus className="inline h-3 w-3" /> নিজের মাপের মেশিন</button>
          <p className="text-[11px] text-muted-foreground">টিক দেওয়া সব মেশিনে হিসাব করে সফটওয়্যার সস্তাটা বাছবে। দোকানে যে মেশিন নেই, তার টিক তুলে দিন।</p>
        </div>
      </details>
    </div>
  );
}
