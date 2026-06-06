// Stage 4 — Forma cost panel reading Settings v2.
import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Wallet, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSettingsV2 } from "@/lib/settings/v2/store";
import { calcFormaCost } from "@/lib/forma/cost";
import NumField from "@/components/ui/NumField";

type Props = {
  signatures: number;
  sheetWMm: number;
  sheetHMm: number;
  bn: boolean;
};

const MM_TO_IN = 1 / 25.4;
const inputCls = "w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50";

export default function FormaCostPanel({ signatures, sheetWMm, sheetHMm, bn }: Props) {
  const settings = useSettingsV2();
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState(500);
  const [paperId, setPaperId] = useState(settings.papers[0]?.id ?? "");
  const [colorsFront, setColorsFront] = useState<1 | 2 | 4>(4);
  const [colorsBack, setColorsBack] = useState<1 | 2 | 4>(4);
  const [bothSides, setBothSides] = useState(true);
  const [lamination, setLamination] = useState<"none" | "matte" | "gloss">("none");
  const [machineId, setMachineId] = useState<string>("");
  const [profitPct, setProfitPct] = useState(settings.misc.defaultProfitPct);

  const sheetWIn = sheetWMm * MM_TO_IN;
  const sheetHIn = sheetHMm * MM_TO_IN;

  const result = useMemo(() => calcFormaCost(settings, {
    qty, signatures,
    paperId, sheetWIn, sheetHIn,
    colorsFront, colorsBack, bothSides, lamination,
    machineOverrideId: machineId || undefined,
    profitPct,
  }), [settings, qty, signatures, paperId, sheetWIn, sheetHIn, colorsFront, colorsBack, bothSides, lamination, machineId, profitPct]);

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
        {open ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
      </button>

      {open && (
        <div className="border-t border-border/60 p-5 space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Field label={bn ? "কপি সংখ্যা" : "Quantity"}>
              <NumField  min={1} className={inputCls} value={qty} onChange={(e) => setQty(Math.max(1, +e.target.value))} />
            </Field>
            <Field label={bn ? "কাগজ" : "Paper"}>
              <select className={inputCls} value={paperId} onChange={(e) => setPaperId(e.target.value)}>
                {settings.papers.map((p) => <option key={p.id} value={p.id}>{(bn ? p.nameBn : p.nameEn)} {p.gsm}gsm</option>)}
              </select>
            </Field>
            <Field label={bn ? "মেশিন" : "Machine"}>
              <select className={inputCls} value={machineId} onChange={(e) => setMachineId(e.target.value)}>
                <option value="">{bn ? "স্বয়ংক্রিয়" : "Auto"}{result.machine ? ` · ${result.machine.nameEn}` : ""}</option>
                {settings.machines.map((m) => <option key={m.id} value={m.id}>{bn ? m.nameBn : m.nameEn}</option>)}
              </select>
            </Field>
            <Field label={bn ? "ল্যামিনেশন" : "Lamination"}>
              <select className={inputCls} value={lamination} onChange={(e) => setLamination(e.target.value as "none" | "matte" | "gloss")}>
                <option value="none">{bn ? "নাই" : "None"}</option>
                <option value="matte">{bn ? "ম্যাট" : "Matte"}</option>
                <option value="gloss">{bn ? "গ্লস" : "Gloss"}</option>
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Field label={bn ? "ফ্রন্ট রং" : "Front colors"}>
              <select className={inputCls} value={colorsFront} onChange={(e) => setColorsFront(+e.target.value as 1 | 2 | 4)}>
                <option value={1}>1</option><option value={2}>2</option><option value={4}>4</option>
              </select>
            </Field>
            <Field label={bn ? "ব্যাক রং" : "Back colors"}>
              <select className={inputCls} value={colorsBack} onChange={(e) => setColorsBack(+e.target.value as 1 | 2 | 4)} disabled={!bothSides}>
                <option value={1}>1</option><option value={2}>2</option><option value={4}>4</option>
              </select>
            </Field>
            <Field label={bn ? "প্রিন্ট সাইড" : "Print sides"}>
              <select className={inputCls} value={bothSides ? "both" : "front"} onChange={(e) => setBothSides(e.target.value === "both")}>
                <option value="both">{bn ? "ফ্রন্ট+ব্যাক" : "Front + Back"}</option>
                <option value="front">{bn ? "শুধু ফ্রন্ট" : "Front only"}</option>
              </select>
            </Field>
            <Field label={bn ? `প্রফিট ${profitPct}%` : `Profit ${profitPct}%`}>
              <input type="range" min={0} max={100} value={profitPct} onChange={(e) => setProfitPct(+e.target.value)} className="w-full" />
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

          <div className="rounded-lg border border-border overflow-hidden text-sm">
            <Row label={bn ? "কাগজ" : "Paper"} sub={`${result.sheetsNeeded} sh`} value={result.paper} />
            <Row label={bn ? "প্লেট" : "Plate"} value={result.plate} />
            <Row label={bn ? "ইম্প্রেশন" : "Impression"} sub={result.machine?.nameEn} value={result.impression} />
            <Row label={bn ? "কাটিং" : "Cutting"} value={result.cutting} />
            {result.lamination > 0 && <Row label={bn ? "ল্যামিনেশন" : "Lamination"} value={result.lamination} />}
            {result.carrying > 0 && <Row label={bn ? "ক্যারিং" : "Carrying"} value={result.carrying} />}
            <Row label={bn ? "সাবটোটাল" : "Subtotal"} value={result.subtotal} bold />
            <Row label={bn ? `প্রফিট ${profitPct}%` : `Profit ${profitPct}%`} value={result.profit} muted />
            <Row label={bn ? "ভ্যাট" : "VAT"} value={result.vat} muted />
          </div>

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
