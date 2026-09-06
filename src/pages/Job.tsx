// Job — simple press calculator.
// Sheet size + sheet price + machine print size + product size → cut plan,
// pieces per sheet, sheets needed and a step-by-step cost sheet.

import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Calculator, FileText, RotateCcw } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { toast } from "sonner";
import { splitOptions, calcCost, taka, type SplitOption } from "@/lib/press/engine";
import SheetPlan from "@/components/press/SheetPlan";
import { stashJobBridge } from "@/lib/quotation/fromJob";

const SHEETS = [
  { id: "20x30", w: 20, h: 30 },
  { id: "22x28", w: 22, h: 28 },
  { id: "23x36", w: 23, h: 36 },
  { id: "18x23", w: 18, h: 23 },
  { id: "25x36", w: 25, h: 36 },
];

const MACHINES = [
  { id: "gto", nameBn: "জিটিও (GTO)", w: 13, h: 19 },
  { id: "demai", nameBn: "ডিমাই (Demy)", w: 17, h: 22 },
  { id: "double-demai", nameBn: "ডাবল ডিমাই", w: 22, h: 35 },
];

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

export default function Job() {
  const { lang } = useI18n();
  const bn = lang !== "en";
  const nav = useNavigate();

  const [jobName, setJobName] = useState("");
  const [qty, setQty] = useState(20000);
  const [isRound, setIsRound] = useState(true);
  const [prodW, setProdW] = useState(1);
  const [prodH, setProdH] = useState(1);

  const [sheetW, setSheetW] = useState(20);
  const [sheetH, setSheetH] = useState(30);
  const [sheetPrice, setSheetPrice] = useState(16);

  const [machineId, setMachineId] = useState("gto");
  const [machineW, setMachineW] = useState(13);
  const [machineH, setMachineH] = useState(19);

  const [gripper, setGripper] = useState(0.5);
  const [margin, setMargin] = useState(0);
  const [gap, setGap] = useState(0);

  const [colors, setColors] = useState(4);
  const [sides, setSides] = useState<1 | 2>(1);
  const [platePrice, setPlatePrice] = useState(120);
  const [printPer1000, setPrintPer1000] = useState(250);

  const [lamOn, setLamOn] = useState(true);
  const [lamSides, setLamSides] = useState<1 | 2>(1);
  const [lamRate, setLamRate] = useState(2);

  const [wastagePct, setWastagePct] = useState(0);
  const [cutting, setCutting] = useState(0);
  const [extra, setExtra] = useState(0);
  const [profitPct, setProfitPct] = useState(0);

  const [pickedKey, setPickedKey] = useState<string | null>(null);

  const w = isRound ? prodW : prodW;
  const h = isRound ? prodW : prodH;

  const options = useMemo(
    () =>
      splitOptions({
        sheetW, sheetH, machineW, machineH,
        prodW: w, prodH: h, gripper, margin, gap,
      }).slice(0, 6),
    [sheetW, sheetH, machineW, machineH, w, h, gripper, margin, gap]
  );

  const picked: SplitOption | null =
    options.find((o) => `${o.nx}x${o.ny}` === pickedKey) ?? options[0] ?? null;

  const cost = useMemo(() => {
    if (!picked) return null;
    return calcCost({
      qty, upsPerSheet: picked.upsPerSheet, parts: picked.parts,
      pieceW: picked.pieceW, pieceH: picked.pieceH,
      sheetPrice, wastagePct, colors, sides, platePrice, printPer1000,
      laminationOn: lamOn, laminationSides: lamSides, laminationPerSqft: lamRate,
      cutting, extra, profitPct,
    });
  }, [picked, qty, sheetPrice, wastagePct, colors, sides, platePrice, printPer1000, lamOn, lamSides, lamRate, cutting, extra, profitPct]);

  function sendToQuotation() {
    if (!cost || !picked) return;
    const name = jobName.trim() || (bn ? "প্রিন্টিং জব" : "Printing job");
    stashJobBridge({
      source: "job",
      jobName: name,
      paperLabel: `${sheetW}×${sheetH}"`,
      variantLabel: `${picked.nx}×${picked.ny}`,
      lines: [
        {
          id: crypto.randomUUID(),
          description: `${name} — ${isRound ? `${w}" round` : `${w}×${h}"`} — ${colors} color${sides === 2 ? " (2 side)" : ""}`,
          qty,
          unitPrice: Math.round(cost.perPiece * 100) / 100,
        },
      ],
    });
    toast.success(bn ? "কোটেশনে পাঠানো হয়েছে" : "Sent to quotation");
    nav("/quotation");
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
            {bn ? "শিটের সাইজ ও দাম, মেশিন, প্রোডাক্টের সাইজ দিলেই পুরো হিসাব" : "Sheet, machine and product size → full costing"}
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
            <div className="grid grid-cols-2 gap-2">
              <Field label={bn ? "কোয়ান্টিটি (পিস)" : "Quantity (pcs)"}>
                <input type="number" className={inputCls} value={qty} onChange={(e) => setQty(+e.target.value || 0)} />
              </Field>
              <Field label={bn ? "আকৃতি" : "Shape"}>
                <select className={inputCls} value={isRound ? "round" : "rect"} onChange={(e) => setIsRound(e.target.value === "round")}>
                  <option value="round">{bn ? "গোল" : "Round"}</option>
                  <option value="rect">{bn ? "চারকোণা" : "Rectangle"}</option>
                </select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label={bn ? (isRound ? "ব্যাস (ইঞ্চি)" : "প্রস্থ (ইঞ্চি)") : isRound ? "Diameter (in)" : "Width (in)"}>
                <input type="number" step="any" className={inputCls} value={prodW} onChange={(e) => setProdW(+e.target.value || 0)} />
              </Field>
              {!isRound && (
                <Field label={bn ? "উচ্চতা (ইঞ্চি)" : "Height (in)"}>
                  <input type="number" step="any" className={inputCls} value={prodH} onChange={(e) => setProdH(+e.target.value || 0)} />
                </Field>
              )}
            </div>
          </section>

          <section className="rounded-xl border border-border bg-surface/60 p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              {bn ? "২. কাগজ" : "2. Paper"}
            </h2>
            <Field label={bn ? "শিট সাইজ" : "Sheet size"}>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {SHEETS.map((s) => (
                  <button key={s.id} onClick={() => { setSheetW(s.w); setSheetH(s.h); setPickedKey(null); }}
                    className={`rounded-md border px-2 py-1 text-[11px] transition ${
                      sheetW === s.w && sheetH === s.h ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted"
                    }`}>
                    {s.w}×{s.h}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" step="any" className={inputCls} value={sheetW} onChange={(e) => setSheetW(+e.target.value || 0)} />
                <input type="number" step="any" className={inputCls} value={sheetH} onChange={(e) => setSheetH(+e.target.value || 0)} />
              </div>
            </Field>
            <Field label={bn ? "এক শিটের দাম (৳)" : "Price per sheet (৳)"}>
              <input type="number" step="any" className={inputCls} value={sheetPrice} onChange={(e) => setSheetPrice(+e.target.value || 0)} />
            </Field>
          </section>

          <section className="rounded-xl border border-border bg-surface/60 p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              {bn ? "৩. মেশিন" : "3. Machine"}
            </h2>
            <Field label={bn ? "মেশিন" : "Machine"}>
              <select className={inputCls} value={machineId}
                onChange={(e) => {
                  const m = MACHINES.find((x) => x.id === e.target.value)!;
                  setMachineId(m.id); setMachineW(m.w); setMachineH(m.h); setPickedKey(null);
                }}>
                {MACHINES.map((m) => <option key={m.id} value={m.id}>{m.nameBn} — {m.w}×{m.h}"</option>)}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label={bn ? "প্রিন্ট প্রস্থ" : "Print width"}>
                <input type="number" step="any" className={inputCls} value={machineW} onChange={(e) => setMachineW(+e.target.value || 0)} />
              </Field>
              <Field label={bn ? "প্রিন্ট উচ্চতা" : "Print height"}>
                <input type="number" step="any" className={inputCls} value={machineH} onChange={(e) => setMachineH(+e.target.value || 0)} />
              </Field>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Field label={bn ? "গ্রিপার" : "Gripper"}>
                <input type="number" step="any" className={inputCls} value={gripper} onChange={(e) => setGripper(+e.target.value || 0)} />
              </Field>
              <Field label={bn ? "মার্জিন" : "Margin"}>
                <input type="number" step="any" className={inputCls} value={margin} onChange={(e) => setMargin(+e.target.value || 0)} />
              </Field>
              <Field label={bn ? "গ্যাপ" : "Gap"}>
                <input type="number" step="any" className={inputCls} value={gap} onChange={(e) => setGap(+e.target.value || 0)} />
              </Field>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-surface/60 p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              {bn ? "৪. রেট" : "4. Rates"}
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <Field label={bn ? "রং (প্রতি পাশে)" : "Colors per side"}>
                <input type="number" className={inputCls} value={colors} onChange={(e) => setColors(+e.target.value || 0)} />
              </Field>
              <Field label={bn ? "পাশ" : "Sides"}>
                <select className={inputCls} value={sides} onChange={(e) => setSides(+e.target.value === 2 ? 2 : 1)}>
                  <option value={1}>{bn ? "এক পাশ" : "One side"}</option>
                  <option value={2}>{bn ? "দুই পাশ" : "Two sides"}</option>
                </select>
              </Field>
              <Field label={bn ? "প্লেট প্রতি টি (৳)" : "Per plate (৳)"}>
                <input type="number" step="any" className={inputCls} value={platePrice} onChange={(e) => setPlatePrice(+e.target.value || 0)} />
              </Field>
              <Field label={bn ? "ছাপা / ১০০০ (৳)" : "Print / 1000 (৳)"}>
                <input type="number" step="any" className={inputCls} value={printPer1000} onChange={(e) => setPrintPer1000(+e.target.value || 0)} />
              </Field>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <input id="lam" type="checkbox" checked={lamOn} onChange={(e) => setLamOn(e.target.checked)} className="h-4 w-4 accent-[hsl(var(--primary))]" />
              <label htmlFor="lam" className="text-xs font-medium">{bn ? "লেমিনেশন" : "Lamination"}</label>
            </div>
            {lamOn && (
              <div className="grid grid-cols-2 gap-2">
                <Field label={bn ? "পাশ" : "Sides"}>
                  <select className={inputCls} value={lamSides} onChange={(e) => setLamSides(+e.target.value === 2 ? 2 : 1)}>
                    <option value={1}>{bn ? "এক পাশ" : "One"}</option>
                    <option value={2}>{bn ? "দুই পাশ" : "Two"}</option>
                  </select>
                </Field>
                <Field label={bn ? "রেট / বর্গফুট (৳)" : "Rate / sqft (৳)"}>
                  <input type="number" step="any" className={inputCls} value={lamRate} onChange={(e) => setLamRate(+e.target.value || 0)} />
                </Field>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <Field label={bn ? "কাটিং চার্জ (৳)" : "Cutting (৳)"}>
                <input type="number" step="any" className={inputCls} value={cutting} onChange={(e) => setCutting(+e.target.value || 0)} />
              </Field>
              <Field label={bn ? "অন্যান্য (৳)" : "Other (৳)"}>
                <input type="number" step="any" className={inputCls} value={extra} onChange={(e) => setExtra(+e.target.value || 0)} />
              </Field>
              <Field label={bn ? "নষ্ট (%)" : "Wastage (%)"}>
                <input type="number" step="any" className={inputCls} value={wastagePct} onChange={(e) => setWastagePct(+e.target.value || 0)} />
              </Field>
              <Field label={bn ? "লাভ (%)" : "Profit (%)"}>
                <input type="number" step="any" className={inputCls} value={profitPct} onChange={(e) => setProfitPct(+e.target.value || 0)} />
              </Field>
            </div>
          </section>
        </div>

        {/* ── Output */}
        <div className="space-y-4">
          {!picked || !cost ? (
            <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
              {bn
                ? "এই মেশিনে এই সাইজ বসছে না — সাইজ বা মেশিন বদলে দেখুন।"
                : "This size does not fit the machine — change the size or machine."}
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
                  {options.map((o) => {
                    const key = `${o.nx}x${o.ny}`;
                    const active = picked.nx === o.nx && picked.ny === o.ny;
                    return (
                      <button key={key} onClick={() => setPickedKey(key)}
                        className={`rounded-md border px-2.5 py-1.5 text-[11px] transition ${
                          active ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted"
                        }`}>
                        {o.parts} {bn ? "টুকরা" : "parts"} · {o.pieceW}×{o.pieceH}" · {o.upsPerSheet}/{bn ? "শিট" : "sheet"}
                      </button>
                    );
                  })}
                </div>
                <SheetPlan
                  sheetW={sheetW} sheetH={sheetH}
                  nx={picked.nx} ny={picked.ny}
                  pieceW={picked.pieceW} pieceH={picked.pieceH}
                  cols={picked.cols} rows={picked.rows}
                  prodW={w} prodH={h} rotated={picked.rotated}
                  gripper={gripper} margin={margin} round={isRound} bn={bn}
                />
                <div className="grid grid-cols-3 gap-2 mt-3">
                  {[
                    { l: bn ? "প্রতি টুকরায়" : "Per part", v: `${picked.upsPerPiece}` },
                    { l: bn ? "প্রতি ফুল শিটে" : "Per full sheet", v: `${picked.upsPerSheet}` },
                    { l: bn ? "শিট লাগবে" : "Sheets", v: `${cost.totalSheets}` },
                  ].map((s) => (
                    <div key={s.l} className="rounded-lg bg-muted/50 px-3 py-2">
                      <div className="text-[10px] text-muted-foreground">{s.l}</div>
                      <div className="text-base font-bold tabular-nums">{s.v}</div>
                    </div>
                  ))}
                </div>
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
                  <Row l={bn ? "সাবটোটাল" : "Subtotal"} v={taka(cost.subtotal)} />
                  {profitPct > 0 && <Row l={`${bn ? "লাভ" : "Profit"} ${profitPct}%`} v={taka(cost.profit)} />}
                  <div className="flex items-center justify-between border-t border-border pt-1.5">
                    <span className="text-sm font-bold">{bn ? "সর্বমোট" : "Grand total"}</span>
                    <span className="text-lg font-extrabold text-primary tabular-nums">{taka(cost.grandTotal)}</span>
                  </div>
                  <Row l={bn ? "প্রতি পিস" : "Per piece"} v={taka(cost.perPiece)} />
                </div>

                <button onClick={sendToQuotation}
                  className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">
                  <FileText className="h-4 w-4" />
                  {bn ? "কোটেশনে পাঠাও" : "Send to quotation"}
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
