// Stage 4 — Spine cost panel reading Settings v2.
import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Wallet, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSettingsV2 } from "@/lib/settings/v2/store";
import { calcSpineCost, type Binding } from "@/lib/spine/cost";
import NumField from "@/components/ui/NumField";

type Props = {
  pages: number;
  trimWMm: number;
  trimHMm: number;
  binding: Binding;
  bn: boolean;
};

const MM_TO_IN = 1 / 25.4;
const inputCls = "w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50";

export default function SpineCostPanel({ pages, trimWMm, trimHMm, binding, bn }: Props) {
  const settings = useSettingsV2();
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState(500);
  const [innerPaperId, setInnerPaperId] = useState(settings.papers[0]?.id ?? "");
  const [coverPaperId, setCoverPaperId] = useState(settings.papers[settings.papers.length - 1]?.id ?? "");
  const [innerColors, setInnerColors] = useState<1 | 2 | 4>(1);
  const [innerSides, setInnerSides] = useState<1 | 2>(2);
  const [coverColors, setCoverColors] = useState<1 | 2 | 4>(4);
  const [coverSides, setCoverSides] = useState<1 | 2>(1);
  const [lamination, setLamination] = useState<"none" | "matte" | "gloss">("matte");
  const [machineId, setMachineId] = useState<string>("");
  const [profitPct, setProfitPct] = useState(settings.misc.defaultProfitPct);
  const [innerSheetWIn, setInnerSheetWIn] = useState(23);
  const [innerSheetHIn, setInnerSheetHIn] = useState(36);

  const trimWIn = trimWMm * MM_TO_IN;
  const trimHIn = trimHMm * MM_TO_IN;

  const result = useMemo(() => calcSpineCost(settings, {
    pages, qty, trimWIn, trimHIn,
    innerPaperId, innerSheetWIn, innerSheetHIn,
    coverPaperId,
    innerColors, innerSides, coverColors, coverSides,
    binding, lamination,
    machineOverrideId: machineId || undefined,
    profitPct,
  }), [settings, pages, qty, trimWIn, trimHIn, innerPaperId, innerSheetWIn, innerSheetHIn, coverPaperId, innerColors, innerSides, coverColors, coverSides, binding, lamination, machineId, profitPct]);

  return (
    <div className="rounded-xl border border-border bg-surface/60 mt-4 overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-muted/40 transition"
      >
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-accent/10 text-accent">
            <Wallet className="h-4 w-4" />
          </div>
          <div className="text-left">
            <p className="font-display text-sm font-bold">{bn ? "কস্ট হিসাব দেখাও" : "Show cost estimate"}</p>
            <p className="text-[11px] text-muted-foreground">
              {bn ? "Settings থেকে কাগজ + মেশিন রেট পড়ে।" : "Reads paper + machine rates from Settings."}
            </p>
          </div>
        </div>
        {open
          ? <ChevronUp className="h-4 w-4 text-muted-foreground" />
          : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
      </button>

      {open && (
        <div className="border-t border-border/60 p-5 space-y-4">
          {/* Inputs row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Field label={bn ? "কপি সংখ্যা" : "Quantity"}>
              <NumField  min={1} className={inputCls} value={qty} onChange={(e) => setQty(Math.max(1, +e.target.value))} />
            </Field>
            <Field label={bn ? "ভিতরের কাগজ" : "Inner paper"}>
              <select className={inputCls} value={innerPaperId} onChange={(e) => setInnerPaperId(e.target.value)}>
                {settings.papers.map((p) => <option key={p.id} value={p.id}>{(bn ? p.nameBn : p.nameEn)} {p.gsm}gsm</option>)}
              </select>
            </Field>
            <Field label={bn ? "কভার কাগজ" : "Cover paper"}>
              <select className={inputCls} value={coverPaperId} onChange={(e) => setCoverPaperId(e.target.value)}>
                {settings.papers.map((p) => <option key={p.id} value={p.id}>{(bn ? p.nameBn : p.nameEn)} {p.gsm}gsm</option>)}
              </select>
            </Field>
            <Field label={bn ? "মেশিন" : "Machine"}>
              <select className={inputCls} value={machineId} onChange={(e) => setMachineId(e.target.value)}>
                <option value="">{bn ? "স্বয়ংক্রিয়" : "Auto"}{result.machine ? ` · ${result.machine.nameEn}` : ""}</option>
                {settings.machines.map((m) => <option key={m.id} value={m.id}>{bn ? m.nameBn : m.nameEn}</option>)}
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Field label={bn ? "ভিতরের রং" : "Inner colors"}>
              <select className={inputCls} value={`${innerColors}/${innerSides}`} onChange={(e) => {
                const [c, s] = e.target.value.split("/").map((n) => +n);
                setInnerColors(c as 1 | 2 | 4); setInnerSides(s as 1 | 2);
              }}>
                <option value="1/1">1/0</option><option value="1/2">1+1</option>
                <option value="4/1">4/0</option><option value="4/2">4+4</option>
              </select>
            </Field>
            <Field label={bn ? "কভার রং" : "Cover colors"}>
              <select className={inputCls} value={`${coverColors}/${coverSides}`} onChange={(e) => {
                const [c, s] = e.target.value.split("/").map((n) => +n);
                setCoverColors(c as 1 | 2 | 4); setCoverSides(s as 1 | 2);
              }}>
                <option value="4/1">4/0</option>
                <option value="4/2">4+4</option>
                <option value="1/1">1/0</option>
              </select>
            </Field>
            <Field label={bn ? "ল্যামিনেশন" : "Lamination"}>
              <select className={inputCls} value={lamination} onChange={(e) => setLamination(e.target.value as "none" | "matte" | "gloss")}>
                <option value="none">{bn ? "নাই" : "None"}</option>
                <option value="matte">{bn ? "ম্যাট" : "Matte"}</option>
                <option value="gloss">{bn ? "গ্লস" : "Gloss"}</option>
              </select>
            </Field>
            <Field label={bn ? `প্রফিট ${profitPct}%` : `Profit ${profitPct}%`}>
              <input type="range" min={0} max={100} value={profitPct} onChange={(e) => setProfitPct(+e.target.value)} className="w-full" />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label={bn ? "শিট প্রস্থ (in)" : "Inner sheet W (in)"}>
              <NumField  step={0.5} className={inputCls} value={innerSheetWIn} onChange={(e) => setInnerSheetWIn(+e.target.value)} />
            </Field>
            <Field label={bn ? "শিট উচ্চতা (in)" : "Inner sheet H (in)"}>
              <NumField  step={0.5} className={inputCls} value={innerSheetHIn} onChange={(e) => setInnerSheetHIn(+e.target.value)} />
            </Field>
          </div>

          {result.warnings.length > 0 && (
            <div className="rounded-lg border border-accent/40 bg-accent/5 p-3 flex gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-accent mt-0.5" />
              <ul className="text-xs text-muted-foreground space-y-0.5">
                {result.warnings.map((w, i) => <li key={i}>{w}</li>)}
              </ul>
            </div>
          )}

          {/* Breakdown table */}
          <div className="rounded-lg border border-border overflow-hidden text-sm">
            <Row label={bn ? "ভিতরের কাগজ" : "Inner paper"} sub={`${result.innerSheets} sh`} value={result.paperInner} />
            <Row label={bn ? "কভার কাগজ" : "Cover paper"} sub={`${result.coverSheets} sh`} value={result.paperCover} />
            <Row label={bn ? "প্লেট" : "Plate"} value={result.plate} />
            <Row label={bn ? "ইম্প্রেশন" : "Impression"} sub={result.machine?.nameEn} value={result.impression} />
            <Row label={bn ? "বাইন্ডিং" : "Binding"} sub={binding} value={result.binding} />
            {result.lamination > 0 && <Row label={bn ? "ল্যামিনেশন" : "Lamination"} value={result.lamination} />}
            <Row label={bn ? "কাটিং" : "Cutting"} value={result.cutting} />
            {result.carrying > 0 && <Row label={bn ? "ক্যারিং" : "Carrying"} value={result.carrying} />}
            <Row label={bn ? "সাবটোটাল" : "Subtotal"} value={result.subtotal} bold />
            <Row label={bn ? `প্রফিট ${profitPct}%` : `Profit ${profitPct}%`} value={result.profit} muted />
            <Row label={bn ? "ভ্যাট" : "VAT"} value={result.vat} muted />
          </div>

          {/* Total card */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-primary/40 bg-primary/5 p-4">
              <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{bn ? "মোট" : "Grand total"}</p>
              <p className="mt-1 font-display text-2xl font-bold text-primary">৳ {Math.round(result.grandTotal).toLocaleString("en-US")}</p>
            </div>
            <div className="rounded-lg border border-border bg-surface-2 p-4">
              <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{bn ? "প্রতি কপি" : "Per copy"}</p>
              <p className="mt-1 font-display text-2xl font-bold">৳ {result.perCopy.toFixed(2)}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

function Row({ label, sub, value, bold, muted }: { label: string; sub?: string; value: number; bold?: boolean; muted?: boolean }) {
  return (
    <div className={cn(
      "flex items-center justify-between gap-3 px-3 py-2 border-b border-border/40 last:border-b-0",
      bold && "bg-muted/40 font-semibold",
      muted && "text-muted-foreground"
    )}>
      <div className="flex items-baseline gap-2 min-w-0">
        <span className="truncate">{label}</span>
        {sub && <span className="text-[10px] font-mono text-muted-foreground/80">{sub}</span>}
      </div>
      <span className="font-mono tabular-nums">৳ {Math.round(value).toLocaleString("en-US")}</span>
    </div>
  );
}
