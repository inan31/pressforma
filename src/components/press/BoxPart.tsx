// Box / pasting part: same open size, several layers (printed or plain), pasting + making.
// Each layer opens the normal Job print / material calculator, so printing rules never change.
import { useMemo } from "react";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import JobSegment from "@/components/press/JobSegment";
import PresetSelect from "@/components/press/PresetSelect";
import { usePresetLists } from "@/lib/settings/presets";
import { computeSegment, newId, newSegment, type SegmentState } from "@/lib/press/segment";
import { boxJoints, computeBox, emptyBox, layerSeg, type BoxLayer, type BoxState } from "@/lib/box/compute";

type Props = { s: SegmentState; bn: boolean; upd: (p: Partial<SegmentState>) => void; onCopies?: (c: string) => void };

const money = (v: number) => `৳${(Math.round(v * 100) / 100).toLocaleString("en-US")}`;
const clean = (v: string) => v.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/[^\d.]/g, "");
const inp = "h-10 w-full rounded-md border-2 border-border bg-background px-2 text-base outline-none focus:border-primary";

const mk = (name: string, printed: boolean): BoxLayer => ({
  id: newId(), name, printed, makeCost: "",
  seg: { ...newSegment(name, undefined, printed ? "print" : "material"), ...(printed ? { colorsFront: "4" } : {}) },
});

const PRESETS: { k: string; l: string; d: string; layers: () => BoxLayer[] }[] = [
  { k: "sweet", l: "মিষ্টির বক্স", d: "ছাপা বোর্ড + নিচে পেস্টিং বোর্ড", layers: () => [mk("উপরের সুইডিশ বোর্ড (ছাপা)", true), mk("নিচের পেস্টিং বোর্ড", false)] },
  { k: "3", l: "3-প্লাই কার্টন", d: "সুইডিশ + মিডিয়া + লাইনার", layers: () => [mk("উপরের সুইডিশ বোর্ড (ছাপা)", true), mk("মিডিয়া (C flute)", false), mk("নিচের লাইনার", false)] },
  { k: "5", l: "5-প্লাই কার্টন", d: "সুইডিশ + মিডিয়া + লাইনার + মিডিয়া + লাইনার", layers: () => [mk("উপরের সুইডিশ বোর্ড (ছাপা)", true), mk("মিডিয়া 1", false), mk("মাঝের লাইনার", false), mk("মিডিয়া 2", false), mk("নিচের লাইনার", false)] },
  { k: "7", l: "7-প্লাই কার্টন", d: "7 স্তর", layers: () => [mk("উপরের সুইডিশ বোর্ড (ছাপা)", true), mk("মিডিয়া 1", false), mk("লাইনার 2", false), mk("মিডিয়া 2", false), mk("লাইনার 3", false), mk("মিডিয়া 3", false), mk("নিচের লাইনার", false)] },
];

function Step({ n, t, children }: { n: number; t: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border-2 border-foreground/25 bg-card p-4 space-y-3">
      <h3 className="flex items-center gap-2 text-base font-bold"><span className="grid h-7 w-7 place-items-center rounded-full bg-primary text-sm font-extrabold text-primary-foreground">{n}</span>{t}</h3>
      {children}
    </section>
  );
}

