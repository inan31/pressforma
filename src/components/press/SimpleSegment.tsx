import CostLinesEditor from "@/components/press/CostLinesEditor";
import { segCostCtx } from "@/lib/press/segment";
// Material-only (board / foam) and cost-only segments.
import { taka } from "@/lib/press/engine";
import { sellingPrice } from "@/lib/press/selling";
import { fitMaterial } from "@/lib/press/material";
import PresetSelect from "./PresetSelect";
import UnitInput from "@/components/UnitInput";
import { useUnit } from "@/lib/useUnit";
import { UNIT_LABEL_SHORT } from "@/lib/units";
import { LayersBox } from "./LayersBox";
import { usePresetLists, paperSheetPrice } from "@/lib/settings/presets";
import { num, extraAmount, type SegmentState, type SegmentResult } from "@/lib/press/segment";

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
  const { unit } = useUnit();
  const u = UNIT_LABEL_SHORT[unit];
  const { papers } = usePresetLists();
  const cost = r.cost;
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
              <F label={bn ? `পিসের চওড়া (${u})` : `Piece width (${u})`}><UnitInput value={s.prodW} onChange={(v) => upd({ prodW: v })} /></F>
              <F label={bn ? `পিসের লম্বা (${u})` : `Piece height (${u})`}><UnitInput value={s.prodH} onChange={(v) => upd({ prodH: v })} /></F>
              <div className="col-span-2">
                <PresetSelect label={bn ? "বড় শিট — কাগজ ও ম্যাটেরিয়াল (সেটিং থেকে)" : "Big sheet (from settings)"} wide
                  options={papers.map((p) => ({ id: p.id, label: p.name || "কাগজ", w: p.w, h: p.h }))}
                  w={s.sheetW} h={s.sheetH}
                  onPick={(o) => { const p = papers.find((x) => x.id === o.id); upd({ sheetW: String(o.w), sheetH: String(o.h), ...(p && paperSheetPrice(p) ? { sheetPrice: paperSheetPrice(p) } : {}) }); }}
                  onW={(v) => upd({ sheetW: v })} onH={(v) => upd({ sheetH: v })} />
              </div>
              <F label={bn ? "প্রতি শিটের দাম (৳)" : "Price per sheet (৳)"}><N value={s.sheetPrice} onChange={(v) => upd({ sheetPrice: v })} /></F>
              <F label={bn ? `প্রতিটা প্রোডাক্টের মাঝে গ্যাপ (${u}, ঐচ্ছিক)` : `Gap between products (${u}, optional)`}><UnitInput value={s.gap} onChange={(v) => upd({ gap: v })} /></F>
            </div>
          </section>
        )}

        {isMat && <LayersBox layers={s.layers ?? []} pasteRate={s.pasteRate ?? ""} onLayers={(layers) => upd({ layers })} onPaste={(pasteRate) => upd({ pasteRate })} />}

        <section className={card}>
          <h2 className={h2}>{isMat ? (bn ? "অন্যান্য খরচ" : "Other costs") : (bn ? "খরচের লাইন" : "Cost lines")}</h2>
          <div className="space-y-2">
            <CostLinesEditor lines={s.extras} onChange={(extras) => upd({ extras })} ctx={segCostCtx(s, cost?.totalSheets ?? 0)} addLabel={bn ? "লাইন যোগ" : "Add line"} />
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
              <p className="text-sm text-muted-foreground">{num(s.prodW) > 0 && num(s.prodH) > 0 && sw > 0 && sh > 0
                ? (bn ? "পিসটা বড় শিটের চেয়ে বড় — শিটে বসছে না। মাপ আর একক (MM/CM/INCH) মিলিয়ে দেখুন।" : "The piece is bigger than the sheet — check sizes and unit.")
                : (bn ? `যা বাকি: ${[!(num(s.prodW) > 0) && "পিসের চওড়া", !(num(s.prodH) > 0) && "পিসের লম্বা", !(sw > 0 && sh > 0) && "বড় শিটের মাপ"].filter(Boolean).join(", ")}` : "Enter piece and sheet size.")}</p>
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
