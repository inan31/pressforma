// Material-only (board / foam) and cost-only segments.
import { Plus, X } from "lucide-react";
import { taka } from "@/lib/press/engine";
import { sellingPrice } from "@/lib/press/selling";
import { fitMaterial } from "@/lib/press/material";
import PresetSelect from "./PresetSelect";
import { LayersBox } from "./LayersBox";
import { usePresetLists, paperSheetPrice } from "@/lib/settings/presets";
import { num, newId, extraAmount, type SegmentState, type SegmentResult, type ExtraRow } from "@/lib/press/segment";

const inputCls =
  "w-full rounded-md border border-border bg-background px-2.5 py-2 text-sm outline-none focus:border-primary";

function N({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <input type="text" inputMode="decimal" placeholder={placeholder} className={inputCls} value={value}
      onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ""))}
      onFocus={(e) => e.currentTarget.select()} />
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[11px] font-medium text-muted-foreground mb-1">{label}</span>
      {children}
    </label>
  );
}

const card = "rounded-xl border border-border bg-surface/60 p-4";
const h2 = "text-xs font-bold uppercase tracking-wide text-muted-foreground mb-3";

type Props = { s: SegmentState; r: SegmentResult; bn: boolean; upd: (p: Partial<SegmentState>) => void };

export default function SimpleSegment({ s, r, bn, upd }: Props) {
  const isMat = s.kind === "material";
  const { papers } = usePresetLists();
  const cost = r.cost;
  const setX = (fn: (x: ExtraRow[]) => ExtraRow[]) => upd({ extras: fn(s.extras) });
  const updX = (id: string, p: Partial<ExtraRow>) => setX((xs) => xs.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const sw = num(s.sheetW), sh = num(s.sheetH);
  const fit = isMat ? fitMaterial(sw, sh, num(s.prodW), num(s.prodH), num(s.gap)) : null;

  return (
    <div className="grid lg:grid-cols-[380px,1fr] gap-5 items-start">
      <div className="space-y-4">
        <section className={card}>
          <F label={bn ? "সেগমেন্টের নাম" : "Segment name"}>
            <input className={inputCls} value={s.name} onChange={(e) => upd({ name: e.target.value })}
              placeholder={isMat ? (bn ? "যেমন: ফোম / উপরের বোর্ড" : "e.g. Foam / Lid board") : (bn ? "যেমন: বাইন্ডিং" : "e.g. Binding")} />
          </F>
        </section>

        {isMat && (
          <section className={card}>
            <h2 className={h2}>{bn ? "ম্যাটেরিয়াল (ছাপা নেই)" : "Material (no printing)"}</h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2"><F label={bn ? "কতটা পিস লাগবে" : "Pieces needed"}><N value={s.qty} onChange={(v) => upd({ qty: v })} /></F></div>
              <F label={bn ? "পিসের চওড়া (in)" : "Piece width (in)"}><N value={s.prodW} onChange={(v) => upd({ prodW: v })} /></F>
              <F label={bn ? "পিসের লম্বা (in)" : "Piece height (in)"}><N value={s.prodH} onChange={(v) => upd({ prodH: v })} /></F>
              <div className="col-span-2">
                <PresetSelect label={bn ? "বড় শিট — কাগজ ও ম্যাটেরিয়াল (সেটিং থেকে)" : "Big sheet (from settings)"} wide
                  options={papers.map((p) => ({ id: p.id, label: p.name || "কাগজ", w: p.w, h: p.h }))}
                  w={s.sheetW} h={s.sheetH}
                  onPick={(o) => { const p = papers.find((x) => x.id === o.id); upd({ sheetW: String(o.w), sheetH: String(o.h), ...(p && paperSheetPrice(p) ? { sheetPrice: paperSheetPrice(p) } : {}) }); }}
                  onW={(v) => upd({ sheetW: v.replace(/[^\d.]/g, "") })} onH={(v) => upd({ sheetH: v.replace(/[^\d.]/g, "") })} />
              </div>
              <F label={bn ? "প্রতি শিটের দাম (৳)" : "Price per sheet (৳)"}><N value={s.sheetPrice} onChange={(v) => upd({ sheetPrice: v })} /></F>
              <F label={bn ? "কাটার গ্যাপ (in, ঐচ্ছিক)" : "Cut gap (in, optional)"}><N value={s.gap} onChange={(v) => upd({ gap: v })} /></F>
            </div>
          </section>
        )}

        {isMat && <LayersBox layers={s.layers ?? []} pasteRate={s.pasteRate ?? ""} onLayers={(layers) => upd({ layers })} onPaste={(pasteRate) => upd({ pasteRate })} />}

        <section className={card}>
          <h2 className={h2}>{isMat ? (bn ? "অন্যান্য খরচ" : "Other costs") : (bn ? "খরচের লাইন" : "Cost lines")}</h2>
          <div className="space-y-2">
            {s.extras.map((x) => (
              <div key={x.id} className="rounded-lg border border-border/70 p-2 space-y-1.5">
                <div className="flex gap-1.5">
                  <input className={inputCls} placeholder={bn ? "নাম (যেমন ডাই কাটিং)" : "Label (e.g. Die cutting)"}
                    value={x.label} onChange={(e) => updX(x.id, { label: e.target.value })} />
                  <button onClick={() => setX((xs) => xs.filter((y) => y.id !== x.id))}
                    className="grid w-9 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-[1fr,auto,1fr,auto,1fr] items-center gap-1.5 text-xs">
                  <N value={x.qty ?? ""} onChange={(v) => updX(x.id, { qty: v })} placeholder={bn ? "পরিমাণ" : "Qty"} />
                  <span>×</span>
                  <N value={x.rate ?? ""} onChange={(v) => updX(x.id, { rate: v })} placeholder={bn ? "রেট" : "Rate"} />
                  <span>=</span>
                  <N value={x.amount} onChange={(v) => updX(x.id, { amount: v })}
                    placeholder={String(num(x.qty ?? "") * num(x.rate ?? "") || (bn ? "টাকা" : "৳"))} />
                </div>
              </div>
            ))}
            <button onClick={() => setX((xs) => [...xs, { id: newId(), label: "", amount: "", qty: "", rate: "" }])}
              className="inline-flex items-center gap-1 rounded-md border border-dashed border-border px-2.5 py-1.5 text-xs hover:bg-muted">
              <Plus className="h-3.5 w-3.5" /> {bn ? "লাইন যোগ" : "Add line"}
            </button>
            <p className="text-[10px] text-muted-foreground">
              {bn ? "সরাসরি টাকা লিখুন, অথবা পরিমাণ × রেট দিন।" : "Type the amount directly, or fill qty × rate."}
            </p>
          </div>
        </section>
      </div>

      <div className="space-y-4">
        {isMat && (
          <section className={card}>
            <h2 className={h2}>{bn ? "শিটে পিস বসানো" : "Pieces on the sheet"}</h2>
            {fit ? (
              <>
                <svg viewBox={`-1 -1 ${sw + 2} ${sh + 2}`} className="w-full max-h-72 rounded bg-muted/40">
                  <rect x={0} y={0} width={sw} height={sh} className="fill-background stroke-foreground" strokeWidth={0.2} />
                  {Array.from({ length: fit.across * fit.down }).map((_, i) => {
                    const cx = i % fit.across, cy = Math.floor(i / fit.across), g = num(s.gap);
                    return (
                      <rect key={i} x={cx * (fit.pieceW + g)} y={cy * (fit.pieceH + g)} width={fit.pieceW} height={fit.pieceH}
                        className="fill-primary/20 stroke-primary" strokeWidth={0.15} />
                    );
                  })}
                </svg>
                <p className="mt-2 text-sm">
                  {bn
                    ? `1 শিটে ${fit.across} × ${fit.down} = ${fit.perSheet} পিস${fit.rotated ? " (ঘুরিয়ে)" : ""}, নষ্ট ${fit.wastePct}%`
                    : `${fit.across} × ${fit.down} = ${fit.perSheet} pieces per sheet${fit.rotated ? " (rotated)" : ""}, ${fit.wastePct}% waste`}
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">{bn ? "পিস আর শিটের সাইজ দিন।" : "Enter piece and sheet size."}</p>
            )}
          </section>
        )}

        {cost && (
          <section className={card}>
            <h2 className={h2}>{bn ? "হিসাব" : "Calculation"}</h2>
            <div className="divide-y divide-border/70">
              {cost.steps.map((st) => (
                <div key={st.key} className="flex items-start justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold">{bn ? st.labelBn : st.labelEn}</div>
                    {st.formula && <div className="text-[11px] text-muted-foreground">{st.formula}</div>}
                  </div>
                  <div className="text-sm font-bold tabular-nums">{st.isMoney ? taka(st.value) : st.value}</div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between rounded-lg bg-muted/50 p-3">
              <span className="text-sm font-bold">{bn ? "এই সেগমেন্টের মোট" : "Segment total"}</span>
              <span className="text-lg font-extrabold text-primary tabular-nums">{taka(cost.grandTotal)}</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <F label={bn ? "লাভ %" : "Profit %"}><N value={s.profitPct ?? ""} onChange={(v) => upd({ profitPct: v })} /></F>
              <F label={bn ? "ভ্যাট / বাড়তি % (লাভের পরে)" : "VAT / extra % (after profit)"}><N value={s.extraPct ?? ""} onChange={(v) => upd({ extraPct: v })} /></F>
            </div>
            {(num(s.profitPct ?? "") !== 0 || num(s.extraPct ?? "") !== 0) && <div className="mt-3 flex justify-between border-t border-border pt-2 font-bold"><span>{bn ? "বিক্রি দাম" : "Selling price"}</span><span>{taka(sellingPrice(cost.grandTotal, s.profitPct, s.extraPct))}</span></div>}
          </section>
        )}
      </div>
    </div>
  );
}

export { extraAmount };
