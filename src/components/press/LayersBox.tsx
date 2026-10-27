import { Plus, X } from "lucide-react";
import { usePresetLists, paperSheetPrice } from "@/lib/settings/presets";
import { layerSheetPrice, layersPerSheet, layerCount, round2, type Layer, type Backing, newPasteLayer, pasteLayerPrice, type Paste, type PasteLayer } from "@/lib/press/pasting";
import { taka } from "@/lib/press/engine";
import UnitInput from "@/components/UnitInput";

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
          {layerSheetPrice(l) <= 0 && <p className="text-xs font-semibold text-destructive">এই স্তরের দাম দিন, নইলে হিসাবে আসবে না — তখন উপরের প্রতি শিটের দাম ধরা হবে।</p>}
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => onLayers([...layers, newLayer()])} className="inline-flex items-center gap-1 rounded-md border-2 border-dashed border-primary px-3 py-2 text-sm font-semibold text-primary"><Plus className="h-4 w-4" /> স্তর যোগ</button>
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

/** Print part: "পেস্টিং আছে?" — simple shop questions, one layer at a time. */
export function PasteBox({ p, printedSheets, onChange }: { p: Paste | undefined; printedSheets: number; onChange: (p: Paste) => void }) {
  const { papers } = usePresetLists();
  const v: Paste = p ?? { on: false, layers: [], rate: "", extras: [] };
  const set = (x: Partial<Paste>) => onChange({ ...v, ...x });
  const up = (id: string, x: Partial<PasteLayer>) => set({ layers: v.layers.map((l) => (l.id === id ? { ...l, ...x } : l)) });
  const btn = (on: boolean) => `rounded-md border-2 px-3 py-1.5 text-sm font-semibold ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"}`;
  return (
    <section className="rounded-xl border-2 border-warning bg-warning/5 p-3 space-y-3 mb-6">
      <div className="flex flex-wrap items-center gap-2">
        <b className="text-sm">পেস্টিং আছে?</b>
        <button type="button" className={btn(!v.on)} onClick={() => set({ on: false })}>না</button>
        <button type="button" className={btn(v.on)} onClick={() => set({ on: true, layers: v.layers.length ? v.layers : [newPasteLayer()] })}>হ্যাঁ</button>
      </div>
      {v.on && (
        <>
          <p className="text-xs text-muted-foreground">ছাপা শিট: {printedSheets} টা। প্রতিটা বাড়তি স্তর নিচে লিখুন — একই কাগজ হলে শিট ডাবল হবে।</p>
          {v.layers.map((l, i) => (
            <div key={l.id} className="rounded-lg border-2 border-border bg-background p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <b className="text-sm">বাড়তি স্তর {i + 1}</b>
                <button type="button" aria-label="মুছুন" className="rounded p-1 text-destructive" onClick={() => set({ layers: v.layers.filter((x) => x.id !== l.id) })}><X className="h-4 w-4" /></button>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={btn(l.same)} onClick={() => up(l.id, { same: true })}>একই কাগজ</button>
                <button type="button" className={btn(!l.same)} onClick={() => up(l.id, { same: false })}>অন্য কাগজ/বোর্ড</button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm">এই স্তরে ছাপা আছে?</span>
                <button type="button" className={btn(!l.printed)} onClick={() => up(l.id, { printed: false })}>না</button>
                <button type="button" className={btn(l.printed)} onClick={() => up(l.id, { printed: true, design: l.design ?? "different" })}>হ্যাঁ</button>
              </div>
              {l.printed && (
                <div className="space-y-2 rounded-md bg-muted/40 p-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm">ডিজাইন উপরের স্তরের মতো?</span>
                    <button type="button" className={btn(l.design === "same")} onClick={() => up(l.id, { design: "same" })}>একই ডিজাইন</button>
                    <button type="button" className={btn(l.design !== "same")} onClick={() => up(l.id, { design: "different" })}>আলাদা ডিজাইন</button>
                  </div>
                  <p className="text-xs text-muted-foreground">{l.design === "same" ? "একই প্লেট দিয়ে আবার ছাপা হবে — নতুন প্লেট লাগবে না, শুধু ছাপা ধরা হবে।" : "যেমন বক্সের সামনে-পিছনে আলাদা ছাপা: এই স্তরের জন্য আলাদা প্লেট ও আলাদা ছাপা ধরা হবে।"}</p>
                  {l.same && l.design !== "same" && <L t="এই স্তরের ছাপার রং"><input className={inp} inputMode="decimal" value={l.colors} onChange={(e) => up(l.id, { colors: clean(e.target.value) })} /></L>}
                </div>
              )}
              {!l.same && (
                <>
                  {papers.length > 0 && (
                    <select className={inp} value="" onChange={(e) => { const pp = papers.find((x) => x.id === e.target.value); if (pp) up(l.id, { name: pp.name, sheetW: String(pp.w ?? ""), sheetH: String(pp.h ?? ""), sheetPrice: paperSheetPrice(pp), packPrice: "", packQty: "" }); }}>
                      <option value="">সেটিং থেকে কাগজ বাছুন…</option>
                      {papers.map((pp) => <option key={pp.id} value={pp.id}>{pp.name}</option>)}
                    </select>
                  )}
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <L t="নাম"><input className={inp} value={l.name} onChange={(e) => up(l.id, { name: e.target.value })} placeholder="৮ আউন্স বোর্ড" /></L>
                    <L t="ফুল শিট চওড়া"><UnitInput className={inp} value={l.sheetW} onChange={(v) => up(l.id, { sheetW: v })} /></L>
                    <L t="ফুল শিট লম্বা"><UnitInput className={inp} value={l.sheetH} onChange={(v) => up(l.id, { sheetH: v })} /></L>
                    <L t="প্রতি শিটের দাম ৳"><input className={inp} inputMode="decimal" value={l.sheetPrice} onChange={(e) => up(l.id, { sheetPrice: clean(e.target.value) })} /></L>
                    {l.printed && l.design !== "same" && <L t="ছাপার রং"><input className={inp} inputMode="decimal" value={l.colors} onChange={(e) => up(l.id, { colors: clean(e.target.value) })} /></L>}
                  </div>
                  <div className="rounded-md border border-dashed border-muted-foreground/40 bg-muted/30 p-2">
                    <div className="mb-1 text-xs font-semibold text-muted-foreground">ঐচ্ছিক — প্রতি শিটের দাম না জানলে বান্ডেলের হিসাব দিন</div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <L t="বান্ডেলে কয়টা শিট"><input className={inp} inputMode="decimal" value={l.packQty} onChange={(e) => up(l.id, { packQty: clean(e.target.value), sheetPrice: "" })} /></L>
                      <L t="বান্ডেলের দাম ৳"><input className={inp} inputMode="decimal" value={l.packPrice} onChange={(e) => up(l.id, { packPrice: clean(e.target.value), sheetPrice: "" })} /></L>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">প্রতি শিট: {taka(round2(pasteLayerPrice(l)))}{l.printed ? " — প্লেট ও ছাপার রেট উপরের ছাপার মতোই ধরা হবে" : ""}</p>
                  {!l.same && pasteLayerPrice(l) <= 0 && <p className="text-xs font-semibold text-destructive">এই স্তরের দাম দিন, নইলে হিসাবে আসবে না।</p>}
                </>
              )}
            </div>
          ))}
          <button type="button" className="inline-flex items-center gap-1 rounded-md border-2 border-dashed border-primary px-3 py-1.5 text-sm font-semibold text-primary" onClick={() => set({ layers: [...v.layers, newPasteLayer()] })}><Plus className="h-4 w-4" /> আরেকটা স্তর</button>
          <L t="পেস্টিং রেট — প্রতি জোড়া প্রতি শিট ৳"><input className={inp} inputMode="decimal" value={v.rate} onChange={(e) => set({ rate: clean(e.target.value) })} /></L>
          <div className="space-y-2">
            <b className="text-sm">বাড়তি খরচ আছে?</b>
            {v.extras.map((e) => (
              <div key={e.id} className="flex gap-2">
                <input className={inp} value={e.label} placeholder="নাম" onChange={(x) => set({ extras: v.extras.map((y) => (y.id === e.id ? { ...y, label: x.target.value } : y)) })} />
                <input className={inp + " max-w-[110px]"} inputMode="decimal" value={e.amount} placeholder="৳" onChange={(x) => set({ extras: v.extras.map((y) => (y.id === e.id ? { ...y, amount: clean(x.target.value) } : y)) })} />
                <button type="button" aria-label="মুছুন" className="text-destructive" onClick={() => set({ extras: v.extras.filter((y) => y.id !== e.id) })}><X className="h-4 w-4" /></button>
              </div>
            ))}
            <button type="button" className="inline-flex items-center gap-1 rounded-md border-2 border-dashed border-border px-3 py-1.5 text-sm" onClick={() => set({ extras: [...v.extras, { id: Math.random().toString(36).slice(2, 9), label: "", amount: "" }] })}><Plus className="h-4 w-4" /> বাড়তি খরচ</button>
          </div>
        </>
      )}
    </section>
  );
}
