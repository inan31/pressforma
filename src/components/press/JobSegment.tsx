import { PasteBox } from "./LayersBox";
import { pasteFromBacking } from "@/lib/press/pasting";
// One segment of a job (cover / inside pages / insert …).
// Same calculator UI as before, now driven by props so several can live on one page.

import { useState } from "react";
import { sellingPrice } from "@/lib/press/selling";
import { RotateCcw, Plus, X } from "lucide-react";
import { Step, StepBox, StepGuide, PriceRow } from "@/components/press/StepUI";
import { loadMachines } from "@/lib/magazine/machines";
import PresetSelect from "@/components/press/PresetSelect";
import { usePresetLists, paperSheetPrice } from "@/lib/settings/presets";
import { trimPaperNote } from "@/lib/magazine/forma";
import { chargeAmount, taka, cutPlanSentence } from "@/lib/press/engine";
import SheetPlan from "@/components/press/SheetPlan";
import SimpleSegment from "@/components/press/SimpleSegment";
import GangSegment from "@/components/press/GangSegment";
import ProductionSummary from "@/components/press/ProductionSummary";
import { modeLabel, type PrintMode } from "@/lib/press/sides";
import {
  num, newId,
  type SegmentState, type SegmentResult, type ChargeRow, type FoldKind, type TriFoldStyle,
  pasteRows,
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
  if (p.s.kind === "gang") return <GangSegment s={p.s} upd={p.upd} />;
  if (p.s.kind === "material" || p.s.kind === "cost") return <SimpleSegment {...p} />;
  return <PrintSegment {...p} />;
}