export default function BoxPart({ s, upd, onCopies }: Props) {
  const b: BoxState = { ...emptyBox(), ...(s.box ?? {}) };
  const { sizes } = usePresetLists();
  const set = (patch: Partial<BoxState>) => {
    const nb = { ...b, ...patch };
    upd({ box: nb, qty: nb.qty });
    if (patch.qty !== undefined) onCopies?.(patch.qty);
  };
  const setLayer = (id: string, patch: Partial<BoxLayer>) => set({ layers: b.layers.map((l) => (l.id === id ? { ...l, ...patch } : l)) });
  const calc = useMemo(() => computeBox(b, computeSegment), [s.box]); // eslint-disable-line react-hooks/exhaustive-deps
  const active = b.layers.find((l) => l.id === b.activeLayer);
  const moveL = (i: number, d: -1 | 1) => { const a = [...b.layers]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; set({ layers: a }); };
  const q = parseFloat(b.qty) || 0;
  const grand = calc.result.cost?.grandTotal ?? 0;

  return (
    <div className="mt-4 space-y-4">
      <Step n={1} t="বক্সের ধরন বাছুন">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {PRESETS.map((p) => (
            <button key={p.k} type="button" onClick={() => {
              if (b.layers.length && !window.confirm("এখনকার স্তরগুলো বদলে নতুন ধরন বসবে। ঠিক আছে?")) return;
              const ls = p.layers(); set({ layers: ls, activeLayer: ls[0].id, joints: "" });
            }} className="rounded-xl border-2 border-foreground/30 bg-background p-3 text-left hover:border-primary">
              <div className="font-bold">{p.l}</div><div className="text-xs text-muted-foreground">{p.d}</div>
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">অথবা নিচে "স্তর যোগ" দিয়ে নিজে সাজান।</p>
      </Step>

      <Step n={2} t="কত পিস আর খোলা মাপ (সব স্তরে একই)">
        <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
          <label className="text-xs text-muted-foreground">কত পিস বক্স<input className={inp} inputMode="decimal" value={b.qty} onChange={(e) => set({ qty: clean(e.target.value) })} placeholder="যেমন 1000" /></label>
          <PresetSelect label="খোলা মাপ (ইঞ্চি) — প্রচলিত মাপ" options={sizes.map((z) => ({ id: z.id, label: z.name, w: z.w, h: z.h }))}
            w={b.w} h={b.h} onPick={(o) => set({ w: String(o.w), h: String(o.h) })} onW={(v) => set({ w: clean(v) })} onH={(v) => set({ h: clean(v) })} />
        </div>
      </Step>

      <Step n={3} t="স্তরগুলো — উপর থেকে নিচে">
        {b.layers.length === 0 && <p className="text-sm text-muted-foreground">উপরে একটা ধরন বাছুন বা স্তর যোগ করুন।</p>}
        <div className="space-y-2">
          {b.layers.map((l, i) => {
            const row = calc.rows.find((r) => r.id === l.id);
            const open = l.id === b.activeLayer;
            return (
              <div key={l.id} className={`rounded-xl border-[3px] p-3 ${open ? "border-primary bg-primary/5" : "border-foreground/25 bg-background"}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-foreground/10 text-sm font-bold">{i + 1}</span>
                  <input className={`${inp} min-w-[10rem] flex-1`} value={l.name} onChange={(e) => setLayer(l.id, { name: e.target.value })} placeholder="স্তরের নাম" />
                  <button type="button" onClick={() => setLayer(l.id, { printed: !l.printed, seg: { ...l.seg, colorsFront: l.seg.colorsFront || "4" } })}
                    className={`rounded-md border-2 px-3 py-2 text-sm font-semibold ${l.printed ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>
                    {l.printed ? "✓ ছাপা হবে" : "ছাপা নেই"}
                  </button>
                  <button type="button" aria-label="উপরে" onClick={() => moveL(i, -1)} className="rounded-md border-2 border-border p-2"><ArrowUp className="h-4 w-4" /></button>
                  <button type="button" aria-label="নিচে" onClick={() => moveL(i, 1)} className="rounded-md border-2 border-border p-2"><ArrowDown className="h-4 w-4" /></button>
                  <button type="button" aria-label="স্তর মুছুন" onClick={() => set({ layers: b.layers.filter((x) => x.id !== l.id) })} className="rounded-md border-2 border-border p-2 text-destructive"><X className="h-4 w-4" /></button>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
                  <span className="tabular-nums">{row?.sheets ?? 0} শিট · কাগজ {money(row?.paper ?? 0)}{l.printed ? ` · ছাপা+প্লেট ${money(row?.print ?? 0)}` : ""} · <b>{money(row?.total ?? 0)}</b></span>
                  <label className="flex items-center gap-1 text-xs text-muted-foreground">{l.printed ? "বাড়তি খরচ প্রতি পিস ৳" : "বানানোর খরচ প্রতি পিস ৳ (যেমন মিডিয়া)"}
                    <input className="h-9 w-20 rounded-md border-2 border-border bg-background px-2" inputMode="decimal" value={l.makeCost} onChange={(e) => setLayer(l.id, { makeCost: clean(e.target.value) })} /></label>
                  <button type="button" onClick={() => set({ activeLayer: open ? undefined : l.id })} className="ml-auto rounded-md bg-primary px-3 py-2 text-sm font-bold text-primary-foreground">
                    {open ? "বন্ধ করুন" : "কাগজ ও দাম দিন"}
                  </button>
                </div>
                {!row?.sheets && <p className="mt-1 text-xs text-destructive">"কাগজ ও দাম দিন" চেপে ফুল শিটের মাপ আর দাম লিখুন{l.printed ? ", রং আর মেশিনের রেট দিন" : ""}।</p>}
              </div>
            );
          })}
        </div>
        <button type="button" onClick={() => { const l = mk(`স্তর ${b.layers.length + 1}`, false); set({ layers: [...b.layers, l], activeLayer: l.id }); }}
          className="inline-flex items-center gap-1 rounded-md border-2 border-dashed border-primary px-3 py-2 text-sm font-semibold text-primary"><Plus className="h-4 w-4" /> স্তর যোগ</button>
      </Step>

      {active && (
        <div className="rounded-2xl border-[3px] border-primary p-2">
          <div className="px-2 pt-2 text-base font-bold">স্তর: {active.name || "—"} {active.printed ? "(ছাপা)" : "(ছাপা নেই)"} — পিস আর মাপ উপরের ধাপ ২ থেকে আসে</div>
          <JobSegment s={layerSeg(b, active)} r={computeSegment(layerSeg(b, active))} bn
            upd={(patch) => {
              const { qty, prodW, prodH, name, kind: _k, ...rest } = patch;
              const box: Partial<BoxState> = {};
              if (qty !== undefined) box.qty = qty;
              if (prodW !== undefined) box.w = prodW;
              if (prodH !== undefined) box.h = prodH;
              const layers = b.layers.map((l) => (l.id === active.id ? { ...l, ...(name !== undefined ? { name } : {}), seg: { ...l.seg, ...rest } } : l));
              set({ ...box, layers });
            }} />
        </div>
      )}

      <Step n={4} t="পেস্টিং ও মেকিং">
        <div className="grid gap-3 sm:grid-cols-4">
          <label className="text-xs text-muted-foreground">পেস্টিং রেট — প্রতি জোড়া প্রতি পিস ৳<input className={inp} inputMode="decimal" value={b.pasteRate} onChange={(e) => set({ pasteRate: clean(e.target.value) })} /></label>
          <label className="text-xs text-muted-foreground">কয়টা জোড়া (খালি = {Math.max(0, b.layers.length - 1)})<input className={inp} inputMode="decimal" value={b.joints} placeholder={String(Math.max(0, b.layers.length - 1))} onChange={(e) => set({ joints: clean(e.target.value) })} /></label>
          <label className="text-xs text-muted-foreground">মেকিং প্রতি পিস ৳ (ডাই/ভাঁজ/আঠা)<input className={inp} inputMode="decimal" value={b.makingRate} onChange={(e) => set({ makingRate: clean(e.target.value) })} /></label>
          <label className="text-xs text-muted-foreground">একসাথে খরচ ৳ (যেমন ডাই বানানো)<input className={inp} inputMode="decimal" value={b.makingLump} onChange={(e) => set({ makingLump: clean(e.target.value) })} /></label>
        </div>
        <p className="text-xs text-muted-foreground">{b.layers.length} স্তর জোড়া দিতে {boxJoints(b)}টা জোড়া লাগে।</p>
      </Step>

      <Step n={5} t="মোট হিসাব">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead><tr className="border-b-2 border-border text-left text-xs text-muted-foreground"><th className="py-1">স্তর</th><th className="text-right">শিট</th><th className="text-right">কাগজ</th><th className="text-right">ছাপা+প্লেট</th><th className="text-right">অন্যান্য</th><th className="text-right">মোট</th></tr></thead>
            <tbody>
              {calc.rows.map((r) => (
                <tr key={r.id} className="border-b border-border/60"><td className="py-1.5">{r.name}</td><td className="text-right tabular-nums">{r.sheets}</td><td className="text-right tabular-nums">{money(r.paper)}</td><td className="text-right tabular-nums">{r.printed ? money(r.print) : "—"}</td><td className="text-right tabular-nums">{money(r.make)}</td><td className="text-right font-semibold tabular-nums">{money(r.total)}</td></tr>
              ))}
              {calc.paste > 0 && <tr className="border-b border-border/60"><td className="py-1.5" colSpan={5}>পেস্টিং — {q} পিস × {boxJoints(b)} জোড়া × ৳{b.pasteRate}</td><td className="text-right font-semibold tabular-nums">{money(calc.paste)}</td></tr>}
              {calc.making > 0 && <tr className="border-b border-border/60"><td className="py-1.5" colSpan={5}>মেকিং</td><td className="text-right font-semibold tabular-nums">{money(calc.making)}</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap justify-between gap-2 rounded-xl bg-primary/10 p-3 text-lg font-bold">
          <span>মোট {money(grand)}</span><span>প্রতি পিস {q > 0 ? money(grand / q) : "—"}</span>
        </div>
        <p className="text-xs text-muted-foreground">লাভ % আর ভ্যাট % নিচের "সব অংশ মিলিয়ে মোট" বাক্সে দিন।</p>
      </Step>
    </div>
  );
}
