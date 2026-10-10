// Shared "কাগজ ও মেশিন" box — Magazine, Diary, Many-on-one-sheet and Auto Gang all use exactly this.
// Machine list + rates come from settings (useMachines); editing here saves back to the same list.
// `single`: pick exactly one machine (manual gang) instead of tick-to-compare.
import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import PresetSelect from "@/components/press/PresetSelect";
import UnitInput from "@/components/UnitInput";
import { useUnit } from "@/lib/useUnit";
import { formatIn } from "@/lib/units";
import { usePresetLists, paperSheetPrice } from "@/lib/settings/presets";
import { useMachines, saveMachines, type Machine } from "@/lib/magazine/machines";
import { newId, num } from "@/lib/press/segment";

type Sheet = { sheetW: string; sheetH: string; sheetPrice: string };
type Single = { selectedId: string | null; onSelect: (m: Machine) => void; onEdit?: (m: Machine) => void };

export default function PaperMachineBox({ sheetW, sheetH, sheetPrice, onSheet, noRate = [], single, children }: Sheet & {
  onSheet: (p: Partial<Sheet>) => void; noRate?: string[]; single?: Single; children?: React.ReactNode;
}) {
  const { unit } = useUnit();
  const ms = useMachines();
  const { papers } = usePresetLists();
  const setMs = (n: Machine[]) => saveMachines(n);
  const setM = (id: string, p: Partial<Machine>) => {
    const next = ms.map((m) => (m.id === id ? { ...m, ...p } : m));
    setMs(next);
    if (single?.onEdit && id === single.selectedId) { const m = next.find((x) => x.id === id); if (m) single.onEdit(m); }
  };
  const list = single ? ms.filter((m) => m.enabled) : ms;
  const col = "grid grid-cols-[minmax(7rem,10rem)_9rem_5rem_5rem_auto] items-center gap-2";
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
      {single && <p className="text-xs text-muted-foreground">কোন মেশিনে ছাপবেন — একটা বাছুন</p>}
      <div className="flex flex-wrap gap-2">
        {list.map((m) => {
          const on = single ? single.selectedId === m.id : m.enabled;
          return (
            <label key={m.id} className={`flex cursor-pointer items-center gap-2 rounded-lg border-2 px-3 py-2 text-sm ${on ? "border-primary bg-primary/5" : "border-border"}`}>
              {single
                ? <input type="radio" name="pm-single" checked={on} onChange={() => single.onSelect(m)} />
                : <input type="checkbox" checked={m.enabled} onChange={(e) => setM(m.id, { enabled: e.target.checked })} />}
              <b>{m.name || "নিজের মেশিন"}</b> <span className="text-xs text-muted-foreground">{m.w ? `${formatIn(m.w, unit)}×${formatIn(m.h, unit)}` : "?"}</span>
            </label>
          );
        })}
      </div>
      <details open={noRate.length > 0 || undefined} className="rounded-lg bg-muted/40 p-3 space-y-2">
        <summary className="cursor-pointer text-xs font-semibold">মেশিন আর রেট (আরও সেটিং)</summary>
        {children}
        <div className="overflow-x-auto">
          <div className="min-w-[30rem] space-y-1.5">
            <div className={`${col} text-[11px] text-muted-foreground`}>
              <span>মেশিন</span><span>মেশিনের মাপ (চওড়া × লম্বা)</span><span>প্লেট রেট</span><span>ছাপা /1000</span><span />
            </div>
            {ms.map((m) => (
              <div key={m.id} className={`${col} text-xs`}>
                <label className="flex items-center gap-1 min-w-0">
                  <input type="checkbox" checked={m.enabled} onChange={(e) => setM(m.id, { enabled: e.target.checked })} />
                  {m.builtin ? <b className="truncate">{m.name}</b>
                    : <Input placeholder="নাম" value={m.name} onChange={(e) => setM(m.id, { name: e.target.value })} className="h-7 min-w-0 text-xs" />}
                </label>
                <span className="flex items-center gap-1">
                  <UnitInput value={m.w ? String(m.w) : ""} onChange={(v) => setM(m.id, { w: num(v) })} placeholder="চওড়া" className="h-7 w-16 rounded-md border border-border bg-background px-2 text-xs" />
                  ×
                  <UnitInput value={m.h ? String(m.h) : ""} onChange={(v) => setM(m.id, { h: num(v) })} placeholder="লম্বা" className="h-7 w-16 rounded-md border border-border bg-background px-2 text-xs" />
                </span>
                <Input placeholder="প্লেট রেট" inputMode="decimal" value={m.plateRate} onChange={(e) => setM(m.id, { plateRate: e.target.value })} className={`h-7 text-xs ${m.enabled && !(num(m.plateRate) > 0) ? "border-destructive" : ""}`} />
                <Input placeholder="ছাপা /1000" inputMode="decimal" value={m.printRate} onChange={(e) => setM(m.id, { printRate: e.target.value })} className={`h-7 text-xs ${m.enabled && !(num(m.printRate) > 0) ? "border-destructive" : ""}`} />
                {!m.builtin ? <button onClick={() => { if (window.confirm("মেশিনটা মুছবেন?")) setMs(ms.filter((x) => x.id !== m.id)); }} aria-label="মেশিন মুছুন" className="rounded border border-border px-1.5 py-1"><X className="h-3 w-3" /></button> : <span />}
              </div>
            ))}
          </div>
        </div>
        <button onClick={() => { const m: Machine = { id: newId(), name: "", w: 0, h: 0, plateRate: "", printRate: "", enabled: true }; setMs([...ms, m]); single?.onSelect(m); }}
          className="rounded-md border border-border px-2 py-1 text-xs hover:bg-muted"><Plus className="inline h-3 w-3" /> নিজের মাপের মেশিন</button>
        <p className="text-[11px] text-muted-foreground">{single ? "বাছাই করা মেশিনের মাপ আর রেট দিয়ে হিসাব হবে। রেট বদলালে সেটিংয়েও বদলাবে।" : "টিক দেওয়া সব মেশিনে হিসাব করে সফটওয়্যার সস্তাটা বাছবে। দোকানে যে মেশিন নেই, তার টিক তুলে দিন।"}</p>
      </details>
    </div>
  );
}

/** Size box that lets you type "25." / "২৫.৫" freely; the number is saved as you type. */
function DecimalCell({ value, onValue, placeholder }: { value: number; onValue: (v: number) => void; placeholder: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <Input placeholder={placeholder} inputMode="decimal" value={draft ?? String(value || "")}
      onFocus={() => setDraft(String(value || ""))} onBlur={() => setDraft(null)}
      onChange={(e) => { setDraft(e.target.value); onValue(num(e.target.value.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))))); }} className="h-7 w-14 text-xs" />
  );
}
