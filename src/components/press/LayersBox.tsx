import { Plus, X } from "lucide-react";
import { usePresetLists, paperSheetPrice } from "@/lib/settings/presets";
import { layerSheetPrice, layersPerSheet, layerCount, round2, type Layer, type Backing } from "@/lib/press/pasting";
import { taka } from "@/lib/press/engine";

const inp = "w-full min-w-0 rounded-md border-2 border-border bg-background px-2 py-2 text-sm outline-none focus:border-primary";
const clean = (v: string) => v.replace(/[^\d.]/g, "");
const newLayer = (name = ""): Layer => ({ id: Math.random().toString(36).slice(2, 9), name, packPrice: "", packQty: "", sheetPrice: "", count: "1" });

function L({ t, children }: { t: string; children: React.ReactNode }) {
  return <label className="block min-w-0"><span className="mb-1 block text-[11px] font-medium text-muted-foreground">{t}</span>{children}</label>;
}

/** Layers to paste into one sheet (material part). */
export function LayersBox({ layers, pasteRate, onLayers, onPaste }: { layers: Layer[]; pasteRate: string; onLayers: (l: Layer[]) => void; onPaste: (v: string) => void }) {
  const { papers } = usePresetLists();
  const up = (id: string, p: Partial<Layer>) => onLayers(layers.map((l) => (l.id === id ? { ...l, ...p } : l)));
  const per = layersPerSheet(layers);
  return (
    <section className="rounded-xl border-2 border-primary/40 bg-primary/5 p-4 space-y-3">
      <div>
        <h2 className="text-sm font-bold">স্তর জোড়া / পেস্টিং</h2>
        <p className="text-xs text-muted-foreground">যেমন 8 আউন্স × 3 = 24 আউন্স বোর্ড, বা কার্টন: লাইনার + মিডিয়া + লাইনার। স্তর দিলে উপরের "প্রতি শিটের দাম"-এর বদলে এটা ধরা হবে।</p>
      </div>
      {layers.map((l, i) => (
        <div key={l.id} className="rounded-lg border-2 border-border bg-background p-2 space-y-2">
          <div className="flex gap-2">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{i + 1}</span>
            <input className={inp} placeholder="স্তরের নাম (যেমন 8 আউন্স বোর্ড)" value={l.name} onChange={(e) => up(l.id, { name: e.target.value })} />
            <button type="button" onClick={() => onLayers(layers.filter((x) => x.id !== l.id))} className="grid w-9 shrink-0 place-items-center rounded-md text-muted-foreground hover:text-destructive" aria-label="স্তর মুছুন"><X className="h-4 w-4" /></button>
          </div>
          {papers.length > 0 && (
            <select className={inp} value="" onChange={(e) => { const p = papers.find((x) => x.id === e.target.value); if (p) up(l.id, { name: l.name || p.name, sheetPrice: paperSheetPrice(p) || l.sheetPrice }); }}>
              <option value="">সেটিং থেকে কাগজ/বোর্ড বাছুন…</option>
              {papers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          )}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <L t="প্যাকেট দাম ৳"><input className={inp} inputMode="decimal" value={l.packPrice} onChange={(e) => up(l.id, { packPrice: clean(e.target.value) })} /></L>
            <L t="প্যাকেটে কয়টা"><input className={inp} inputMode="decimal" value={l.packQty} onChange={(e) => up(l.id, { packQty: clean(e.target.value) })} /></L>
            <L t="বা প্রতি শিট ৳"><input className={inp} inputMode="decimal" placeholder={l.packQty ? String(round2(layerSheetPrice({ ...l, sheetPrice: "" }))) : ""} value={l.sheetPrice} onChange={(e) => up(l.id, { sheetPrice: clean(e.target.value) })} /></L>
            <L t="কয়টা স্তর"><input className={inp} inputMode="decimal" value={l.count} onChange={(e) => up(l.id, { count: clean(e.target.value) })} /></L>
          </div>
          <p className="text-xs font-semibold tabular-nums">= ৳{round2(layerSheetPrice(l))} × {layerCount(l)} = {taka(round2(layerSheetPrice(l) * layerCount(l)))} প্রতি শিট</p>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => onLayers([...layers, newLayer()])} className="inline-flex items-center gap-1 rounded-md border-2 border-dashed border-primary px-3 py-2 text-sm font-semibold text-primary"><Plus className="h-4 w-4" /> স্তর যোগ</button>
        {layers.length === 0 && (
          <button type="button" onClick={() => onLayers([newLayer("উপরের লাইনার"), newLayer("মিডিয়া"), newLayer("নিচের লাইনার")])} className="rounded-md border-2 border-border px-3 py-2 text-sm">3-প্লাই কার্টন</button>
        )}
      </div>
      {layers.length > 0 && (
        <div className="grid grid-cols-2 gap-2 items-end">
          <L t="পেস্টিং খরচ প্রতি শিট ৳"><input className={inp} inputMode="decimal" value={pasteRate} onChange={(e) => onPaste(clean(e.target.value))} /></L>
          <p className="text-sm font-bold tabular-nums">1 জোড়া শিট = {taka(round2(per))}{Number(pasteRate) > 0 ? ` + পেস্টিং ৳${pasteRate}` : ""}</p>
        </div>
      )}
    </section>
  );
}

/** Board pasted under a printed sheet (print part). */
export function BackingBox({ b, onChange }: { b: Backing | undefined; onChange: (b: Backing) => void }) {
  const v: Backing = b ?? { on: false, name: "", sheetPrice: "", count: "1", pasteRate: "" };
  const set = (p: Partial<Backing>) => onChange({ ...v, ...p });
  return (
    <section className="rounded-xl border-2 border-border p-3 space-y-2">
      <label className="flex items-center gap-2 text-sm font-bold">
        <input type="checkbox" className="h-5 w-5" checked={v.on} onChange={(e) => set({ on: e.target.checked })} />
        নিচে বোর্ড লাগানো (পেস্টিং)
      </label>
      {v.on && (
        <>
          <p className="text-xs text-muted-foreground">ছাপা শিটের নিচে আরেকটা বোর্ড জোড়া — যেমন 300gsm ছাপা + নিচে 300gsm সুইডিশ। ছাপা/প্লেটের হিসাব বদলায় না, দামে আলাদা লাইন যোগ হয়।</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <L t="বোর্ডের নাম"><input className={inp} value={v.name} onChange={(e) => set({ name: e.target.value })} placeholder="সুইডিশ 300gsm" /></L>
            <L t="প্রতি শিট ৳"><input className={inp} inputMode="decimal" value={v.sheetPrice} onChange={(e) => set({ sheetPrice: clean(e.target.value) })} /></L>
            <L t="কয়টা স্তর"><input className={inp} inputMode="decimal" value={v.count} onChange={(e) => set({ count: clean(e.target.value) })} /></L>
            <L t="পেস্টিং প্রতি শিট ৳"><input className={inp} inputMode="decimal" value={v.pasteRate} onChange={(e) => set({ pasteRate: clean(e.target.value) })} /></L>
          </div>
        </>
      )}
    </section>
  );
}
