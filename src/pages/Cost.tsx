import { useEffect, useMemo, useState } from "react";
import { Wallet, RefreshCw, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useI18n } from "@/lib/i18n";
import { useUnit } from "@/lib/useUnit";
import { UNIT_LABEL_SHORT } from "@/lib/units";
import { cn } from "@/lib/utils";
import UnitToggle from "@/components/UnitToggle";
import MmInput from "@/components/MmInput";
import {
  calcCost,
  formatBDT,
  FINISHING_DEFAULTS,
  type CostInput,
  type FinishingItem,
  type FinishingKind,
} from "@/lib/cost";

const inputCls = "w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition";

const Field = ({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) => (
  <label className="block">
    <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
    <div className="mt-1">{children}</div>
    {hint && <span className="block mt-0.5 text-[10px] text-muted-foreground/70">{hint}</span>}
  </label>
);

const DEFAULT_FINISHING: FinishingItem[] = (Object.keys(FINISHING_DEFAULTS) as FinishingKind[]).map((k) => ({
  kind: k,
  enabled: false,
  rate: FINISHING_DEFAULTS[k].rate,
  setup: FINISHING_DEFAULTS[k].setup,
  unit: FINISHING_DEFAULTS[k].unit,
}));

const DEFAULT: CostInput = {
  quantity: 1000,
  upsPerSheet: 24,
  wastagePct: 5,
  paper: { mode: "ream", reamPrice: 4500, kgPrice: 110, sheetW: 584.2, sheetH: 914.4, gsm: 300 },
  colorsFront: 4,
  colorsBack: 0,
  platePrice: 350,
  impressionRatePer1000: 250,
  finishing: DEFAULT_FINISHING,
  marginPct: 25,
  vatPct: 7.5,
};

export default function Cost() {
  const { lang } = useI18n();
  const { unit } = useUnit();
  const uShort = UNIT_LABEL_SHORT[unit];
  const bn = lang === "bn";
  const [input, setInput] = useState<CostInput>(DEFAULT);
  const result = useMemo(() => calcCost(input), [input]);

  useEffect(() => {
    try {
      localStorage.setItem(
        "pf.cost.last",
        JSON.stringify({ input, result, ts: Date.now() })
      );
    } catch { /* ignore */ }
  }, [input, result]);

  const update = <K extends keyof CostInput>(k: K, v: CostInput[K]) =>
    setInput((p) => ({ ...p, [k]: v }));
  const updatePaper = <K extends keyof CostInput["paper"]>(k: K, v: CostInput["paper"][K]) =>
    setInput((p) => ({ ...p, paper: { ...p.paper, [k]: v } }));
  const toggleFinishing = (kind: FinishingKind, patch: Partial<FinishingItem>) =>
    setInput((p) => ({
      ...p,
      finishing: p.finishing.map((f) => (f.kind === kind ? { ...f, ...patch } : f)),
    }));

  return (
    <div className={cn("container py-8 md:py-12", bn && "font-bn")}>
      <div className="flex items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
              {bn ? "কস্ট ক্যালকুলেটর" : "Cost Calculator"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {bn ? "কাগজ, প্লেট, ইম্প্রেশন, ফিনিশিং — সব মিলিয়ে actual job cost।" : "Paper + plate + impression + finishing — full job cost in BDT."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <UnitToggle />
          <button
            onClick={() => setInput(DEFAULT)}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition"
          >
            <RefreshCw className="h-3.5 w-3.5" /> {bn ? "রিসেট" : "Reset"}
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_400px] gap-6">
        {/* Inputs */}
        <div className="space-y-4">
          <Section title={bn ? "জব" : "Job"}>
            <div className="grid grid-cols-3 gap-2">
              <Field label={bn ? "পরিমাণ" : "Quantity"}>
                <input type="number" className={inputCls} value={input.quantity} onChange={(e) => update("quantity", +e.target.value)} />
              </Field>
              <Field label={bn ? "ইউপস/শিট" : "Ups/sheet"}>
                <input type="number" className={inputCls} value={input.upsPerSheet} onChange={(e) => update("upsPerSheet", +e.target.value)} />
              </Field>
              <Field label={bn ? "ওয়েস্টেজ" : "Wastage"} hint="%">
                <input type="number" className={inputCls} value={input.wastagePct} onChange={(e) => update("wastagePct", +e.target.value)} />
              </Field>
            </div>
          </Section>

          <Section title={bn ? "কাগজ" : "Paper"}>
            <div className="flex items-center gap-2 mb-3">
              <button
                onClick={() => updatePaper("mode", "ream")}
                className={cn("rounded-md px-3 py-1.5 text-xs font-medium transition", input.paper.mode === "ream" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}
              >
                {bn ? "প্রতি রিম" : "Per ream"}
              </button>
              <button
                onClick={() => updatePaper("mode", "kg")}
                className={cn("rounded-md px-3 py-1.5 text-xs font-medium transition", input.paper.mode === "kg" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}
              >
                {bn ? "প্রতি কেজি" : "Per kg"}
              </button>
            </div>
            {input.paper.mode === "ream" ? (
              <Field label={bn ? "রিম রেট (Tk / 500 শিট)" : "Ream rate (Tk / 500 sheets)"}>
                <input type="number" className={inputCls} value={input.paper.reamPrice} onChange={(e) => updatePaper("reamPrice", +e.target.value)} />
              </Field>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Field label={bn ? "কেজি রেট" : "Kg rate"}>
                  <input type="number" className={inputCls} value={input.paper.kgPrice} onChange={(e) => updatePaper("kgPrice", +e.target.value)} />
                </Field>
                <Field label="GSM">
                  <input type="number" className={inputCls} value={input.paper.gsm} onChange={(e) => updatePaper("gsm", +e.target.value)} />
                </Field>
              </div>
            )}
            {input.paper.mode === "kg" && (
              <div className="grid grid-cols-2 gap-2 mt-2">
                <Field label={bn ? "শিট প্রস্থ" : "Sheet W"} hint={uShort}>
                  <MmInput valueMm={input.paper.sheetW} onChangeMm={(v) => updatePaper("sheetW", v)} />
                </Field>
                <Field label={bn ? "শিট উচ্চতা" : "Sheet H"} hint={uShort}>
                  <MmInput valueMm={input.paper.sheetH} onChangeMm={(v) => updatePaper("sheetH", v)} />
                </Field>
              </div>
            )}
          </Section>

          <Section title={bn ? "প্লেট ও ইম্প্রেশন" : "Plate & Impression"}>
            <div className="grid grid-cols-4 gap-2">
              <Field label={bn ? "ফ্রন্ট কালার" : "Front colors"}>
                <input type="number" min={0} max={6} className={inputCls} value={input.colorsFront} onChange={(e) => update("colorsFront", +e.target.value)} />
              </Field>
              <Field label={bn ? "ব্যাক কালার" : "Back colors"}>
                <input type="number" min={0} max={6} className={inputCls} value={input.colorsBack} onChange={(e) => update("colorsBack", +e.target.value)} />
              </Field>
              <Field label={bn ? "প্লেট রেট" : "Plate Tk"}>
                <input type="number" className={inputCls} value={input.platePrice} onChange={(e) => update("platePrice", +e.target.value)} />
              </Field>
              <Field label={bn ? "ইম্প/১০০০" : "Imp/1000"}>
                <input type="number" className={inputCls} value={input.impressionRatePer1000} onChange={(e) => update("impressionRatePer1000", +e.target.value)} />
              </Field>
            </div>
          </Section>

          <Section title={bn ? "ফিনিশিং" : "Finishing"}>
            <div className="space-y-2">
              {input.finishing.map((f) => {
                const def = FINISHING_DEFAULTS[f.kind];
                return (
                  <div key={f.kind} className={cn("rounded-lg border p-2.5 transition", f.enabled ? "border-primary/40 bg-primary/5" : "border-border bg-background/40")}>
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 text-sm cursor-pointer flex-1">
                        <input
                          type="checkbox"
                          checked={f.enabled}
                          onChange={(e) => toggleFinishing(f.kind, { enabled: e.target.checked })}
                        />
                        <span className="font-medium">{bn ? def.label_bn : def.label_en}</span>
                        <span className="text-[10px] font-mono text-muted-foreground uppercase">/ {f.unit}</span>
                      </label>
                      {f.enabled && (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            step="0.1"
                            className="w-20 rounded-md border border-border bg-surface px-2 py-1 text-xs"
                            value={f.rate}
                            placeholder="rate"
                            onChange={(e) => toggleFinishing(f.kind, { rate: +e.target.value })}
                          />
                          {f.setup !== undefined && (
                            <input
                              type="number"
                              className="w-20 rounded-md border border-border bg-surface px-2 py-1 text-xs"
                              value={f.setup}
                              placeholder="setup"
                              onChange={(e) => toggleFinishing(f.kind, { setup: +e.target.value })}
                            />
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Section>

          <Section title={bn ? "মার্জিন ও VAT" : "Margin & VAT"}>
            <div className="grid grid-cols-2 gap-3">
              <Field label={bn ? `প্রফিট মার্জিন: ${input.marginPct}%` : `Profit margin: ${input.marginPct}%`}>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={input.marginPct}
                  onChange={(e) => update("marginPct", +e.target.value)}
                  className="w-full"
                />
              </Field>
              <Field label={bn ? `VAT: ${input.vatPct}%` : `VAT: ${input.vatPct}%`}>
                <input
                  type="range"
                  min={0}
                  max={20}
                  step={0.5}
                  value={input.vatPct}
                  onChange={(e) => update("vatPct", +e.target.value)}
                  className="w-full"
                />
              </Field>
            </div>
          </Section>
        </div>

        {/* Result */}
        <div className="rounded-xl border border-border bg-surface/60 p-5 self-start lg:sticky lg:top-20">
          <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{bn ? "মোট" : "Total"}</p>
          <p className="font-display text-3xl md:text-4xl font-bold tracking-tight text-primary mt-1">
            {formatBDT(result.total)}
          </p>
          <div className="grid grid-cols-2 gap-3 mt-4 mb-5">
            <Stat label={bn ? "প্রতি পিস" : "Per piece"} value={formatBDT(result.perPiece)} />
            <Stat label={bn ? "প্রতি ১০০০" : "Per 1000"} value={formatBDT(result.perThousand)} />
          </div>

          <div className="space-y-1.5 text-sm">
            <Row label={bn ? "কাগজ" : "Paper"} sub={`${result.sheetsWithWaste} sheets`} value={formatBDT(result.paperCost)} />
            <Row label={bn ? "প্লেট" : "Plate"} sub={`${result.plateCount} plates`} value={formatBDT(result.plateCost)} />
            <Row label={bn ? "ইম্প্রেশন" : "Impression"} sub={`${result.impressions} imp`} value={formatBDT(result.impressionCost)} />
            <Row label={bn ? "ফিনিশিং" : "Finishing"} value={formatBDT(result.finishingCost)} />
            <div className="border-t border-border/60 pt-1.5 mt-1.5" />
            <Row label={bn ? "সাবটোটাল" : "Subtotal"} value={formatBDT(result.subtotal)} />
            <Row label={bn ? `মার্জিন (${input.marginPct}%)` : `Margin (${input.marginPct}%)`} value={formatBDT(result.marginAmount)} muted />
            <Row label={bn ? `VAT (${input.vatPct}%)` : `VAT (${input.vatPct}%)`} value={formatBDT(result.vatAmount)} muted />
          </div>

          <Link
            to="/quotation"
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-95 transition"
          >
            {bn ? "Quotation এ পাঠাও" : "Send to Quotation"}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-surface/60 p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">{title}</p>
      {children}
    </div>
  );
}
function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-background/40 p-3">
      <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-display text-base font-bold tracking-tight">{value}</p>
    </div>
  );
}
function Row({ label, sub, value, muted }: { label: string; sub?: string; value: string; muted?: boolean }) {
  return (
    <div className={cn("flex items-baseline justify-between gap-2", muted && "text-muted-foreground")}>
      <span>
        {label}
        {sub && <span className="ml-1.5 text-[10px] font-mono text-muted-foreground">{sub}</span>}
      </span>
      <span className="font-mono tabular-nums">{value}</span>
    </div>
  );
}
