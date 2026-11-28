import { useRef } from "react";
import { effectiveUpsForMode, isSamePlateMode, modeShort } from "@/lib/press/sides";
import CostLinesEditor from "@/components/press/CostLinesEditor";
import { segCostCtx } from "@/lib/press/segment";
import { PasteBox } from "./LayersBox";
import PasteFitView, { PastePrintView } from "./PasteFitView";
import { pasteFromBacking } from "@/lib/press/pasting";
// One segment of a job (cover / inside pages / insert …).
// Same calculator UI as before, now driven by props so several can live on one page.

import { sellingPrice } from "@/lib/press/selling";
import { RotateCcw } from "lucide-react";
import { Step, StepBox, StepGuide, PriceRow } from "@/components/press/StepUI";
import { useMachines } from "@/lib/magazine/machines";
import PresetSelect from "@/components/press/PresetSelect";
import { usePresetLists, paperSheetPrice } from "@/lib/settings/presets";
import { trimPaperNote } from "@/lib/magazine/forma";
import { taka, cutPlanSentence } from "@/lib/press/engine";
import SheetPlan from "@/components/press/SheetPlan";
import LayoutTip from "@/components/press/LayoutTip";
import OwnCutBox from "@/components/press/OwnCutBox";
import UnitInput from "@/components/UnitInput";
import UnitToggle from "@/components/UnitToggle";
import { useUnit } from "@/lib/useUnit";
import { UNIT_LABEL_SHORT, formatIn } from "@/lib/units";
import SimpleSegment from "@/components/press/SimpleSegment";
import GangSegment from "@/components/press/GangSegment";
import ProductionSummary, { passText } from "@/components/press/ProductionSummary";
import { modeLabel, type PrintMode } from "@/lib/press/sides";
import {
  num,
  type SegmentState, type SegmentResult, type ExtraRow, type FoldKind, type TriFoldStyle,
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
  const { unit } = useUnit();
  const u = UNIT_LABEL_SHORT[unit];
  const w = num(s.prodW);
  const h = num(s.prodH);
  const { ranked, picked, resolved, cutPieces, totalSheets, cost, sides, compare, topPlans, effPlateCount, effImpressions, effBlocks, autoBlocks, effectiveUpsPerPiece, wtImpossible } = r;
  const mode: PrintMode = s.printMode ?? "single";
  const lastBothMode = useRef<PrintMode>("b2b");
  if (mode !== "single") lastBothMode.current = mode;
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

  const { sizes, papers } = usePresetLists();
  const machines = useMachines();
  const cmpEntries = compare
    ? ([["b2b", compare.b2b], ["wt", compare.wt], ["wtumble", compare.wtumble]] as const)
    : [];
  const possibleCmp = cmpEntries.filter(([, x]) => x.possible).map(([m, x]) => ({ m, x, total: cmpTotal(x) })).sort((a, b) => a.total - b.total);
  const cheapestCmp = possibleCmp[0];
  const currentCmp = possibleCmp.find((c) => c.m === mode);
  // Old saves kept lamination/foil in a separate `charges` list. Show those rows
  // in the universal editor, then convert them to ordinary extras on any edit.
  const costLines: ExtraRow[] = [
    ...s.charges.map((c, idx) => {
      const rr = resolved[idx];
      return {
        id: `legacy-charge-${c.id}`,
        label: c.label || (bn ? "নিজের খরচ" : "Own cost"),
        amount: "",
        f: [String(rr?.w ?? 0), String(rr?.h ?? 0), String(rr?.qty ?? 0), String(rr?.rate ?? 0)],
        total: "",
      } as ExtraRow;
    }),
    ...s.extras,
  ];

  return (
    <div className="space-y-5">
      <div className="mb-14 flex items-center justify-between gap-3 flex-wrap">
        <StepGuide steps={bn ? ["কাজ", "কাগজ ও মেশিন", "কাটিং ও ছবি", "হিসাব ও দাম"] : ["Job", "Paper & machine", "Cutting & layout", "Cost & price"]} />
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="space-y-10">
      {/* Step 1 */}
      <StepBox n={1} title={bn ? "কাজ" : "Job"} hint={bn ? "কী ছাপবেন, কত পিস, কোন মাপে, কয় রঙে" : "What, how many, size, colours"}>
        <div className="grid gap-3 grid-cols-2">
          <Field label={bn ? "এই অংশের নাম (যেমন কভার)" : "Part name"}>
            <input className={inputCls} value={s.name} onChange={(e) => upd({ name: e.target.value })} placeholder={bn ? "যেমন কভার" : "e.g. Cover"} />
          </Field>
          <Field label={bn ? "কত পিস" : "Quantity"}><NumInput value={s.qty} onChange={(v) => upd({ qty: v })} /><span className="mt-1 block text-xs text-muted-foreground">{bn ? "আলাদা নাম/ডিজাইন হলে (যেমন ৬ জনের কার্ড) 'এক শিটে অনেক কাজ' ব্যবহার করুন" : "Different names/designs? Use 'Many jobs on one sheet'"}</span></Field>
          <div className="sm:col-span-2"><PresetSelect label={bn ? "কাজের মাপ — প্রচলিত মাপ" : "Size"} options={sizes.map((z) => ({ id: z.id, label: z.name, w: z.w, h: z.h }))}
            w={s.prodW} h={s.prodH} onPick={(o) => upd({ prodW: String(o.w), prodH: String(o.h) })}
            onW={(v) => upd({ prodW: v })} onH={(v) => upd({ prodH: v })} /></div>
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <div className="space-y-2">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[11px] font-medium text-muted-foreground">{bn ? "ছাপা" : "Print"}</span>
                {mode === "single" && (
                  <LayoutTip
                    anchor="two-sided"
                    en="Sheetwise = separate front/back plates. Work-and-Turn = 1 plate, flip left↔right (same gripper, ≥2 cols). Work-and-Tumble (2-Gripper) = 1 plate, flip top↕bottom (leaves gripper on both edges, ≥2 rows, trim sheets square)."
                    bn="Sheetwise = সামনে-পিছনে আলাদা প্লেট। Work-and-Turn = ১ প্লেট, বাম-ডানে উল্টানো (১ গ্রিপার, ২+ কলাম)। Work-and-Tumble (2-Gripper) = ১ প্লেট, উপর-নিচে উল্টানো (উপর-নিচ দুই দিকেই গ্রিপার, ২+ সারি, শিট সমান কাটা জরুরি)।"
                  />
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setPrintMode("single")}
                  className={`rounded-md border px-3 py-2 text-xs font-semibold ${mode === "single" ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:bg-muted"}`}
                >
                  {bn ? "একপাশ ছাপা" : "Single-side printing"}
                </button>
                <button
                  type="button"
                  onClick={() => { if (mode === "single") setPrintMode(lastBothMode.current); }}
                  className={`rounded-md border px-3 py-2 text-xs font-semibold ${mode !== "single" ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:bg-muted"}`}
                >
                  {bn ? "দুইপাশ ছাপা" : "Both-side printing"}
                </button>
              </div>
            </div>
            {mode !== "single" && (
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[11px] font-medium text-muted-foreground">{bn ? "দুইপাশ ছাপার পদ্ধতি" : "Both-side printing method"}</span>
                  <LayoutTip
                    anchor="two-sided"
                    en="Sheetwise = separate front/back plates. Work-and-Turn = 1 plate, flip left↔right (same gripper, ≥2 cols). Work-and-Tumble (2-Gripper) = 1 plate, flip top↕bottom (leaves gripper on both edges, ≥2 rows, trim sheets square)."
                    bn="Sheetwise = সামনে-পিছনে আলাদা প্লেট। Work-and-Turn = ১ প্লেট, বাম-ডানে উল্টানো (১ গ্রিপার, ২+ কলাম)। Work-and-Tumble (2-Gripper) = ১ প্লেট, উপর-নিচে উল্টানো (উপর-নিচ দুই দিকেই গ্রিপার, ২+ সারি, শিট সমান কাটা জরুরি)।"
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  {(["b2b", "wt", "wtumble"] as PrintMode[]).map((m) => (
                    <button key={m} type="button" onClick={() => setPrintMode(m)}
                      className={`rounded-md border px-3 py-2 text-xs font-semibold ${mode === m ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:bg-muted"}`}>
                      {modeShort(m, bn)}
                      {colorFront > 0 && <span className="ml-1 opacity-80">· {platesFor(m)} {bn ? "প্লেট" : "plates"}</span>}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="w-24"><Field label={mode === "single" ? (bn ? "কয় রং" : "Colours") : (bn ? "সামনে রং" : "Front")}>
            <NumInput value={s.colorsFront ?? ""} onChange={(v) => upd({ colorsFront: v, plateCount: "", printK: "" })} />
          </Field></div>
          {mode !== "single" && <div className="w-24"><Field label={bn ? "পিছনে রং" : "Back"}>
            <NumInput value={s.colorsBack ?? ""} onChange={(v) => upd({ colorsBack: v, plateCount: "", printK: "" })} />
            {!(s.colorsBack ?? "").trim() && <span className="text-xs font-semibold text-destructive">{bn ? "পিছনে কয় রং, লিখুন" : "Enter back colours"}</span>}
          </Field></div>}
        </div>
        {colorFront === 0 && <p className="text-xs font-semibold text-destructive">{bn ? "রং লিখুন — 1 রং = 1 প্লেট, প্লেট নিজে গুনে দেবে।" : "Enter colours — 1 colour = 1 plate."}</p>}
        {mode === "single" ? <p className="rounded-lg border border-border px-3 py-2 text-xs text-muted-foreground">{bn ? "ভাঁজ (বাই-ফোল্ড/ট্রাই-ফোল্ড): ভাঁজ করা লিফলেটে দুই পাশে ছাপা লাগে — দুই পাশ ছাপা বাছলে ভাঁজের অপশন আসবে।" : "Fold (bi/tri-fold): folded leaflets need both sides printed — choose two-sided printing to see fold options."}</p> : <details className="rounded-lg border border-border px-3 py-2" open={foldKind !== "flat"}>
          <summary className="cursor-pointer text-sm font-semibold">{bn ? "ভাঁজ (ঐচ্ছিক)" : "Fold (optional)"}{foldKind !== "flat" && <span className="ml-2 text-primary">· {foldKind === "bifold" ? (bn ? "বাই-ফোল্ড · 4 পৃষ্ঠা" : "Bi-fold · 4 pages") : foldKind === "trifold" ? (bn ? "ট্রাই-ফোল্ড · 6 পৃষ্ঠা" : "Tri-fold · 6 pages") : (bn ? "4 প্যানেল · 8 পৃষ্ঠা" : "4 panels · 8 pages")}</span>}</summary>
          <div className="mt-2 space-y-2">
          <div className="flex flex-wrap gap-1">
            {(["flat", "bifold", "trifold", "fourfold8"] as FoldKind[]).map((f) => (
              <button key={f} type="button" onClick={() => upd({ foldKind: f })}
                className={`rounded-md border px-3 py-2 text-xs font-semibold ${foldKind === f ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:bg-muted"}`}>
                {f === "flat" ? (bn ? "সাধারণ লিফলেট" : "Flat leaflet") : f === "bifold" ? (bn ? "বাই-ফোল্ড · 4 পৃষ্ঠা" : "Bi-fold · 4 pages") : f === "trifold" ? (bn ? "ট্রাই-ফোল্ড · 6 পৃষ্ঠা" : "Tri-fold · 6 pages") : (bn ? "4 প্যানেল · 8 পৃষ্ঠা" : "4 panels · 8 pages")}
              </button>
            ))}
          </div>
        {(foldKind === "trifold" || foldKind === "fourfold8") && (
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
            {triFoldStyle === "roll" && <div className="w-32"><Field label={bn ? `ভেতরে ঢোকা প্যানেল কম (${u})` : `Fold-in panel less (${u})`}><UnitInput value={s.foldInset ?? "0.12"} onChange={(v) => upd({ foldInset: v })} /></Field></div>}
            <p className="basis-full text-[10px] text-muted-foreground">{bn ? "এটি শুধু ভাঁজ ও প্যানেলের নির্দেশ; কাগজ, প্লেট বা ছাপার দাম বদলাবে না।" : "Guide only; costing does not change."}</p>
          </div>
        )}
          </div>
        </details>}
        {wtImpossible && <p className="text-xs font-semibold text-destructive">{mode === "wtumble"
          ? (bn ? "এই মাপে Work-and-Tumble (2-Gripper) হয় না (উপর-নিচে কমপক্ষে 2 সারি আর দুই দিকে গ্রিপার জায়গা লাগে) — Work-and-Turn বা Sheetwise বেছে নিন।" : "Work-and-Tumble (2-Gripper) is not possible here (needs at least 2 rows plus double gripper) — try Work-and-Turn or Sheetwise.")
          : (bn ? "এই মাপে Work-and-Turn হয় না (পাশাপাশি কমপক্ষে 2 কলাম লাগে) — Work-and-Tumble (2-Gripper) বা Sheetwise বেছে নিন।" : "Work-and-Turn is not possible here (needs at least 2 columns) — try Work-and-Tumble (2-Gripper) or Sheetwise.")}</p>}
        {cheapestCmp && currentCmp && cheapestCmp.m !== mode && currentCmp.total > cheapestCmp.total && (
          <p className="rounded-md bg-accent/15 px-3 py-2 text-sm">
            {bn
              ? `${modeShort(cheapestCmp.m, true)}-এ ${taka(currentCmp.total - cheapestCmp.total)} কম${currentCmp.x.plates > cheapestCmp.x.plates ? `, ${currentCmp.x.plates - cheapestCmp.x.plates}টা প্লেট কম` : ""}।`
              : `${modeShort(cheapestCmp.m, false)} saves ${taka(currentCmp.total - cheapestCmp.total)}${currentCmp.x.plates > cheapestCmp.x.plates ? ` (${currentCmp.x.plates - cheapestCmp.x.plates} fewer plates)` : ""}.`}
          </p>
        )}
      </StepBox>

      {/* Step 2 */}
      <StepBox n={2} title={bn ? "কাগজ ও মেশিন" : "Paper & machine"} hint={bn ? "বাজারের ফুল শিটের মাপ আর কোন মেশিনে ছাপবেন" : "Full sheet size and printing machine"}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border-2 border-foreground/30 bg-card p-4">
            <PresetSelect label={bn ? "কাগজ / ফুল শিট — প্রচলিত মাপ" : "Paper"} options={papers.map((p) => ({ id: p.id, label: p.name, w: p.w, h: p.h }))}
              w={s.sheetW} h={s.sheetH}
              onPick={(o) => { const p = papers.find((x) => x.id === o.id); const pr = p ? paperSheetPrice(p) : ""; upd({ sheetW: String(o.w), sheetH: String(o.h), pickedKey: null, ...(pr ? { sheetPrice: pr } : {}) }); }}
              onW={(v) => upd({ sheetW: v, pickedKey: null })} onH={(v) => upd({ sheetH: v, pickedKey: null })} />
            <div className="mt-3 w-40"><Field label={bn ? "শিটের দাম (প্রতি ফুল শিট)" : "Price per full sheet"}><NumInput value={s.sheetPrice} onChange={(v) => upd({ sheetPrice: v })} /></Field></div>
          </div>
          <div className="rounded-xl border-2 border-foreground/30 bg-card p-4">
            <PresetSelect label={bn ? "মেশিন — প্রচলিত মাপ" : "Machine"} options={machines.map((m) => ({ id: m.id, label: m.name, w: m.w, h: m.h }))}
              w={s.machineW} h={s.machineH}
              onPick={(o) => { const m = machines.find((x) => x.id === o.id); upd({ machineW: String(o.w), machineH: String(o.h), pickedKey: null, minW: m?.minW ? String(m.minW) : "", minH: m?.minH ? String(m.minH) : "", ...(m?.plateRate ? { plateRate: m.plateRate } : {}), ...(m?.printRate ? { printRate: m.printRate } : {}) }); }}
              onW={(v) => upd({ machineW: v, pickedKey: null })} onH={(v) => upd({ machineH: v, pickedKey: null })} />
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Field label={bn ? "প্লেট রেট" : "Plate cost (each)"}><NumInput value={s.plateRate} onChange={(v) => upd({ plateRate: v })} /></Field>
              <Field label={bn ? "ছাপা /1000" : "Printing rate (per 1000 sheets)"}><NumInput value={s.printRate} onChange={(v) => upd({ printRate: v })} /></Field>
            </div>
          </div>
        </div>
        <details className="rounded-xl border-[3px] border-primary bg-primary/5 px-3 py-2 shadow-sm">
          <summary className="cursor-pointer py-1 text-base font-bold text-primary">{bn ? "আরও সেটিং (ওয়েস্টেজ, গ্রিপার, মার্জিন, প্রোডাক্টের মাঝে গ্যাপ) — দরকার না হলে খুলবেন না" : "More settings"}</summary>
          <div className="mt-2">
            <LayoutTip
              anchor="gripper-margin"
              labelEn="Press gaps & bleed tip"
              labelBn="গ্রিপার, ব্লিড ও ডাই-কাট গ্যাপ টিপস"
              en="Typical gripper: 10–12 mm (~0.4–0.5 in); Work-and-Tumble deducts gripper from BOTH edges. Full-bleed jobs need 3 mm bleed each side (6 mm gutter between designs). Die-cutting typically needs 3–4 mm gap between blades so the die wood doesn't crack."
              bn="সাধারণত গ্রিপার 10–12 mm (~0.4–0.5 ইঞ্চি); Work-and-Tumble-এ উপর-নিচ দুই দিকেই গ্রিপার বাদ যায়। ব্লিড থাকলে প্রতি পাশে 3 mm (দুই কাজের মাঝে মোট 6 mm গ্যাপ) রাখুন। ডাই-কাটিং হলে ব্লেডের মাঝে সাধারণত 3–4 mm গ্যাপ রাখলে ডাই-বোর্ড ভাঙে না।"
            />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
            <Field label={bn ? "ওয়েস্টেজ (অতিরিক্ত ফুল শিট)" : "Wastage (extra full sheets)"}><NumInput value={s.spare ?? ""} onChange={(v) => upd({ spare: v })} /></Field>
            <Field label={bn ? `গ্রিপার (${u})` : `Gripper (${u})`}><UnitInput value={s.gripper} onChange={(v) => upd({ gripper: v })} /></Field>
            <Field label={bn ? `মার্জিন (${u})` : `Margin (${u})`}><UnitInput value={s.margin} onChange={(v) => upd({ margin: v })} /></Field>
            <Field label={bn ? `প্রতিটা প্রোডাক্টের মাঝে গ্যাপ (${u})` : `Gap between products (${u})`}><UnitInput value={s.gap} onChange={(v) => upd({ gap: v })} /></Field>
          </div>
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
              ? (mode === "wtumble"
                ? (bn ? "এই মাপে Work-and-Tumble (2-Gripper) হয় না — Work-and-Turn বা Sheetwise নিন।" : "Work-and-Tumble (2-Gripper) does not fit here — try Work-and-Turn or Sheetwise.")
                : (bn ? "এই মাপে Work-and-Turn হয় না — Work-and-Tumble (2-Gripper) বা Sheetwise নিন।" : "Work-and-Turn does not fit here — try Work-and-Tumble (2-Gripper) or Sheetwise."))
              : (bn ? "এই মেশিনে এই মাপ বসছে না — তাই কোনো ছবি বা হিসাব দেখানো হচ্ছে না। মাপ বা মেশিন বদলান।" : "This size does not fit — change sizes.")}
          </div>
        ) : (
          <>
            <div className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2">
              <p className="text-sm font-semibold leading-relaxed break-words">
                {cutPlanSentence(num(s.sheetW), num(s.sheetH), { ...picked, upsPerPiece: effectiveUpsPerPiece, upsPerSheet: effectiveUpsPerPiece * picked.parts }, bn, false, { f: (n) => formatIn(n, unit), u })}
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
                stripCols={picked.strip?.cols} stripRows={picked.strip?.rows}
                prodW={w} prodH={h} rotated={picked.rotated}
                gripper={num(s.gripper)} margin={num(s.margin)} gap={num(s.gap)}
                machineW={num(s.machineW)} machineH={num(s.machineH)}
                upsPerPiece={picked.upsPerPiece} wastePct={picked.wastePct}
                bn={bn} mode={mode}
                foldKind={foldKind} triFoldStyle={triFoldStyle} foldInset={num(s.foldInset ?? "0.12")}
              />
            </div>
            {isSamePlateMode(mode) && effectiveUpsPerPiece < picked.upsPerPiece && (
              <p className="text-xs font-semibold text-destructive">{mode === "wtumble"
                ? (bn ? `${picked.upsPerPiece} ঘরের মধ্যে ${picked.upsPerPiece - effectiveUpsPerPiece}টি খালি থাকবে (উপর-নিচে উল্টালে মাঝের সারি নিজের জায়গায় পড়ে, পিছন মেলে না) — হিসাব ${effectiveUpsPerPiece} পিস ধরে। অন্য কাটিং বেছে দেখুন।` : `${picked.upsPerPiece - effectiveUpsPerPiece} of ${picked.upsPerPiece} cells stay blank (middle row cannot pair when tumbled) — counted as ${effectiveUpsPerPiece}.`)
                : (bn ? `${picked.upsPerPiece} ঘরের মধ্যে ${picked.upsPerPiece - effectiveUpsPerPiece}টি খালি থাকবে (পাশে উল্টালে মাঝের কলাম নিজের জায়গায় পড়ে, পিছন মেলে না) — হিসাব ${effectiveUpsPerPiece} পিস ধরে। অন্য কাটিং বেছে দেখুন।` : `${picked.upsPerPiece - effectiveUpsPerPiece} of ${picked.upsPerPiece} cells stay blank (middle column cannot pair when turned) — counted as ${effectiveUpsPerPiece}.`)}</p>
            )}
            {ranked.filter((x) => x.valid).length > 1 && (
              <details>
                <summary className="cursor-pointer text-sm font-semibold">{bn ? `অন্যভাবে কাটলে দেখুন (${ranked.filter((x) => x.valid).length}টা)` : "Other cut options"}</summary>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {ranked.filter((x) => x.valid).filter((x, i, arr) => arr.findIndex((y) => y.o.parts === x.o.parts && y.o.pieceW === x.o.pieceW && y.o.pieceH === x.o.pieceH && y.full === x.full && y.press === x.press && (y.o.upsPerPiece === x.o.upsPerPiece)) === i || x.o.id === picked.id).map(({ o, press, full, paper }, idx) => (
                    <button key={o.id} onClick={() => upd({ pickedKey: o.id })}
                      className={`rounded-md border px-2.5 py-1.5 text-left text-xs leading-tight ${picked.id === o.id ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted"}`}>
                      <span className="font-semibold">{o.parts} {bn ? "ভাগ" : "parts"} · {formatIn(o.pieceW, unit)}×{formatIn(o.pieceH, unit)} {u}</span>
                      <span className="block text-[11px] text-muted-foreground">{bn ? "প্রতি টুকরায়" : "per part"} {o.cols}×{o.rows}{o.strip ? ` + ${o.strip.cols}×${o.strip.rows}` : ""} = {isSamePlateMode(mode) ? effectiveUpsForMode(mode, o.upsPerPiece, o.cols, o.rows) : o.upsPerPiece} {bn ? "পিস" : "pcs"}{o.strip ? (bn ? " · মিশ্র (কিছু ঘুরিয়ে)" : " · mixed") : o.rotated ? (bn ? " · পণ্য ঘুরিয়ে" : " · turned") : ""}</span>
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
            <OwnCutBox bn={bn} u={u} w={s.cutW ?? ""} h={s.cutH ?? ""} status={r.customCut} extra={r.customCut === "ok" && r.autoBestPaper != null ? totalSheets * num(s.sheetPrice) - r.autoBestPaper : 0}
              onChange={(cutW, cutH) => upd({ cutW, cutH, pickedKey: null })} />
          </>
        )}
        {!picked && (s.cutW || s.cutH) && (
          <>
            <OwnCutBox bn={bn} u={u} w={s.cutW ?? ""} h={s.cutH ?? ""} status={r.customCut} extra={0} onChange={(cutW, cutH) => upd({ cutW, cutH, pickedKey: null })} />
          </>
        )}
      </StepBox>

      </div>

      {/* Step 4 */}
      {picked && cost && (
        <>
        <StepBox n={4} title={bn ? "পেস্টিং ও অন্যান্য খরচ" : "Pasting & other costs"} hint={bn ? "স্তর, পেস্টিং রেট, লেমিনেশন, ডাই ইত্যাদি এখানে দিন — দাম পরের ধাপে দেখাবে" : "Layers and extra costs — totals shown in the next step"}>
            <div className="space-y-3 text-sm">
              <div className="py-2"><PasteBox p={s.paste ?? pasteFromBacking(s.backing)} printedSheets={totalSheets} onChange={(paste) => upd({ paste, backing: undefined })} />
                {pasteRows(s, totalSheets).map((x) => <div key={x.id} className="pt-1"><div className="flex justify-between text-sm"><span>{x.label}</span><b className="tabular-nums">৳{x.amount.toLocaleString("en-US")}</b></div>{x.fit && <PasteFitView fit={x.fit} name={x.name} sheets={x.sheets} />}{x.print && <PastePrintView p={x.print} name={x.name} />}</div>)}
              </div>
            </div>
            <div className="mt-3 space-y-2 rounded-lg border-[3px] border-primary bg-card p-3">
              <div className="flex items-center justify-between">
                <div><div className="text-base font-bold">{bn ? "অন্যান্য খরচ" : "Other costs"}</div><div className="text-[11px] text-muted-foreground">{bn ? "লেমিনেশন, ফয়েল, ডাই, বাইন্ডিং…" : "lamination, foil, die, binding…"}</div></div>
              </div>
              <CostLinesEditor lines={costLines} onChange={(extras) => upd({ charges: [], extras })} ctx={segCostCtx(s, totalSheets)} />
            </div>
        </StepBox>
        <StepBox n={5} tone="price" title={bn ? "হিসাব ও দাম" : "Cost & price"} hint={bn ? "কত শিট, কত ছাপা — আর নিচে সব দাম এক জায়গায়" : "Summary and editable prices"}>
          <div>


            {(() => {
              const layers = pasteLayerSummaries(pasteRows(s, totalSheets), bn);
              const passes = sides?.passes ?? cutPieces;
              const parts = picked.cutsX * picked.cutsY;
              const pressW = picked.pieceW, pressH = picked.pieceH;
              const machine = machines.find((m) => (m.w >= pressW && m.h >= pressH) || (m.w >= pressH && m.h >= pressW));
              const listed = [
                ...cost.chargeTotals.map((c) => ({ label: c.label || (bn ? "নিজের খরচ" : "Own cost"), amount: c.amount })),
                ...cost.extraTotals.map((c) => ({ label: c.label || (bn ? "অন্যান্য খরচ" : "Other cost"), amount: c.amount })),
                ...(cost.cutting ? [{ label: bn ? "কাটিং" : "Cutting", amount: cost.cutting }] : []),
              ];
              const known = cost.paper + cost.plate + cost.printing + listed.reduce((a, b) => a + b.amount, 0);
              const rest = Math.round((cost.grandTotal - known) * 100) / 100;
              const styleTxt = mode === "single" ? (bn ? "শুধু সামনে (1 পাশ)" : "Front only (1 side)") : modeLabel(mode, bn);
              const priceList = [
                    { label: bn ? "কাগজ" : "Paper", amount: cost.paper },
                    { label: bn ? "প্লেট" : "Plates", amount: cost.plate },
                    { label: bn ? "ছাপা" : "Printing", amount: cost.printing },
                    ...listed,
                    ...(Math.abs(rest) > 0.01 ? [{ label: bn ? "পেস্টিং ও অন্যান্য" : "Pasting & other", amount: rest }] : []),
                  ];
              return (<>
                <ProductionSummary
                  className="mt-4"
                  note={num(s.sheetW) - picked.cutsX * picked.pieceW > 0.05 || num(s.sheetH) - picked.cutsY * picked.pieceH > 0.05 ? trimPaperNote(bn) : undefined}
                  steps={bn ? [
                    `কাগজ আনা: বড় শিট ${s.sheetW}×${s.sheetH}" — মোট ${totalSheets.toLocaleString("en-US")}টা (${(totalSheets / 500).toFixed(2)} রিম)`,
                    `কাটিং: ${picked.cutsX}×${picked.cutsY} = ${parts} ভাগ — প্রতিটা কাটা কাগজ ${pressW}×${pressH}"`,
                    `মেশিন: ${machine ? machine.name : "—"} — কাটা কাগজে ${effectiveUpsPerPiece}টা প্রোডাক্ট`,
                    `ছাপার ধরন: ${styleTxt}`,
                    ...pasteSummary(pasteRows(s, totalSheets), machine?.name),
                  ] : [
                    `Paper: big sheet ${s.sheetW}×${s.sheetH}" — ${totalSheets.toLocaleString("en-US")} sheets`,
                    `Cutting: ${picked.cutsX}×${picked.cutsY} = ${parts} parts — each ${pressW}×${pressH}"`,
                    `Machine: ${machine ? machine.name : "—"} — ${effectiveUpsPerPiece} products per cut sheet`,
                    `Print style: ${styleTxt}`,
                    ...pasteSummary(pasteRows(s, totalSheets), machine?.name),
                  ]}
                  stats={[
                    { label: bn ? "মোট বড় শিট কিনতে হবে" : "Big sheets to buy", value: totalSheets.toLocaleString("en-US"), sub: `${(totalSheets / 500).toFixed(2)} ${bn ? "রিম" : "ream"}` },
                    { label: bn ? "অতিরিক্ত বড় শিট (ওয়েস্টেজ)" : "Extra big sheets (wastage)", value: Math.max(0, totalSheets - Math.ceil(cutPieces / Math.max(1, parts))), sub: bn ? "মেকরেডি/নষ্ট" : "make-ready/waste" },
                    { label: bn ? "প্রতিটা বড় শিট থেকে কয়টা কাগজ কাটা যায়" : "Cut sheets per big sheet", value: parts },
                    { label: bn ? "কাটিং করা কাগজে কয়টা প্রোডাক্ট বসবে" : "Products per cut sheet", value: effectiveUpsPerPiece },
                    { label: bn ? "মেশিনে ছাপার কাগজ" : "Sheets on machine", value: cutPieces.toLocaleString("en-US") },
                    { label: bn ? "মেশিনে যাওয়া কাগজের মাপ" : "Sheet size on machine", value: `${pressW}×${pressH}"` },
                    { label: bn ? "মেশিনে মোট ছাপা" : "Total impressions", value: passText(cutPieces, passes), sub: mode === "single" ? (bn ? "1 পাশ" : "One side") : (bn ? "সামনে + পিছনে" : "Front + back") },
                    { label: bn ? "মোট প্লেট" : "Plates", value: bn ? `${effPlateCount}টা ${machine?.name ?? ""} প্লেট` : `${effPlateCount} ${machine?.name ?? ""} plates`, sub: `${effBlocks} ${bn ? "হাজার ছাপা প্রতি প্লেট" : "k per plate"}` },
                  ]}
                  prices={layers.length ? [] : priceList}
                  total={layers.length ? undefined : cost.grandTotal}
                />
                {layers.map((x) => (
                  <ProductionSummary key={x.name} className="mt-4" title={x.name + (bn ? " — শিট, কাটিং ও ছাপার সারাংশ" : " — sheet, cutting & print summary")}
                    steps={x.steps} stats={x.stats}>
                    {x.print && <PastePrintView p={x.print} name={x.name} />}
                  </ProductionSummary>
                ))}
                {layers.length > 0 && (
                  <ProductionSummary className="mt-4" title={bn ? "মোট দামের হিসাব" : "Price summary"} stats={[]}
                    prices={priceList}
                    total={cost.grandTotal} />
                )}
              </>);
            })()}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-primary px-4 py-3 text-primary-foreground">
              <div><div className="text-xs opacity-80">{bn ? "এই অংশের মোট খরচ" : "Part cost"}</div><div className="text-3xl font-extrabold tabular-nums">{taka(cost.grandTotal)}</div></div>
            </div>
            <PriceRow label={bn ? "লাভ %" : "Profit %"} unit={bn ? "খরচের উপর" : "on cost"} value={s.profitPct ?? ""} onChange={(v) => upd({ profitPct: v })}
              total={Math.round(cost.grandTotal * num(s.profitPct ?? "")) / 100} />
            <PriceRow label={bn ? "ভ্যাট / বাড়তি %" : "VAT / extra %"} unit={bn ? "লাভের পরের দামের উপর" : "after profit"} value={s.extraPct ?? ""} onChange={(v) => upd({ extraPct: v })}
              total={Math.round(cost.grandTotal * (1 + num(s.profitPct ?? "") / 100) * num(s.extraPct ?? "")) / 100} />
            {(num(s.profitPct ?? "") > 0 || num(s.extraPct ?? "") > 0) && (() => {
              const sell = sellingPrice(cost.grandTotal, s.profitPct, s.extraPct);
              return (
                <div className="grid grid-cols-1 gap-2">
                  <div className="rounded-lg border-2 border-accent p-3"><div className="text-xs text-muted-foreground">{bn ? "বিক্রি দাম" : "Selling price"}</div><div className="text-2xl font-bold tabular-nums">{taka(sell)}</div></div>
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
                {cmpEntries.map(([m, x]) => (
                  <div key={m} className={`grid grid-cols-5 px-2 py-1 ${mode === m ? "font-bold text-primary" : ""}`}>
                    <span>{modeShort(m, bn)}{!x.possible && <span className="block text-destructive">{bn ? "হয় না" : "N/A"}</span>}</span>
                    <span className="text-right">{x.possible ? x.totalSheets : "—"}</span><span className="text-right">{x.possible ? x.plates : "—"}</span><span className="text-right">{x.possible ? x.passes : "—"}</span><span className="text-right">{x.possible ? taka(cmpTotal(x)) : "—"}</span>
                  </div>
                ))}
              </div>
            )}
          </details>
        </StepBox>
        </>
      )}
    </div>
  );
}

/** One summary box per pasted layer (presentation only; numbers come from pasteRows). */
function pasteLayerSummaries(rows: ReturnType<typeof pasteRows>, bn: boolean) {
  const groups = new Map<string, ReturnType<typeof pasteRows>>();
  for (const r of rows) { if (!r.name) continue; groups.set(r.name, [...(groups.get(r.name) ?? []), r]); }
  return [...groups.entries()].map(([name, rs]) => {
    const paper = rs.find((r) => r.id.startsWith("pl-"));
    const print = rs.find((r) => r.print)?.print;
    const steps: string[] = [];
    const stats: { label: string; value: string | number; sub?: string }[] = [];
    if (paper) {
      steps.push(bn ? `কাগজ আনা: মোট ${paper.sheets.toLocaleString("en-US")}টা বড় শিট` : `Paper: ${paper.sheets.toLocaleString("en-US")} big sheets`);
      stats.push({ label: bn ? "মোট বড় শিট কিনতে হবে" : "Big sheets to buy", value: paper.sheets.toLocaleString("en-US"), sub: `${(paper.sheets / 500).toFixed(2)} ${bn ? "রিম" : "ream"}` });
    }
    if (print) {
      const parts = print.cutsX * print.cutsY;
      steps.push(bn ? `কাটিং: ${print.cutsX}×${print.cutsY} = ${parts} ভাগ — প্রতিটা কাটা কাগজ ${print.pieceW}×${print.pieceH}"` : `Cutting: ${print.cutsX}×${print.cutsY} = ${parts} parts — each ${print.pieceW}×${print.pieceH}"`);
      steps.push(bn ? `ছাপা: ${print.pressSheets} শিট — ${print.reused ? "উপরের প্লেটেই" : `প্লেট ${print.plates}টা`}` : `Printing: ${print.pressSheets} sheets — ${print.reused ? "same plates" : `${print.plates} plates`}`);
      stats.push({ label: bn ? "প্রতিটা বড় শিট থেকে কয়টা কাগজ কাটা যায়" : "Cut sheets per big sheet", value: parts });
      stats.push({ label: bn ? "কাটিং করা কাগজে কয়টা প্রোডাক্ট বসবে" : "Products per cut sheet", value: print.ups });
      stats.push({ label: bn ? "মেশিনে ছাপার কাগজ" : "Sheets on machine", value: print.pressSheets.toLocaleString("en-US") });
      stats.push({ label: bn ? "মোট প্লেট" : "Plates", value: print.reused ? (bn ? "উপরের প্লেটেই" : "Same plates") : print.plates });
    }
    const prices = rs.map((r) => ({ label: r.label.split(" — ").slice(1).join(" — ") || r.label, amount: r.amount }));
    return { name, steps, stats, prices, print };
  }).filter((x) => x.stats.length > 0);
}

/** Summary lines for pasted layers (presentation only; amounts come from pasteRows). */
function pasteSummary(rows: ReturnType<typeof pasteRows>, machineName?: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const r of rows) {
    if (r.id.startsWith("pl-")) out.push(`${r.name ?? r.label.split(" — ")[0]}: ${r.sheets} শিট কাগজ`);
    if (r.print && !seen.has(r.id.slice(3))) {
      seen.add(r.id.slice(3));
      const p = r.print;
      out.push(`${r.name}: ছাপা ${p.pressSheets} শিট, মেশিন ${machineName ?? `${p.machineW}×${p.machineH}`} — ${p.reused ? "উপরের প্লেটেই" : `প্লেট ${p.plates}টা`}`);
    }
    if (r.id === "paste") out.push(r.label);
  }
  return out;
}