function PrintSegment({ s, r, bn, upd }: Props) {
  const w = num(s.prodW);
  const h = num(s.prodH);
  const { ranked, picked, resolved, cutPieces, totalSheets, cost, sides, compare, effPlateCount, effImpressions, effBlocks, autoBlocks, effectiveUpsPerPiece, wtImpossible } = r;
  const mode: PrintMode = s.printMode ?? "single";
  const foldKind: FoldKind = s.foldKind ?? "flat";
  const triFoldStyle: TriFoldStyle = s.triFoldStyle ?? "roll";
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

  const { sizes, papers } = usePresetLists();
  const [machines] = useState(loadMachines);
  const b2bT = compare ? cmpTotal(compare.b2b) : 0;
  const wtT = compare ? cmpTotal(compare.wt) : 0;
  const smallInput = "w-full rounded-md border border-border bg-background px-1.5 py-1.5 text-xs text-center outline-none focus:border-primary";

  return (
    <div className="space-y-5">
      <div className="mb-14">
        <StepGuide steps={bn ? ["কাজ", "কাগজ ও মেশিন", "কাটিং ও ছবি", "হিসাব ও দাম"] : ["Job", "Paper & machine", "Cutting", "Cost & price"]} />
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="space-y-10">
      {/* Step 1 */}
      <StepBox n={1} title={bn ? "কাজ" : "Job"} hint={bn ? "কী ছাপবেন, কত পিস, কোন মাপে, কয় রঙে" : "What, how many, size, colours"}>
        <div className="grid gap-3 grid-cols-2">
          <Field label={bn ? "এই অংশের নাম (যেমন কভার)" : "Part name"}>
            <input className={inputCls} value={s.name} onChange={(e) => upd({ name: e.target.value })} placeholder={bn ? "যেমন কভার" : "e.g. Cover"} />
          </Field>
          <Field label={bn ? "কত পিস" : "Quantity"}><NumInput value={s.qty} onChange={(v) => upd({ qty: v })} placeholder="1000" /></Field>
          <div className="sm:col-span-2"><PresetSelect label={bn ? "কাজের মাপ — প্রচলিত মাপ" : "Size"} options={sizes.map((z) => ({ id: z.id, label: z.name, w: z.w, h: z.h }))}
            w={s.prodW} h={s.prodH} onPick={(o) => upd({ prodW: String(o.w), prodH: String(o.h) })}
            onW={(v) => upd({ prodW: v })} onH={(v) => upd({ prodH: v })} /></div>
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <span className="block text-[11px] font-medium text-muted-foreground mb-1">{bn ? "ছাপা" : "Print"}</span>
            <div className="flex flex-wrap gap-1">
              {(["single", "b2b", "wt"] as PrintMode[]).map((m) => (
                <button key={m} type="button" onClick={() => setPrintMode(m)}
                  className={`rounded-md border px-3 py-2 text-xs font-semibold ${mode === m ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:bg-muted"}`}>
                  {m === "single" ? (bn ? "1 পাশ" : "One side") : m === "b2b" ? (bn ? "2 পাশ (জুরি)" : "Both (Juri)") : (bn ? "2 পাশ (ব্যাক টু ব্যাক)" : "Both (back-to-back)")}
                  {m !== "single" && colorFront > 0 && <span className="ml-1 opacity-80">· {platesFor(m)} {bn ? "প্লেট" : "plates"}</span>}
                </button>
              ))}
            </div>
          </div>
          <div className="w-24"><Field label={mode === "single" ? (bn ? "কয় রং" : "Colours") : (bn ? "সামনে রং" : "Front")}>
            <NumInput value={s.colorsFront ?? ""} placeholder="4" onChange={(v) => upd({ colorsFront: v, plateCount: "", printK: "" })} />
          </Field></div>
          {mode !== "single" && <div className="w-24"><Field label={bn ? "পিছনে রং" : "Back"}>
            <NumInput value={s.colorsBack ?? ""} placeholder={s.colorsFront || "4"} onChange={(v) => upd({ colorsBack: v, plateCount: "", printK: "" })} />
          </Field></div>}
        </div>
        {colorFront === 0 && <p className="text-xs font-semibold text-destructive">{bn ? "রং লিখুন — 1 রং = 1 প্লেট, প্লেট নিজে গুনে দেবে।" : "Enter colours — 1 colour = 1 plate."}</p>}
        <details className="rounded-lg border border-border px-3 py-2" open={foldKind !== "flat"}>
          <summary className="cursor-pointer text-sm font-semibold">{bn ? "ভাঁজ (ঐচ্ছিক) — বাই-ফোল্ড / ট্রাই-ফোল্ড" : "Fold (optional)"}{foldKind !== "flat" && <span className="ml-2 text-primary">· {foldKind === "bifold" ? (bn ? "বাই-ফোল্ড" : "Bi-fold") : (bn ? "ট্রাই-ফোল্ড" : "Tri-fold")}</span>}</summary>
          <div className="mt-2 space-y-2">
          <div className="flex flex-wrap gap-1">
            {(["flat", "bifold", "trifold"] as FoldKind[]).map((f) => (
              <button key={f} type="button" onClick={() => upd({ foldKind: f })}
                className={`rounded-md border px-3 py-2 text-xs font-semibold ${foldKind === f ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:bg-muted"}`}>
                {f === "flat" ? (bn ? "সাধারণ লিফলেট" : "Flat leaflet") : f === "bifold" ? (bn ? "বাই-ফোল্ড" : "Bi-fold") : (bn ? "ট্রাই-ফোল্ড" : "Tri-fold")}
              </button>
            ))}
          </div>
        {foldKind === "trifold" && (
          <div className="flex flex-wrap items-end gap-3 rounded-md bg-muted/40 p-3">
            <div>
              <span className="block text-[11px] font-medium text-muted-foreground mb-1">{bn ? "ভাঁজের ধরন" : "Fold style"}</span>
              <div className="flex gap-1">
                {(["roll", "z"] as TriFoldStyle[]).map((f) => (
                  <button key={f} type="button" onClick={() => upd({ triFoldStyle: f })}
                    className={`rounded-md border px-3 py-2 text-xs font-semibold ${triFoldStyle === f ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:bg-muted"}`}>
                    {f === "roll" ? (bn ? "রোল-ফোল্ড" : "Roll fold") : "Z-fold"}
                  </button>
                ))}
              </div>
            </div>
            {triFoldStyle === "roll" && <div className="w-32"><Field label={bn ? "ভেতরের প্যানেল কম (ইঞ্চি)" : "Inner panel less (in)"}><NumInput value={s.foldInset ?? "0.12"} onChange={(v) => upd({ foldInset: v })} /></Field></div>}
            <p className="basis-full text-[10px] text-muted-foreground">{bn ? "এটি শুধু ভাঁজ ও প্যানেলের নির্দেশ; কাগজ, প্লেট বা ছাপার দাম বদলাবে না।" : "Guide only; costing does not change."}</p>
          </div>
        )}
          </div>
        </details>
        {wtImpossible && <p className="text-xs font-semibold text-destructive">{bn ? "এই মাপে ব্যাক টু ব্যাক হয় না (1 টুকরায় সামনে-পিছন 2টা বসে না) — জুরি নিন।" : "Back-to-back is not possible — use Juri."}</p>}
        {compare && compare.b2b.possible && compare.wt.possible && b2bT !== wtT && (
          <p className="rounded-md bg-accent/15 px-3 py-2 text-sm">
            {b2bT > wtT
              ? (bn ? `ব্যাক টু ব্যাকে ${taka(b2bT - wtT)} কম, ${compare.b2b.plates - compare.wt.plates}টা প্লেট কম।` : `Back-to-back saves ${taka(b2bT - wtT)}.`)
              : (bn ? `জুরিতে ${taka(wtT - b2bT)} কম।` : `Juri saves ${taka(wtT - b2bT)}.`)}
          </p>
        )}
      </StepBox>

      {/* Step 2 */}
      <StepBox n={2} title={bn ? "কাগজ ও মেশিন" : "Paper & machine"} hint={bn ? "বাজারের ফুল শিটের মাপ আর কোন মেশিনে ছাপবেন" : "Full sheet size and press"}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border-2 border-foreground/30 bg-card p-4">
            <PresetSelect label={bn ? "কাগজ / ফুল শিট — প্রচলিত মাপ" : "Paper"} options={papers.map((p) => ({ id: p.id, label: p.name, w: p.w, h: p.h }))}
              w={s.sheetW} h={s.sheetH}
              onPick={(o) => { const p = papers.find((x) => x.id === o.id); const pr = p ? paperSheetPrice(p) : ""; upd({ sheetW: String(o.w), sheetH: String(o.h), pickedKey: null, ...(pr ? { sheetPrice: pr } : {}) }); }}
              onW={(v) => upd({ sheetW: v, pickedKey: null })} onH={(v) => upd({ sheetH: v, pickedKey: null })} />
          </div>
          <div className="rounded-xl border-2 border-foreground/30 bg-card p-4">
            <PresetSelect label={bn ? "মেশিন — প্রচলিত মাপ" : "Machine"} options={machines.map((m) => ({ id: m.id, label: m.name, w: m.w, h: m.h }))}
              w={s.machineW} h={s.machineH}
              onPick={(o) => { const m = machines.find((x) => x.id === o.id); upd({ machineW: String(o.w), machineH: String(o.h), pickedKey: null, minW: m?.minW ? String(m.minW) : "", minH: m?.minH ? String(m.minH) : "", ...(m?.plateRate ? { plateRate: m.plateRate } : {}), ...(m?.printRate ? { printRate: m.printRate } : {}) }); }}
              onW={(v) => upd({ machineW: v, pickedKey: null })} onH={(v) => upd({ machineH: v, pickedKey: null })} />
          </div>
        </div>
        <details className="rounded-lg bg-muted/40 px-3 py-2">
          <summary className="cursor-pointer text-sm text-muted-foreground">{bn ? "আরও সেটিং (গ্রিপার, মার্জিন, গ্যাপ, হাতে প্লেট/হাজার) — দরকার না হলে খুলবেন না" : "More settings"}</summary>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
            <Field label={bn ? "গ্রিপার" : "Gripper"}><NumInput value={s.gripper} onChange={(v) => upd({ gripper: v })} /></Field>
            <Field label={bn ? "মার্জিন" : "Margin"}><NumInput value={s.margin} onChange={(v) => upd({ margin: v })} /></Field>
            <Field label={bn ? "গ্যাপ" : "Gap"}><NumInput value={s.gap} onChange={(v) => upd({ gap: v })} /></Field>
            <Field label={bn ? `প্লেট সংখ্যা (অটো ${sides?.plates ?? 0})` : "Plates"}><NumInput value={s.plateCount} placeholder={autoPlate ? String(effPlateCount) : "অটো"} onChange={(v) => upd({ plateCount: v })} /></Field>
            <Field label={bn ? `প্রতি প্লেট কত হাজার (অটো ${autoBlocks})` : "Thousands per plate"}><NumInput value={s.printK ?? ""} placeholder={String(autoBlocks)} onChange={(v) => upd({ printK: v })} /></Field>
          </div>
          {(!autoPlate || !autoImp) && (
            <button type="button" onClick={() => upd({ plateCount: "", printK: "" })} className="mt-2 text-xs font-semibold text-primary hover:underline">{bn ? "সব অটোতে ফিরুন" : "Back to auto"}</button>
          )}
        </details>
      </StepBox>
      </div>

      {/* Step 3 */}
      <StepBox className="lg:sticky lg:top-4" n={3} title={bn ? "কাটিং ও ছবি" : "Cutting"} hint={bn ? "ফুল শিট কীভাবে কেটে মেশিনে দেবেন" : "How to cut the full sheet"}
        right={picked ? <button onClick={() => upd({ pickedKey: null })} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"><RotateCcw className="h-3 w-3" /> {bn ? "সেরাটায় ফিরুন" : "Best"}</button> : null}>
        {!picked || !cost ? (
          <div className="rounded-md bg-destructive/10 px-3 py-8 text-center text-sm font-medium text-destructive">
            {num(s.prodW) <= 0 || num(s.sheetW) <= 0 || num(s.machineW) <= 0
              ? <span className="text-muted-foreground">{bn ? "উপরে কাজের মাপ, ফুল শিট আর মেশিন দিলে এখানে কাটার ছবি আসবে।" : "Enter sizes above to see the cut plan."}</span>
              : wtImpossible
              ? (bn ? "এই মাপে ব্যাক টু ব্যাক হয় না — জুরি নিন।" : "Back-to-back is not possible here — use Juri.")
              : (bn ? "এই মেশিনে এই মাপ বসছে না — তাই কোনো ছবি বা হিসাব দেখানো হচ্ছে না। মাপ বা মেশিন বদলান।" : "This size does not fit — change sizes.")}
          </div>
        ) : (
          <>
            <div className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2">
              <p className="text-sm font-semibold leading-relaxed break-words">
                {cutPlanSentence(num(s.sheetW), num(s.sheetH), { ...picked, upsPerPiece: effectiveUpsPerPiece, upsPerSheet: effectiveUpsPerPiece * picked.parts }, bn)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {num(s.qty)} ÷ {effectiveUpsPerPiece} = {cost.cutPieces} {bn ? "প্রেস শিট" : "press sheets"} → {cost.cutPieces} ÷ {picked.parts} = <b>{cost.totalSheets} {bn ? "ফুল শিট কিনবেন" : "full sheets"}</b>
              </p>
            </div>
            <div className="max-w-3xl mx-auto">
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
                foldKind={foldKind} triFoldStyle={triFoldStyle} foldInset={num(s.foldInset ?? "0.12")}
              />
            </div>
            {sides?.oddUps && (
              <p className="text-xs font-semibold text-destructive">{bn ? `ঘর বেজোড় (${picked.upsPerPiece}) — 1টি ঘর খালি থাকবে; হিসাব ${effectiveUpsPerPiece} পিস ধরে।` : "Odd cell count — one cell blank."}</p>
            )}
            {ranked.filter((x) => x.valid).length > 1 && (
              <details>
                <summary className="cursor-pointer text-sm font-semibold">{bn ? `অন্যভাবে কাটলে দেখুন (${ranked.filter((x) => x.valid).length}টা)` : "Other cut options"}</summary>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {ranked.filter((x) => x.valid).map(({ o, press, full, paper }, idx) => (
                    <button key={o.id} onClick={() => upd({ pickedKey: o.id })}
                      className={`rounded-md border px-2.5 py-1.5 text-left text-xs leading-tight ${picked.id === o.id ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted"}`}>
                      <span className="font-semibold">{o.parts} {bn ? "ভাগ" : "parts"} · {o.pieceW}×{o.pieceH}"</span>
                      {idx === 0 && <span className="ml-1 rounded bg-primary/15 px-1 text-[10px] font-bold text-primary">{bn ? "সেরা" : "Best"}</span>}
                      <span className="block text-[11px] text-muted-foreground">{full} {bn ? "ফুল শিট" : "full"} · {press} {bn ? "ছাপা" : "press"} · {taka(paper)}</span>
                    </button>
                  ))}
                </div>
                {totalSheets > bestFull && (
                  <p className="mt-1 text-xs text-muted-foreground">{bn ? `সেরার চেয়ে ${totalSheets - bestFull} ফুল শিট বেশি (≈ ${taka(totalSheets * num(s.sheetPrice) - bestPaper)} বেশি)` : `${totalSheets - bestFull} more sheets than best`}</p>
                )}
              </details>
            )}
          </>
        )}
      </StepBox>

      </div>

      {/* Step 4 */}
      {picked && cost && (
        <StepBox n={4} tone="price" title={bn ? "হিসাব ও দাম" : "Cost & price"} hint={bn ? "কত শিট, কত ছাপা — আর নিচে সব দাম এক জায়গায়" : "Summary and editable prices"}>
          <ProductionSummary
            note={num(s.sheetW) - picked.cutsX * picked.pieceW > 0.05 || num(s.sheetH) - picked.cutsY * picked.pieceH > 0.05 ? trimPaperNote(bn) : undefined}
            stats={[
              { label: bn ? "প্রতি প্রেস শিটে পিস" : "Pieces per press sheet", value: effectiveUpsPerPiece },
              { label: bn ? "মেশিনে ছাপার শিট" : "Press sheets", value: cutPieces.toLocaleString("en-US") },
              { label: bn ? "মেশিনে মোট চলবে" : "Press passes", value: (sides?.passes ?? cutPieces).toLocaleString("en-US"), sub: mode === "single" ? (bn ? "1 পাশ" : "One side") : (bn ? "সামনে + পিছনে" : "Front + back") },
              { label: bn ? "কিনতে হবে" : "Buy", value: `${totalSheets.toLocaleString("en-US")} ${bn ? "ফুল শিট" : "sheets"}`, sub: `${(totalSheets / 500).toFixed(2)} ${bn ? "রিম" : "ream"}` },
              { label: bn ? "মোট প্লেট" : "Plates", value: effPlateCount },
              { label: bn ? "প্রতি প্লেট ছাপা" : "Per plate", value: `${effBlocks} ${bn ? "হাজার" : "k"}`, sub: bn ? "1000-এর কম হলেও পুরো 1000" : "under 1000 = 1000" },
            ]}
          />

          <div className="rounded-lg border-2 border-primary/40 bg-primary/5 p-4">
            <h3 className="font-semibold">{bn ? "দামের তালিকা — যেকোনো দাম বদলান, হিসাব সাথে সাথে বদলাবে" : "Price list — edit any rate"}</h3>
            <div className="mt-3 divide-y divide-border text-sm">
              <PriceRow label={bn ? "কাগজ" : "Paper"} unit={bn ? "প্রতি ফুল শিট" : "per full sheet"} value={s.sheetPrice} onChange={(v) => upd({ sheetPrice: v })} calc={`${totalSheets} ${bn ? "শিট" : "sheets"}`} total={cost.paper} />
              <PriceRow plates label={bn ? "প্লেট" : "Plate"} unit={bn ? "প্রতি প্লেট" : "per plate"} value={s.plateRate} onChange={(v) => upd({ plateRate: v })} calc={`${effPlateCount} ${bn ? "প্লেট" : "plates"}`} total={num(s.plateRate) * effPlateCount} />
              <PriceRow label={bn ? "ছাপা" : "Printing"} unit={bn ? "প্রতি রং, প্রতি 1000" : "per colour per 1000"} value={s.printRate} onChange={(v) => upd({ printRate: v })} calc={`${effPlateCount} ${bn ? "প্লেট" : "plates"} × ${effBlocks} ${bn ? "হাজার" : "k"}`} total={num(s.printRate) * effImpressions} />
              <PriceRow label={bn ? "কাটিং" : "Cutting"} unit={bn ? "মোট টাকা" : "total"} value={s.cutting} onChange={(v) => upd({ cutting: v })} total={num(s.cutting)} />
              <div className="py-2"><PasteBox p={s.paste ?? pasteFromBacking(s.backing)} printedSheets={totalSheets} onChange={(paste) => upd({ paste, backing: undefined })} />
                {pasteRows(s, totalSheets).map((x) => <div key={x.id} className="flex justify-between pt-1 text-sm"><span>{x.label}</span><b className="tabular-nums">৳{x.amount.toLocaleString("en-US")}</b></div>)}
              </div>

              <details className="py-2" open={s.charges.length > 0 || s.extras.length > 0}>
                <summary className="cursor-pointer text-sm font-semibold">{bn ? "আরও অপশন — লেমিনেশন / ফয়েল / অন্য খরচ (ঐচ্ছিক)" : "More options — lamination / foil / other costs (optional)"}{(s.charges.length + s.extras.length) > 0 && <span className="ml-2 text-primary">· {s.charges.length + s.extras.length} {bn ? "টা যোগ আছে" : "added"}</span>}</summary>
              <div className="py-2 space-y-2">
                <div className="flex items-center justify-between">
                  <div><div className="font-medium">{bn ? "লেমিনেশন / ফয়েল / স্পট" : "Lamination / foil / spot"}</div><div className="text-[11px] text-muted-foreground">{bn ? "দৈর্ঘ্য × প্রস্থ × সংখ্যা × রেট — ফাঁকা রাখলে টুকরার মাপ ও সংখ্যা নিজে বসে" : "L × W × qty × rate"}</div></div>
                  <button onClick={() => setCharges((cs) => [...cs, { id: newId(), label: "", w: "", h: "", qty: "", rate: "" }])}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-xs hover:bg-muted"><Plus className="h-3 w-3" /> {bn ? "যোগ" : "Add"}</button>
                </div>
                {s.charges.map((c, idx) => {
                  const rr = resolved[idx];
                  return (
                    <div key={c.id} className="flex flex-wrap items-center gap-1.5">
                      <input className="w-36 rounded-md border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-primary" value={c.label} onChange={(e) => updCharge(c.id, { label: e.target.value })} placeholder={bn ? "যেমন ম্যাট লেমিনেশন" : "Name"} />
                      <div className="w-14"><NumInput value={c.w} placeholder={String(rr?.w ?? "")} onChange={(v) => updCharge(c.id, { w: v })} className={smallInput} /></div>×
                      <div className="w-14"><NumInput value={c.h} placeholder={String(rr?.h ?? "")} onChange={(v) => updCharge(c.id, { h: v })} className={smallInput} /></div>×
                      <div className="w-16"><NumInput value={c.qty} placeholder={String(rr?.qty ?? "")} onChange={(v) => updCharge(c.id, { qty: v })} className={smallInput} /></div>×
                      <div className="w-16"><NumInput value={c.rate} placeholder={bn ? "রেট" : "rate"} onChange={(v) => updCharge(c.id, { rate: v })} className={smallInput} /></div>
                      <button onClick={() => setCharges((cs) => cs.filter((x) => x.id !== c.id))} className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:text-destructive"><X className="h-3.5 w-3.5" /></button>
                      <span className="ml-auto font-semibold tabular-nums">{rr ? taka(chargeAmount(rr)) : "—"}</span>
                    </div>
                  );
                })}
              </div>

              <div className="py-2 space-y-2">
                <div className="flex items-center justify-between">
                  <div><div className="font-medium">{bn ? "অন্য খরচ" : "Other costs"}</div><div className="text-[11px] text-muted-foreground">{bn ? "ডেলিভারি, ডাই, প্যাকিং…" : "delivery, die, packing…"}</div></div>
                  <button onClick={() => upd({ extras: [...s.extras, { id: newId(), label: "", amount: "" }] })}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-xs hover:bg-muted"><Plus className="h-3 w-3" /> {bn ? "যোগ" : "Add"}</button>
                </div>
                {s.extras.map((x) => (
                  <div key={x.id} className="grid grid-cols-[1fr_auto] items-center gap-1.5 sm:flex">
                    <input className="col-span-2 w-full sm:w-48 rounded-md border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-primary" value={x.label}
                      onChange={(e) => upd({ extras: s.extras.map((r2) => (r2.id === x.id ? { ...r2, label: e.target.value } : r2)) })} placeholder={bn ? "নাম" : "Name"} />
                    <div className="w-full sm:w-28"><NumInput value={x.amount} placeholder={bn ? "টাকা" : "amount"} onChange={(v) => upd({ extras: s.extras.map((r2) => (r2.id === x.id ? { ...r2, amount: v } : r2)) })} className={smallInput} /></div>
                    <button onClick={() => upd({ extras: s.extras.filter((r2) => r2.id !== x.id) })} className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:text-destructive"><X className="h-3.5 w-3.5" /></button>
                    <span className="col-span-2 text-right sm:ml-auto font-semibold tabular-nums">{taka(num(x.amount))}</span>
                  </div>
                ))}
              </div>
              </details>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-primary px-4 py-3 text-primary-foreground">
              <div><div className="text-xs opacity-80">{bn ? "এই অংশের মোট খরচ" : "Part cost"}</div><div className="text-3xl font-extrabold tabular-nums">{taka(cost.grandTotal)}</div></div>
              <div className="text-right"><div className="text-xs opacity-80">{bn ? "প্রতি পিস" : "Per piece"}</div><div className="text-xl font-bold tabular-nums">{taka(cost.perPiece)}</div></div>
            </div>
            <PriceRow label={bn ? "লাভ %" : "Profit %"} unit={bn ? "খরচের উপর" : "on cost"} value={s.profitPct ?? ""} onChange={(v) => upd({ profitPct: v })}
              total={Math.round(cost.grandTotal * num(s.profitPct ?? "")) / 100} />
            <PriceRow label={bn ? "ভ্যাট / বাড়তি %" : "VAT / extra %"} unit={bn ? "লাভের পরের দামের উপর" : "after profit"} value={s.extraPct ?? ""} onChange={(v) => upd({ extraPct: v })}
              total={Math.round(cost.grandTotal * (1 + num(s.profitPct ?? "") / 100) * num(s.extraPct ?? "")) / 100} />
            {(num(s.profitPct ?? "") > 0 || num(s.extraPct ?? "") > 0) && (() => {
              const sell = sellingPrice(cost.grandTotal, s.profitPct, s.extraPct);
              const q = num(s.qty);
              return (
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg border-2 border-accent p-3"><div className="text-xs text-muted-foreground">{bn ? "বিক্রি দাম" : "Selling price"}</div><div className="text-2xl font-bold tabular-nums">{taka(sell)}</div></div>
                  <div className="rounded-lg border-2 border-accent p-3"><div className="text-xs text-muted-foreground">{bn ? "প্রতি পিস বিক্রি দাম" : "Selling per piece"}</div><div className="text-2xl font-bold tabular-nums">{taka(q > 0 ? Math.round((sell / q) * 1000) / 1000 : 0)}</div></div>
                </div>
              );
            })()}
          </div>

          <details>
            <summary className="cursor-pointer text-sm font-semibold">{bn ? "বিস্তারিত হিসাব দেখুন" : "Show detailed steps"}</summary>
            <div className="mt-2 divide-y divide-border/70">
              {cost.steps.map((st, i) => (
                <div key={st.key} className="flex items-start justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold">{bn ? `${i + 1}. ${st.labelBn}` : `${i + 1}. ${st.labelEn}`}</div>
                    <div className="text-[11px] text-muted-foreground break-words">{st.formula}</div>
                  </div>
                  <div className="text-sm font-bold tabular-nums shrink-0">{st.isMoney ? taka(st.value) : st.value}</div>
                </div>
              ))}
            </div>
            {compare && (
              <div className="mt-3 rounded-md border border-border overflow-hidden text-xs tabular-nums">
                <div className="grid grid-cols-5 bg-muted px-2 py-1 font-semibold">
                  <span></span><span className="text-right">{bn ? "শিট" : "Sheets"}</span><span className="text-right">{bn ? "প্লেট" : "Plates"}</span><span className="text-right">{bn ? "চালানো" : "Runs"}</span><span className="text-right">{bn ? "মোট" : "Total"}</span>
                </div>
                {([["b2b", compare.b2b], ["wt", compare.wt]] as const).map(([m, x]) => (
                  <div key={m} className={`grid grid-cols-5 px-2 py-1 ${mode === m ? "font-bold text-primary" : ""}`}>
                    <span>{modeLabel(m, bn)}{!x.possible && <span className="block text-destructive">{bn ? "হয় না" : "N/A"}</span>}</span>
                    <span className="text-right">{x.totalSheets}</span><span className="text-right">{x.plates}</span><span className="text-right">{x.passes}</span><span className="text-right">{taka(cmpTotal(x))}</span>
                  </div>
                ))}
              </div>
            )}
          </details>
        </StepBox>
      )}
    </div>
  );
}
