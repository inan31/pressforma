// One segment of a job (cover / inside pages / insert …).
// Same calculator UI as before, now driven by props so several can live on one page.

import { RotateCcw, Plus, X } from "lucide-react";
import { chargeAmount, taka, cutPlanSentence } from "@/lib/press/engine";
import SheetPlan from "@/components/press/SheetPlan";
import SimpleSegment from "@/components/press/SimpleSegment";
import ProductionSummary from "@/components/press/ProductionSummary";
import { modeLabel, type PrintMode } from "@/lib/press/sides";
import {
  num, newId,
  type SegmentState, type SegmentResult, type ChargeRow,
} from "@/lib/press/segment";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[11px] font-medium text-muted-foreground mb-1">{label}</span>
      {children}
      {hint && <span className="block text-[10px] text-muted-foreground mt-0.5">{hint}</span>}
    </label>
  );
}

const inputCls =
  "w-full rounded-md border border-border bg-background px-2.5 py-2 text-sm outline-none focus:border-primary";

function NumInput({ value, onChange, className, placeholder }: { value: string; onChange: (v: string) => void; className?: string; placeholder?: string }) {
  return (
    <input
      placeholder={placeholder}
      type="text"
      inputMode="decimal"
      className={className ?? inputCls}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ""))}
      onFocus={(e) => e.currentTarget.select()}
    />
  );
}

type Props = {
  s: SegmentState;
  r: SegmentResult;
  bn: boolean;
  upd: (patch: Partial<SegmentState>) => void;
};

export default function JobSegment(p: Props) {
  if (p.s.kind === "material" || p.s.kind === "cost") return <SimpleSegment {...p} />;
  return <PrintSegment {...p} />;
}

