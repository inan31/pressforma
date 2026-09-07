// Job — simple press calculator.
// Sheet size + sheet price + print area + product size → cut plan,
// pieces per sheet, sheets needed and a step-by-step cost sheet.

import { useMemo, useState } from "react";
import { Calculator, Download, RotateCcw, Plus, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { toast } from "sonner";
import { splitOptions, calcCost, chargeAmount, taka, cutPlanSentence, type SplitOption, type ChargeLine } from "@/lib/press/engine";
import SheetPlan from "@/components/press/SheetPlan";


/** Number field state kept as text so the box can be emptied / "0" replaced freely. */
const num = (s: string) => {
  const v = parseFloat(s);
  return Number.isFinite(v) ? v : 0;
};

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

function NumInput({ value, onChange, className }: { value: string; onChange: (v: string) => void; className?: string }) {
  return (
    <input
      type="text"
      inputMode="decimal"
      className={className ?? inputCls}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ""))}
      onFocus={(e) => e.currentTarget.select()}
    />
  );
}

type ChargeRow = { id: string; label: string; w: string; h: string; qty: string; rate: string };
type ExtraRow = { id: string; label: string; amount: string };

const newId = () => Math.random().toString(36).slice(2, 9);

export default function Job() {
  const { lang } = useI18n();
  const bn = lang !== "en";

  const [jobName, setJobName] = useState("");
  const [qty, setQty] = useState("20000");
  const [prodW, setProdW] = useState("1");
  const [prodH, setProdH] = useState("1");

  const [sheetW, setSheetW] = useState("20");
  const [sheetH, setSheetH] = useState("30");
  const [sheetPrice, setSheetPrice] = useState("16");

  const [machineW, setMachineW] = useState("13");
  const [machineH, setMachineH] = useState("19");

  const [gripper, setGripper] = useState("0.5");
  const [margin, setMargin] = useState("0");
  const [gap, setGap] = useState("0");

  const [plateRate, setPlateRate] = useState("120");
  const [plateCount, setPlateCount] = useState("4");
  const [printRate, setPrintRate] = useState("250");
  const [impressions, setImpressions] = useState("4");

  const [charges, setCharges] = useState<ChargeRow[]>([
    { id: newId(), label: "লেমিনেশন", w: "", h: "", qty: "", rate: "2" },
  ]);

  const [cutting, setCutting] = useState("0");
  const [extras, setExtras] = useState<ExtraRow[]>([]);

  const [pickedKey, setPickedKey] = useState<string | null>(null);

  const w = num(prodW);
  const h = num(prodH);

  const options = useMemo(
    () =>
      splitOptions({
        sheetW: num(sheetW), sheetH: num(sheetH),
        machineW: num(machineW), machineH: num(machineH),
        prodW: w, prodH: h,
        gripper: num(gripper), margin: num(margin), gap: num(gap),
      }).slice(0, 6),
    [sheetW, sheetH, machineW, machineH, w, h, gripper, margin, gap]
  );

  /** Same formula as the costing engine, applied to every cut plan so they can be compared. */
  const ranked = useMemo(() => {
    const q = num(qty);
    const sp = num(sheetPrice);
    const rows = options.map((o) => {
      const press = o.upsPerPiece > 0 ? Math.ceil(q / o.upsPerPiece) : 0;
      const full = o.parts > 0 ? Math.ceil(press / o.parts) : 0;
      return { o, press, full, paper: full * sp };
    });
    return rows.sort((a, b) => a.full - b.full || a.press - b.press);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options, qty, sheetPrice]);

  const bestFull = ranked.length ? ranked[0].full : 0;
  const bestPaper = ranked.length ? ranked[0].paper : 0;

  const picked: SplitOption | null =
    options.find((o) => o.id === pickedKey) ?? ranked[0]?.o ?? options[0] ?? null;

  const cutPieces = picked && picked.upsPerPiece > 0 ? Math.ceil(num(qty) / picked.upsPerPiece) : 0;
  const totalSheets = picked && picked.parts > 0 ? Math.ceil(cutPieces / picked.parts) : 0;


  /** Blank finishing fields fall back to the cut-piece size / count. */
  const resolved: ChargeLine[] = charges.map((c) => ({
    id: c.id,
    label: c.label,
    w: c.w.trim() === "" ? (picked?.pieceW ?? 0) : num(c.w),
    h: c.h.trim() === "" ? (picked?.pieceH ?? 0) : num(c.h),
    qty: c.qty.trim() === "" ? cutPieces : num(c.qty),
    rate: num(c.rate),
  }));

  const cost = useMemo(() => {
    if (!picked) return null;
    return calcCost({
      qty: num(qty), upsPerSheet: picked.upsPerSheet, upsPerPiece: picked.upsPerPiece, parts: picked.parts,
      sheetPrice: num(sheetPrice),
      plateRate: num(plateRate), plateCount: num(plateCount),
      printRate: num(printRate), impressions: num(impressions),
      charges: resolved,
      cutting: num(cutting),
      extras: extras.map((e) => ({ id: e.id, label: e.label, amount: num(e.amount) })),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked, qty, sheetPrice, plateRate, plateCount, printRate, impressions, JSON.stringify(resolved), cutting, JSON.stringify(extras)]);

  function updCharge(id: string, patch: Partial<ChargeRow>) {
    setCharges((cs) => cs.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }

  async function downloadPdf() {
    if (!cost || !picked) return;
    try {
      const { buildJobPDF } = await import("@/lib/press/jobPdf");
      const name = jobName.trim() || (bn ? "প্রিন্টিং জব" : "Printing job");
      const doc = await buildJobPDF({
        bn,
        jobName: name,
        qty: num(qty),
        prodW: w, prodH: h,
        sheetW: num(sheetW), sheetH: num(sheetH), sheetPrice: num(sheetPrice),
        machineW: num(machineW), machineH: num(machineH),
        pieceW: picked.pieceW, pieceH: picked.pieceH, parts: picked.parts,
        cutsX: picked.cutsX, cutsY: picked.cutsY,
        upsPerPiece: picked.upsPerPiece, upsPerSheet: picked.upsPerSheet,
        cost,
      });
      const safe = name.replace(/[^\p{L}\p{N}_-]+/gu, "-").slice(0, 40) || "job";
      doc.save(`${safe}-cost-sheet.pdf`);
      toast.success(bn ? "PDF ডাউনলোড হয়েছে" : "PDF downloaded");
    } catch {
      toast.error(bn ? "PDF তৈরি করা গেল না" : "Could not build the PDF");
    }
  }

  function reset() {
    setPickedKey(null);
    toast.info(bn ? "সেরা কাটিং প্ল্যান আবার বাছা হলো" : "Best cut plan reselected");
  }

  return (
    <div className={`container py-6 ${bn ? "font-bn" : ""}`}>
      <div className="flex items-center gap-2 mb-5">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-primary">
          <Calculator className="h-4.5 w-4.5" />
        </span>
        <div>
          <h1 className="font-display text-xl font-bold leading-tight">
            {bn ? "জব ক্যালকুলেটর" : "Job Calculator"}
          </h1>
          <p className="text-xs text-muted-foreground">
            {bn ? "শিটের সাইজ ও দাম, প্রিন্ট এরিয়া, প্রোডাক্টের সাইজ দিলেই পুরো হিসাব" : "Sheet, print area and product size → full costing"}
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-[380px,1fr] gap-5 items-start">
        {/* ── Inputs */}
        <div className="space-y-4">
          <section className="rounded-xl border border-border bg-surface/60 p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              {bn ? "১. কাজ" : "1. Job"}
            </h2>
            <Field label={bn ? "কাজের নাম" : "Job name"}>
              <input className={inputCls} value={jobName} onChange={(e) => setJobName(e.target.value)}
                placeholder={bn ? "যেমন: ১ ইঞ্চি রাউন্ড স্টিকার" : "e.g. 1 inch round sticker"} />
            </Field>
            <div className="grid grid-cols-3 gap-2">
              <Field label={bn ? "কোয়ান্টিটি" : "Quantity"}>
                <NumInput value={qty} onChange={setQty} />
              </Field>
              <Field label={bn ? "দৈর্ঘ্য (ইঞ্চি)" : "Length (in)"}>
                <NumInput value={prodW} onChange={setProdW} />
              </Field>
              <Field label={bn ? "প্রস্থ (ইঞ্চি)" : "Width (in)"}>
                <NumInput value={prodH} onChange={setProdH} />
              </Field>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-surface/60 p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              {bn ? "২. কাগজ" : "2. Paper"}
            </h2>
            <Field label={bn ? "শিট সাইজ (দৈর্ঘ্য × প্রস্থ, ইঞ্চি)" : "Sheet size (L × W, in)"}>
              <div className="grid grid-cols-2 gap-2">
                <NumInput value={sheetW} onChange={(v) => { setSheetW(v); setPickedKey(null); }} />
                <NumInput value={sheetH} onChange={(v) => { setSheetH(v); setPickedKey(null); }} />
              </div>
            </Field>
            <Field label={bn ? "এক শিটের দাম (৳)" : "Price per sheet (৳)"}>
              <NumInput value={sheetPrice} onChange={setSheetPrice} />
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
                    <span className="font-bold tabular-nums">{taka(totalSheets * num(sheetPrice))}</span>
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
                <NumInput value={machineW} onChange={(v) => { setMachineW(v); setPickedKey(null); }} />
              </Field>
              <Field label={bn ? "প্রস্থ (ইঞ্চি)" : "Width (in)"}>
                <NumInput value={machineH} onChange={(v) => { setMachineH(v); setPickedKey(null); }} />
              </Field>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Field label={bn ? "গ্রিপার" : "Gripper"}>
                <NumInput value={gripper} onChange={setGripper} />
              </Field>
              <Field label={bn ? "মার্জিন" : "Margin"}>
                <NumInput value={margin} onChange={setMargin} />
              </Field>
              <Field label={bn ? "গ্যাপ" : "Gap"}>
                <NumInput value={gap} onChange={setGap} />
              </Field>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-surface/60 p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              {bn ? "৪. প্লেট ও ছাপা" : "4. Plate & printing"}
            </h2>

            <div>
              <span className="block text-[11px] font-medium text-muted-foreground mb-1">
                {bn ? "প্লেট রেট × সংখ্যা" : "Plate rate × count"}
              </span>
              <div className="flex items-center gap-1.5">
                <NumInput value={plateRate} onChange={setPlateRate} />
                <span className="text-muted-foreground">×</span>
                <NumInput value={plateCount} onChange={setPlateCount} />
                <span className="text-muted-foreground">=</span>
                <span className="min-w-[74px] text-right text-sm font-bold tabular-nums">
                  {taka(num(plateRate) * num(plateCount))}
                </span>
              </div>
            </div>

            <div>
              <span className="block text-[11px] font-medium text-muted-foreground mb-1">
                {bn ? "ছাপার রেট × ইম্প্রেশন" : "Print rate × impressions"}
              </span>
              <div className="flex items-center gap-1.5">
                <NumInput value={printRate} onChange={setPrintRate} />
                <span className="text-muted-foreground">×</span>
                <NumInput value={impressions} onChange={setImpressions} />
                <span className="text-muted-foreground">=</span>
                <span className="min-w-[74px] text-right text-sm font-bold tabular-nums">
                  {taka(num(printRate) * num(impressions))}
                </span>
              </div>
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

            {charges.length === 0 && (
              <p className="text-[11px] text-muted-foreground">{bn ? "কোনো লাইন নেই।" : "No lines."}</p>
            )}

            {charges.map((c, idx) => {
              const r = resolved[idx];
              return (
                <div key={c.id} className="rounded-lg border border-border/70 bg-background p-2.5 space-y-2">
                  <div className="flex items-center gap-1.5">
                    <input
                      className="flex-1 rounded-md border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-primary"
                      value={c.label}
                      onChange={(e) => updCharge(c.id, { label: e.target.value })}
                      placeholder={bn ? "নাম (লেমিনেশন / ফয়েল ১ / স্পট)" : "Name (lamination / foil 1 / spot)"}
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
                      {r.w} × {r.h} × {r.qty} × ৳{r.rate}
                    </span>
                    <span className="text-sm font-bold tabular-nums">{taka(chargeAmount(r))}</span>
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
              <NumInput value={cutting} onChange={setCutting} />
            </Field>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] font-medium text-muted-foreground">
                {bn ? "অন্যান্য চার্জ" : "Other charges"}
              </span>
              <button
                onClick={() => setExtras((xs) => [...xs, { id: newId(), label: "", amount: "" }])}
                className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] hover:bg-muted">
                <Plus className="h-3 w-3" /> {bn ? "নতুন লাইন" : "Add line"}
              </button>
            </div>

            {extras.length === 0 && (
              <p className="text-[11px] text-muted-foreground">
                {bn ? "কোনো লাইন নেই। ইচ্ছেমতো নাম দিয়ে যোগ করুন (ডেলিভারি, ডাই, প্যাকিং…)।" : "No lines. Add your own (delivery, die, packing…)."}
              </p>
            )}

            {extras.map((x) => (
              <div key={x.id} className="flex items-center gap-1.5">
                <input
                  className="flex-1 rounded-md border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-primary"
                  value={x.label}
                  onChange={(e) => setExtras((xs) => xs.map((r) => (r.id === x.id ? { ...r, label: e.target.value } : r)))}
                  placeholder={bn ? "নাম (ডেলিভারি / ডাই)" : "Name (delivery / die)"}
                />
                <NumInput
                  value={x.amount}
                  onChange={(v) => setExtras((xs) => xs.map((r) => (r.id === x.id ? { ...r, amount: v } : r)))}
                  className="w-24 rounded-md border border-border bg-background px-2 py-1.5 text-xs text-right outline-none focus:border-primary"
                />
                <button onClick={() => setExtras((xs) => xs.filter((r) => r.id !== x.id))}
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
              {bn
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
                  <button onClick={reset} className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground">
                    <RotateCcw className="h-3 w-3" /> {bn ? "সেরাটা" : "Best"}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {ranked.map(({ o, press, full, paper }, idx) => {
                    const active = picked.id === o.id;
                    return (
                      <button key={o.id} onClick={() => setPickedKey(o.id)}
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
                        ? `সেরা প্ল্যানের চেয়ে ${totalSheets - bestFull} ফুল শিট বেশি (≈ ${taka(totalSheets * num(sheetPrice) - bestPaper)} বেশি কাগজ খরচ)`
                        : `${totalSheets - bestFull} more full sheets than the best plan (≈ ${taka(totalSheets * num(sheetPrice) - bestPaper)} extra paper)`)
                    : (bn ? "এই প্ল্যানে কাগজ সবচেয়ে কম লাগবে।" : "This plan uses the least paper.")}
                </p>

                <div className="mb-3 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-primary mb-0.5">
                    {bn ? "কাটার নির্দেশ" : "Cutting instruction"}
                  </div>
                  <p className="text-xs font-semibold leading-relaxed break-words">
                    {cutPlanSentence(num(sheetW), num(sheetH), picked, bn)}
                  </p>
                </div>
                <SheetPlan
                  sheetW={num(sheetW)} sheetH={num(sheetH)}
                  cutsX={picked.cutsX} cutsY={picked.cutsY}

                  pieceW={picked.pieceW} pieceH={picked.pieceH}
                  cols={picked.cols} rows={picked.rows}
                  prodW={w} prodH={h} rotated={picked.rotated}
                  gripper={num(gripper)} margin={num(margin)} gap={num(gap)}
                  machineW={num(machineW)} machineH={num(machineH)}
                  upsPerPiece={picked.upsPerPiece} wastePct={picked.wastePct}
                  bn={bn}
                />
                <div className="grid grid-cols-1 gap-2 mt-3 sm:grid-cols-3">
                  {[
                    { l: bn ? "প্রতি কাটা শিটে প্রোডাক্ট" : "Products per cut sheet", v: `${picked.upsPerPiece}` },
                    { l: bn ? "বাজারের ফুল শিট লাগবে" : "Full sheets needed", v: `${cost.totalSheets}` },
                    { l: bn ? "মেশিনে মোট ছাপবে" : "Total press sheets", v: `${cost.cutPieces}` },
                  ].map((s) => (
                    <div key={s.l} className="rounded-lg bg-muted/50 px-3 py-2">
                      <div className="text-[10px] text-muted-foreground">{s.l}</div>
                      <div className="text-base font-bold tabular-nums">{s.v}</div>
                    </div>
                  ))}
                </div>
                <p className="mt-2 rounded-lg border border-border bg-muted/30 px-3 py-2 text-center text-[11px] font-semibold text-foreground">
                  {bn
                    ? `${num(qty)} ÷ ${picked.upsPerPiece} = ${cost.cutPieces} কাটা শিট → ${cost.cutPieces} ÷ ${picked.parts} = ${cost.totalSheets} ফুল শিট`
                    : `${num(qty)} ÷ ${picked.upsPerPiece} = ${cost.cutPieces} press sheets → ${cost.cutPieces} ÷ ${picked.parts} = ${cost.totalSheets} full sheets`}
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
                  {cost.steps.map((s, i) => (
                    <div key={s.key} className="flex items-start justify-between gap-3 py-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold">
                          {bn ? `ধাপ ${i + 1} — ${s.labelBn}` : `Step ${i + 1} — ${s.labelEn}`}
                        </div>
                        <div className="text-[11px] text-muted-foreground break-words">{s.formula}</div>
                      </div>
                      <div className="text-sm font-bold tabular-nums shrink-0">
                        {s.isMoney ? taka(s.value) : s.value}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-3 rounded-lg bg-muted/50 p-3 space-y-1.5">
                  <div className="flex items-center justify-between border-t border-border pt-1.5">
                    <span className="text-sm font-bold">{bn ? "সর্বমোট" : "Grand total"}</span>
                    <span className="text-lg font-extrabold text-primary tabular-nums">{taka(cost.grandTotal)}</span>
                  </div>
                  <Row l={bn ? "প্রতি পিস" : "Per piece"} v={taka(cost.perPiece)} />
                </div>

                <button onClick={downloadPdf}
                  className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">
                  <Download className="h-4 w-4" />
                  {bn ? "PDF ডাউনলোড" : "Download PDF"}
                </button>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ l, v }: { l: string; v: string }) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-muted-foreground">{l}</span>
      <span className="font-semibold tabular-nums">{v}</span>
    </div>
  );
}