function PrintSegment({ s, r, bn, upd }: Props) {
  const w = num(s.prodW);
  const h = num(s.prodH);
  const { ranked, picked, resolved, cutPieces, totalSheets, cost, sides, compare, effPlateCount, effImpressions, effBlocks, autoBlocks, effectiveUpsPerPiece, wtImpossible } = r;
  const mode: PrintMode = s.printMode ?? "single";
  const autoPlate = s.plateCount.trim() === "" && !!sides;
  const autoImp = (s.printK ?? "").trim() === "";
  const cmpPressCost = (x: { plates: number; impressions: number }) => x.plates * num(s.plateRate) + x.impressions * num(s.printRate);
  const cmpTotal = (x: { plates: number; impressions: number; paperCost: number }) => x.paperCost + cmpPressCost(x);
  const setPrintMode = (next: PrintMode) => upd({ printMode: next, plateCount: "", printK: "" });

  const bestFull = ranked.length ? ranked[0].full : 0;
  const bestPaper = ranked.length ? ranked[0].paper : 0;
  const colorFront = Math.max(0, Math.round(num(s.colorsFront ?? "")));
  const colorBack = Math.max(0, Math.round(num(s.colorsBack ?? ""))) || colorFront;
  const platesFor = (m: PrintMode) => (m === "b2b" ? colorFront + colorBack : Math.max(colorFront, colorBack));

  const setCharges = (fn: (cs: ChargeRow[]) => ChargeRow[]) => upd({ charges: fn(s.charges) });
  const updCharge = (id: string, patch: Partial<ChargeRow>) =>
    setCharges((cs) => cs.map((c) => (c.id === id ? { ...c, ...patch } : c)));

  return (
    <div className="grid lg:grid-cols-[380px,1fr] gap-5 items-start">
      {/* ── Inputs */}
      <div className="space-y-4">
        <section className="rounded-xl border border-border bg-surface/60 p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            {bn ? "১. কাজ" : "1. Job"}
          </h2>
          <Field label={bn ? "সেগমেন্টের নাম" : "Segment name"}>
            <input className={inputCls} value={s.name} onChange={(e) => upd({ name: e.target.value })}
              placeholder={bn ? "নাম" : "Name"} />

          </Field>
          <div className="grid grid-cols-3 gap-2">
            <Field label={bn ? "কোয়ান্টিটি" : "Quantity"}>
              <NumInput value={s.qty} onChange={(v) => upd({ qty: v })} />
            </Field>
            <Field label={bn ? "দৈর্ঘ্য (ইঞ্চি)" : "Length (in)"}>
              <NumInput value={s.prodW} onChange={(v) => upd({ prodW: v })} />
            </Field>
            <Field label={bn ? "প্রস্থ (ইঞ্চি)" : "Width (in)"}>
              <NumInput value={s.prodH} onChange={(v) => upd({ prodH: v })} />
            </Field>
          </div>
          <div>
            <span className="block text-[11px] font-medium text-muted-foreground mb-1">
              {bn ? "কয় পাশে ছাপা?" : "Print sides"}
            </span>
            <div className="grid grid-cols-2 gap-1">
              {([["single", bn ? "এক পাশ ছাপা" : "One side"], ["both", bn ? "দুই পাশ ছাপা" : "Both sides"]] as const).map(([k, l]) => {
                const on = k === "single" ? mode === "single" : mode !== "single";
                return (
                  <button key={k} type="button"
                    onClick={() => setPrintMode(k === "single" ? "single" : mode === "single" ? "b2b" : mode)}
                    className={`rounded-md border px-1.5 py-2 text-xs font-semibold ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"}`}>
                    {l}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Field label={mode === "single" ? (bn ? "কয় রং" : "Colors") : (bn ? "সামনে কয় রং" : "Front colors")} hint={bn ? "১ রং = ১ প্লেট" : "1 color = 1 plate"}>
                <NumInput value={s.colorsFront ?? ""} onChange={(v) => upd({ colorsFront: v, plateCount: "", printK: "" })} />
              </Field>
              {mode !== "single" && (
                <Field label={bn ? "পিছনে কয় রং" : "Back colors"} hint={bn ? "খালি = সামনের সমান" : "Blank = same as front"}>
                  <NumInput value={s.colorsBack ?? ""} onChange={(v) => upd({ colorsBack: v, plateCount: "", printK: "" })} />
                </Field>
              )}
            </div>
            {mode !== "single" && (
              <>
                <div className="mt-1.5 grid grid-cols-2 gap-1">
                  {(["b2b", "wt"] as PrintMode[]).map((m) => (
                    <button key={m} type="button" onClick={() => setPrintMode(m)}
                      className={`rounded-md border px-1.5 py-1.5 text-[11px] font-semibold leading-tight ${mode === m ? "border-primary bg-primary/15 text-primary" : "border-border bg-background"}`}>
                      {modeLabel(m, bn)}
                      {colorFront > 0 && (
                        <span className="block text-[10px] font-bold">
                          {platesFor(m)} {bn ? "প্লেট" : "plates"}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
                {colorFront === 0 && (
                  <p className="mt-1 text-[10px] font-semibold text-destructive">
                    {bn ? "আগে রং লিখুন — তাহলে কোনটায় কত প্লেট লাগবে দেখাবে।" : "Enter colors first to see plates for each method."}
                  </p>
                )}
                {wtImpossible && (
                  <p className="mt-1 text-[10px] font-semibold text-destructive">
                    {bn ? "এই প্রোডাক্ট ও মেশিনে ওয়ার্ক অ্যান্ড টার্ন সম্ভব না (এক টুকরায় A + B দুটো বসে না) — ব্যাক টু ব্যাক নিন।" : "Work & turn is not possible here (A + B do not fit on one piece) — use back-to-back."}
                  </p>
                )}
                <p className="mt-1 text-[10px] text-muted-foreground">
                  {mode === "b2b"
                    ? bn ? "সামনে ও পিছনে আলাদা প্লেট। কাগজ মেশিনে ২ বার যাবে।" : "Separate front/back plates. Sheet runs twice."
                    : bn ? "একই প্লেটে A (সামনে) + B (পিছনে)। কাগজ উল্টে আবার ছাপা — ২ বার যাবে, প্লেট কম।" : "A + B on one plate. Turn and reprint — runs twice, fewer plates."}
                </p>
              </>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-border bg-surface/60 p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            {bn ? "২. কাগজ" : "2. Paper"}
          </h2>
          <Field label={bn ? "শিট সাইজ (দৈর্ঘ্য × প্রস্থ, ইঞ্চি)" : "Sheet size (L × W, in)"}>
            <div className="grid grid-cols-2 gap-2">
              <NumInput value={s.sheetW} onChange={(v) => upd({ sheetW: v, pickedKey: null })} />
              <NumInput value={s.sheetH} onChange={(v) => upd({ sheetH: v, pickedKey: null })} />
            </div>
          </Field>
          <Field label={bn ? "এক শিটের দাম (৳)" : "Price per sheet (৳)"}>
            <NumInput value={s.sheetPrice} onChange={(v) => upd({ sheetPrice: v })} />
          </Field>
          <div className="rounded-lg bg-muted/50 px-3 py-2 space-y-1">
            {picked && totalSheets > 0 ? (
              <>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{bn ? "কত শিট লাগবে" : "Sheets needed"}</span>
                  <span className="font-bold tabular-nums">
                    {totalSheets} {bn ? "শিট" : "sheets"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{bn ? "কাগজের খরচ" : "Paper cost"}</span>
                  <span className="font-bold tabular-nums">{taka(totalSheets * num(s.sheetPrice))}</span>
                </div>
                <div className="text-[10px] text-muted-foreground">
                  {bn
                    ? `প্রতি কাটা শিটে ${picked.upsPerPiece} প্রোডাক্ট · মেশিনে মোট ${cutPieces} কাটা শিট ছাপবে`
                    : `${picked.upsPerPiece} products per cut sheet · ${cutPieces} press sheets`}
                </div>
              </>
            ) : (
              <div className="text-[11px] text-muted-foreground">
                {bn ? "মাপ দিলে এখানে কত শিট লাগবে দেখাবে" : "Sheets needed will show here"}
              </div>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-border bg-surface/60 p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            {bn ? "৩. প্রিন্ট এরিয়া" : "3. Print area"}
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <Field label={bn ? "দৈর্ঘ্য (ইঞ্চি)" : "Length (in)"}>
              <NumInput value={s.machineW} onChange={(v) => upd({ machineW: v, pickedKey: null })} />
            </Field>
            <Field label={bn ? "প্রস্থ (ইঞ্চি)" : "Width (in)"}>
              <NumInput value={s.machineH} onChange={(v) => upd({ machineH: v, pickedKey: null })} />
            </Field>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Field label={bn ? "গ্রিপার" : "Gripper"}>
              <NumInput value={s.gripper} onChange={(v) => upd({ gripper: v })} />
            </Field>
            <Field label={bn ? "মার্জিন" : "Margin"}>
              <NumInput value={s.margin} onChange={(v) => upd({ margin: v })} />
            </Field>
            <Field label={bn ? "গ্যাপ" : "Gap"}>
              <NumInput value={s.gap} onChange={(v) => upd({ gap: v })} />
            </Field>
          </div>
        </section>

        <section className="rounded-xl border border-border bg-surface/60 p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            {bn ? "৪. প্লেট ও ছাপা" : "4. Plate & printing"}
          </h2>

          <p className="text-[11px] text-muted-foreground">
            {bn ? `ছাপার ধরন: ${modeLabel(mode, bn)} (উপরে ১ নম্বর অংশে বদলান)` : `Method: ${modeLabel(mode, bn)} (change in section 1)`}
          </p>

          {!sides && (
            <p className="text-[11px] font-semibold text-destructive">
              {bn ? "উপরে ১ নম্বর অংশে রং লিখুন — প্লেট নিজে গুনে দেবে।" : "Enter colors in section 1 — plates are counted automatically."}
            </p>
          )}

          {sides && (
            <div className="rounded-md border border-border bg-background p-2.5 text-[11px] space-y-0.5 tabular-nums">
              <div>{bn ? "প্লেট লাগবে" : "Plates needed"}: <b>{sides.plates}</b></div>
              <div>{bn ? "প্রতি প্লেট ছাপে" : "Each plate prints"}: <b>{sides.perPlate}</b> {bn ? "বার" : "times"}{mode === "wt" && <> ({cutPieces} × 2)</>}</div>
              <div>
                {bn ? "ছাপা ধরা হবে" : "Printing billed"}: {sides.plates} {bn ? "প্লেট" : "plates"} × <b>{sides.blocks} {bn ? "হাজার" : "thousand"}</b> ({bn ? "১০০০-এর কম হলেও পুরো ১০০০" : "under 1000 counts as 1000"})
              </div>
              {mode !== "single" && (
                <div>{bn ? "মেশিনে মোট চালানো" : "Total press passes"}: {cutPieces} × 2 = <b>{sides.passes}</b></div>
              )}
              {mode === "wt" && picked && (
                <div>{bn ? "প্রতি টুকরায়" : "Per piece"}: {effectiveUpsPerPiece > 0 ? `${effectiveUpsPerPiece / 2} × 1A + ${effectiveUpsPerPiece / 2} × 1B = ${effectiveUpsPerPiece}` : "—"}</div>
              )}
              {sides.oddUps && (
                <div className="text-destructive font-semibold">
                  {bn ? `ঘর বেজোড় (${picked?.upsPerPiece}) — ১টি ঘর খালি; হিসাব ${effectiveUpsPerPiece} কার্যকর পিস ধরে হয়েছে।` : `Odd cell count (${picked?.upsPerPiece}) — one cell is blank; costing uses ${effectiveUpsPerPiece} effective products.`}
                </div>
              )}
            </div>
          )}

          {compare && (
            <div className="rounded-md border border-border overflow-hidden text-[10px] tabular-nums">
              <div className="grid grid-cols-6 bg-muted px-2 py-1 font-semibold">
                <span></span><span className="text-right">{bn ? "শিট" : "Sheets"}</span><span className="text-right">{bn ? "প্লেট" : "Plates"}</span>
                <span className="text-right">{bn ? "চালানো" : "Runs"}</span>
                <span className="text-right">{bn ? "ছাপা" : "Print"}</span><span className="text-right">{bn ? "মোট*" : "Total*"}</span>
              </div>
              {([["b2b", compare.b2b], ["wt", compare.wt]] as const).map(([m, x]) => (
                <div key={m} className={`grid grid-cols-6 px-2 py-1 ${mode === m ? "font-bold text-primary" : ""}`}>
                  <span>{modeLabel(m, bn)}{!x.possible && <span className="block text-destructive font-semibold">{bn ? "এই মাপে হয় না" : "Not possible"}</span>}</span>
                  <span className="text-right">{x.totalSheets}</span>
                  <span className="text-right">{x.plates}</span>
                  <span className="text-right">{x.passes}</span>
                  <span className="text-right">{taka(x.impressions * num(s.printRate))}</span>
                  <span className="text-right">{taka(cmpTotal(x))}</span>
                </div>
              ))}
              {compare.b2b.possible && compare.wt.possible && cmpTotal(compare.b2b) !== cmpTotal(compare.wt) && (
                <div className="px-2 py-1 border-t border-border text-primary font-semibold">
                  {bn ? "ওয়ার্ক অ্যান্ড টার্নে পার্থক্য" : "Work & turn difference"}: {taka(cmpTotal(compare.b2b) - cmpTotal(compare.wt))}
                  {" "}({bn ? `${compare.b2b.plates - compare.wt.plates}টা প্লেট কম` : `${compare.b2b.plates - compare.wt.plates} fewer plates`})
                </div>
              )}
              <div className="border-t border-border px-2 py-1 text-muted-foreground">
                {bn ? "* কাগজ + প্লেট + ছাপা। দুই পাশে রং সমান হলে ছাপার খরচ সমান; সাশ্রয় প্লেটে।" : "* Paper + plates + printing. With equal colors, printing cost matches; plates create the saving."}
              </div>
            </div>
          )}

          <div>
            <span className="block text-[11px] font-medium text-muted-foreground mb-1">
              {bn ? `প্লেট রেট × সংখ্যা (${autoPlate ? "অটো" : "নিজে ঠিক করা"})` : `Plate rate × count (${autoPlate ? "auto" : "manual"})`}
            </span>
            <div className="flex items-center gap-1.5">
              <NumInput value={s.plateRate} onChange={(v) => upd({ plateRate: v })} />
              <span className="text-muted-foreground">×</span>
              <NumInput value={s.plateCount} placeholder={autoPlate ? String(effPlateCount) : undefined} onChange={(v) => upd({ plateCount: v })} />
              <span className="text-muted-foreground">=</span>
              <span className="min-w-[74px] text-right text-sm font-bold tabular-nums">
                {taka(num(s.plateRate) * effPlateCount)}
              </span>
            </div>
            {!autoPlate && sides && <button type="button" onClick={() => upd({ plateCount: "" })} className="mt-1 text-[10px] font-semibold text-primary hover:underline">{bn ? `অটো হিসাবে ফিরুন (${sides.plates})` : `Use auto count (${sides.plates})`}</button>}
          </div>

          <div>
            <span className="block text-[11px] font-medium text-muted-foreground mb-1">
              {bn ? `ছাপার রেট (প্রতি রং, প্রতি ১০০০) × প্লেট × হাজার (${autoImp ? "অটো" : "নিজে ঠিক করা"})` : `Print rate (per colour per 1000) × plates × thousands (${autoImp ? "auto" : "manual"})`}
            </span>
            <div className="flex items-center gap-1.5">
              <NumInput value={s.printRate} onChange={(v) => upd({ printRate: v })} />
              <span className="text-muted-foreground">× {effPlateCount} ×</span>
              <NumInput value={s.printK ?? ""} placeholder={String(autoBlocks)} onChange={(v) => upd({ printK: v })} />
              <span className="text-muted-foreground">=</span>
              <span className="min-w-[74px] text-right text-sm font-bold tabular-nums">
                {taka(num(s.printRate) * effImpressions)}
              </span>
            </div>
            <p className="mt-1 text-[10px] text-muted-foreground">
              {bn
                ? `${effPlateCount} প্লেট × ${effBlocks} হাজার × ৳${num(s.printRate)} — ১০০০-এর কম ছাপলেও পুরো ১০০০ ধরা হয়।`
                : `${effPlateCount} plates × ${effBlocks} thousand × ৳${num(s.printRate)} — under 1000 still counts as 1000.`}
            </p>
            {!autoImp && <button type="button" onClick={() => upd({ printK: "" })} className="mt-1 text-[10px] font-semibold text-primary hover:underline">{bn ? `অটো হিসাবে ফিরুন (${autoBlocks} হাজার)` : `Use auto (${autoBlocks} thousand)`}</button>}
          </div>
        </section>

        <section className="rounded-xl border border-border bg-surface/60 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              {bn ? "৫. লেমিনেশন / ফয়েল / স্পট" : "5. Lamination / foil / spot"}
            </h2>
            <button
              onClick={() => setCharges((cs) => [...cs, { id: newId(), label: "", w: "", h: "", qty: "", rate: "" }])}
              className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] hover:bg-muted">
              <Plus className="h-3 w-3" /> {bn ? "নতুন লাইন" : "Add line"}
            </button>
          </div>

          {s.charges.length === 0 && (
            <p className="text-[11px] text-muted-foreground">{bn ? "কোনো লাইন নেই।" : "No lines."}</p>
          )}

          {s.charges.map((c, idx) => {
            const rr = resolved[idx];
            return (
              <div key={c.id} className="rounded-lg border border-border/70 bg-background p-2.5 space-y-2">
                <div className="flex items-center gap-1.5">
                  <input
                    className="flex-1 rounded-md border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-primary"
                    value={c.label}
                    onChange={(e) => updCharge(c.id, { label: e.target.value })}
                    placeholder={bn ? "নাম" : "Name"}
                  />
                  <button onClick={() => setCharges((cs) => cs.filter((x) => x.id !== c.id))}
                    className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex items-center gap-1">
                  <NumInput value={c.w} onChange={(v) => updCharge(c.id, { w: v })}
                    className="w-full rounded-md border border-border bg-background px-1.5 py-1.5 text-xs text-center outline-none focus:border-primary" />
                  <span className="text-muted-foreground text-xs">×</span>
                  <NumInput value={c.h} onChange={(v) => updCharge(c.id, { h: v })}
                    className="w-full rounded-md border border-border bg-background px-1.5 py-1.5 text-xs text-center outline-none focus:border-primary" />
                  <span className="text-muted-foreground text-xs">×</span>
                  <NumInput value={c.qty} onChange={(v) => updCharge(c.id, { qty: v })}
                    className="w-full rounded-md border border-border bg-background px-1.5 py-1.5 text-xs text-center outline-none focus:border-primary" />
                  <span className="text-muted-foreground text-xs">×</span>
                  <NumInput value={c.rate} onChange={(v) => updCharge(c.id, { rate: v })}
                    className="w-full rounded-md border border-border bg-background px-1.5 py-1.5 text-xs text-center outline-none focus:border-primary" />
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-muted-foreground">
                    {rr.w} × {rr.h} × {rr.qty} × ৳{rr.rate}
                  </span>
                  <span className="text-sm font-bold tabular-nums">{taka(chargeAmount(rr))}</span>
                </div>
              </div>
            );
          })}
          <p className="text-[10px] text-muted-foreground">
            {bn
              ? "ফাঁকা রাখলে টুকরার সাইজ ও সংখ্যা (শিট × টুকরা) নিজে বসে যাবে।"
              : "Leave blank to auto-use the cut-piece size and count (sheets × parts)."}
          </p>
        </section>

        <section className="rounded-xl border border-border bg-surface/60 p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            {bn ? "৬. অন্যান্য" : "6. Other"}
          </h2>
          <Field label={bn ? "কাটিং চার্জ (৳)" : "Cutting (৳)"}>
            <NumInput value={s.cutting} onChange={(v) => upd({ cutting: v })} />
          </Field>

          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] font-medium text-muted-foreground">
              {bn ? "অন্যান্য চার্জ" : "Other charges"}
            </span>
            <button
              onClick={() => upd({ extras: [...s.extras, { id: newId(), label: "", amount: "" }] })}
              className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] hover:bg-muted">
              <Plus className="h-3 w-3" /> {bn ? "নতুন লাইন" : "Add line"}
            </button>
          </div>

          {s.extras.length === 0 && (
            <p className="text-[11px] text-muted-foreground">
              {bn ? "কোনো লাইন নেই। ইচ্ছেমতো নাম দিয়ে যোগ করুন (ডেলিভারি, ডাই, প্যাকিং…)।" : "No lines. Add your own (delivery, die, packing…)."}
            </p>
          )}

          {s.extras.map((x) => (
            <div key={x.id} className="flex items-center gap-1.5">
              <input
                className="flex-1 rounded-md border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-primary"
                value={x.label}
                onChange={(e) => upd({ extras: s.extras.map((r2) => (r2.id === x.id ? { ...r2, label: e.target.value } : r2)) })}
                placeholder={bn ? "নাম" : "Name"}
              />
              <NumInput
                value={x.amount}
                onChange={(v) => upd({ extras: s.extras.map((r2) => (r2.id === x.id ? { ...r2, amount: v } : r2)) })}
                className="w-24 rounded-md border border-border bg-background px-2 py-1.5 text-xs text-right outline-none focus:border-primary"
              />
              <button onClick={() => upd({ extras: s.extras.filter((r2) => r2.id !== x.id) })}
                className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </section>
      </div>

      {/* ── Output */}
      <div className="space-y-4">
        {!picked || !cost ? (
          <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            {wtImpossible
              ? (bn ? "এই প্রোডাক্ট ও মেশিনে ওয়ার্ক অ্যান্ড টার্ন সম্ভব না — ব্যাক টু ব্যাক নিন।" : "Work & turn is not possible here — use back-to-back.")
              : bn
              ? "এই প্রিন্ট এরিয়াতে এই সাইজ বসছে না — সাইজ বদলে দেখুন।"
              : "This size does not fit the print area — change the sizes."}
          </div>
        ) : (
          <>
            <section className="rounded-xl border border-border bg-surface/60 p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  {bn ? "কাটিং প্ল্যান" : "Cut plan"}
                </h2>
                <button onClick={() => upd({ pickedKey: null })}
                  className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground">
                  <RotateCcw className="h-3 w-3" /> {bn ? "সেরাটা" : "Best"}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {ranked.map(({ o, press, full, paper, valid }, idx) => {
                  const active = picked.id === o.id;
                  if (!valid) {
                    return (
                      <div key={o.id} className="rounded-md border border-dashed border-border px-2.5 py-1.5 text-left text-[11px] leading-tight opacity-60">
                        <span className="font-semibold">{o.parts} {bn ? "টুকরা" : "parts"} · {o.pieceW}×{o.pieceH}"</span>
                        <span className="block text-[10px] text-destructive">
                          {bn ? "এই মাপে ওয়ার্ক অ্যান্ড টার্ন হয় না" : "Work & turn not possible"}
                        </span>
                      </div>
                    );
                  }
                  return (
                    <button key={o.id} onClick={() => upd({ pickedKey: o.id })}
                      className={`rounded-md border px-2.5 py-1.5 text-left text-[11px] leading-tight transition ${
                        active ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted"
                      }`}>
                      <span className="font-semibold">
                        {o.parts} {bn ? "টুকরা" : "parts"} · {o.pieceW}×{o.pieceH}"
                      </span>
                      {idx === 0 && (
                        <span className="ml-1 rounded bg-primary/15 px-1 py-0.5 text-[9px] font-bold text-primary">
                          {bn ? "সেরা" : "Best"}
                        </span>
                      )}
                      <span className="block text-[10px] text-muted-foreground">
                        {bn
                          ? `${full} ফুল শিট · ${press} ছাপা · ${taka(paper)} কাগজ`
                          : `${full} full · ${press} press · ${taka(paper)} paper`}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mb-3 text-[11px] text-muted-foreground">
                {totalSheets > bestFull
                  ? (bn
                      ? `সেরা প্ল্যানের চেয়ে ${totalSheets - bestFull} ফুল শিট বেশি (≈ ${taka(totalSheets * num(s.sheetPrice) - bestPaper)} বেশি কাগজ খরচ)`
                      : `${totalSheets - bestFull} more full sheets than the best plan (≈ ${taka(totalSheets * num(s.sheetPrice) - bestPaper)} extra paper)`)
                  : (bn ? "এই প্ল্যানে কাগজ সবচেয়ে কম লাগবে।" : "This plan uses the least paper.")}
              </p>

              <div className="mb-3 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-primary mb-0.5">
                  {bn ? "কাটার নির্দেশ" : "Cutting instruction"}
                </div>
                <p className="text-xs font-semibold leading-relaxed break-words">
                  {cutPlanSentence(num(s.sheetW), num(s.sheetH), {
                    ...picked,
                    upsPerPiece: effectiveUpsPerPiece,
                    upsPerSheet: effectiveUpsPerPiece * picked.parts,
                  }, bn)}
                </p>
              </div>
              <SheetPlan
                sheetW={num(s.sheetW)} sheetH={num(s.sheetH)}
                cutsX={picked.cutsX} cutsY={picked.cutsY}
                pieceW={picked.pieceW} pieceH={picked.pieceH}
                cols={picked.cols} rows={picked.rows}
                prodW={w} prodH={h} rotated={picked.rotated}
                gripper={num(s.gripper)} margin={num(s.margin)} gap={num(s.gap)}
                machineW={num(s.machineW)} machineH={num(s.machineH)}
                upsPerPiece={picked.upsPerPiece} wastePct={picked.wastePct}
                bn={bn} mode={mode}
              />
              <div className="grid grid-cols-1 gap-2 mt-3 sm:grid-cols-3">
                {[
                   { l: bn ? "প্রতি কাটা শিটে প্রোডাক্ট" : "Products per cut sheet", v: mode === "wt" && picked.upsPerPiece !== effectiveUpsPerPiece ? `${effectiveUpsPerPiece} (${picked.upsPerPiece - effectiveUpsPerPiece} ঘর খালি)` : `${effectiveUpsPerPiece}` },
                  { l: bn ? "বাজারের ফুল শিট লাগবে" : "Full sheets needed", v: `${cost.totalSheets}` },
                  {
                    l: bn ? "মেশিনে মোট চালাতে হবে" : "Total press runs",
                    v: mode === "single" ? `${cost.cutPieces}` : `${cost.cutPieces} × 2 = ${cost.cutPieces * 2}`,
                  },
                ].map((st) => (
                  <div key={st.l} className="rounded-lg bg-muted/50 px-3 py-2">
                    <div className="text-[10px] text-muted-foreground">{st.l}</div>
                    <div className="text-base font-bold tabular-nums">{st.v}</div>
                  </div>
                ))}
              </div>
              <ProductionSummary
                className="mt-3"
                title={bn ? "শিট, কাটিং ও ছাপার সারাংশ" : "Sheet, cutting and print summary"}
                instruction={cutPlanSentence(num(s.sheetW), num(s.sheetH), {
                  ...picked,
                  upsPerPiece: effectiveUpsPerPiece,
                  upsPerSheet: effectiveUpsPerPiece * picked.parts,
                }, bn)}
                stats={[
                  { label: bn ? "প্রতি কাটা শিটে প্রোডাক্ট" : "Products per press sheet", value: effectiveUpsPerPiece },
                  { label: bn ? "মেশিনে ছাপার শিট" : "Press sheets", value: cutPieces.toLocaleString("en-US") },
                  { label: bn ? "মেশিনে মোট চলবে" : "Total press passes", value: (sides?.passes ?? cutPieces).toLocaleString("en-US"), sub: mode === "single" ? (bn ? "এক পাশ" : "One side") : (bn ? "সামনে + পিছনে" : "Front + back") },
                  { label: bn ? "প্রয়োজনীয় ফুল শিট" : "Required full sheets", value: totalSheets.toLocaleString("en-US") },
                  { label: bn ? "অতিরিক্ত ফুল শিট" : "Extra full sheets", value: "0", sub: bn ? "এই পাতায় আলাদা অতিরিক্ত ঘর নেই" : "No extra-sheet field here" },
                  { label: bn ? "মোট প্লেট" : "Total plates", value: effPlateCount },
                  { label: bn ? "প্রতি প্লেট ছাপা" : "Per plate", value: bn ? `${effBlocks} হাজার` : `${effBlocks} thousand`, sub: bn ? "১০০০-এর কম হলেও পুরো ১০০০" : "under 1000 = 1000" },
                  { label: bn ? "কাগজ / প্লেট / ছাপা" : "Paper / plate / print", value: `${taka(cost.paper)} / ${taka(cost.plate)} / ${taka(cost.printing)}` },
                ]}
                summary={bn
                  ? `${cutPieces.toLocaleString("en-US")} প্রেস শিট · ${totalSheets.toLocaleString("en-US")} ফুল শিট · ${effPlateCount} প্লেট × ${effBlocks} হাজার ছাপা`
                  : `${cutPieces.toLocaleString("en-US")} press sheets · ${totalSheets.toLocaleString("en-US")} full sheets · ${effPlateCount} plates × ${effBlocks} thousand printing`}
              />
              <p className="mt-2 rounded-lg border border-border bg-muted/30 px-3 py-2 text-center text-[11px] font-semibold text-foreground">
                {bn
                   ? `${num(s.qty)} ÷ ${effectiveUpsPerPiece} = ${cost.cutPieces} কাটা শিট → ${cost.cutPieces} ÷ ${picked.parts} = ${cost.totalSheets} ফুল শিট`
                   : `${num(s.qty)} ÷ ${effectiveUpsPerPiece} = ${cost.cutPieces} press sheets → ${cost.cutPieces} ÷ ${picked.parts} = ${cost.totalSheets} full sheets`}
              </p>
              <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
                {bn
                  ? "মেশিনে ছাপার সংখ্যা নির্ভর করে প্রতি টুকরায় কয় পিস বসে তার উপর। টুকরা বাড়ালে ফুল শিট কমে, কিন্তু প্রতি টুকরায় পিস একই থাকলে ছাপার সংখ্যা বদলায় না।"
                  : "Press sheets depend on how many products fit on one cut piece. More parts means fewer full sheets, but press sheets stay the same when products per piece is unchanged."}
              </p>
            </section>

            <section className="rounded-xl border border-border bg-surface/60 p-4">
              <h2 className="text-xs font-bold uppercase tracking-wide text-muted-foreground mb-3">
                {bn ? "হিসাব ধাপে ধাপে" : "Step by step"}
              </h2>
              <div className="divide-y divide-border/70">
                {cost.steps.map((st, i) => (
                  <div key={st.key} className="flex items-start justify-between gap-3 py-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold">
                        {bn ? `ধাপ ${i + 1} — ${st.labelBn}` : `Step ${i + 1} — ${st.labelEn}`}
                      </div>
                      <div className="text-[11px] text-muted-foreground break-words">{st.formula}</div>
                    </div>
                    <div className="text-sm font-bold tabular-nums shrink-0">
                      {st.isMoney ? taka(st.value) : st.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-3 rounded-lg bg-muted/50 p-3 space-y-1.5">
                <div className="flex items-center justify-between border-t border-border pt-1.5">
                  <span className="text-sm font-bold">{bn ? "এই সেগমেন্টের মোট" : "Segment total"}</span>
                  <span className="text-lg font-extrabold text-primary tabular-nums">{taka(cost.grandTotal)}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{bn ? "প্রতি পিস" : "Per piece"}</span>
                  <span className="font-semibold tabular-nums">{taka(cost.perPiece)}</span>
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
