// Phase 2 — Real-press book costing panel.
// Uses pressLogic.calcBookCost — 1000-impression minimum, per-machine pages-per-sheet,
// economic minimum warning, multi-qty comparison.
import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Wallet, AlertTriangle, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSettingsV2 } from "@/lib/settings/v2/store";
import { paperPricePerSheet } from "@/lib/settings/v2/lookup";
import {
  PAGE_SIZES,
  calcBookCost,
  pagesPerSheetFB,
  pickBestMachine,
  IMPRESSION_MIN_SHEETS,
  type PageSize,
} from "@/lib/forma/pressLogic";
import NumField from "@/components/ui/NumField";
import type { Machine } from "@/lib/settings/v2/types";

type Props = {
  totalPages: number;
  bn: boolean;
};

const inputCls = "w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50";

const COMPARE_QTYS = [200, 500, 1000, 2000, 5000];

export default function FormaCostPanel({ totalPages, bn }: Props) {
  const settings = useSettingsV2();
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState(1000);
  const [pageKey, setPageKey] = useState<keyof typeof PAGE_SIZES>("A4");
  const [paperId, setPaperId] = useState(settings.papers[0]?.id ?? "");
  const [machineId, setMachineId] = useState<string>(""); // "" = auto
  const [colorsPerSide, setColorsPerSide] = useState<1 | 2 | 4>(4);
  const [profitPct, setProfitPct] = useState(settings.misc.defaultProfitPct);

  const page = PAGE_SIZES[pageKey];
  const paper = settings.papers.find((p) => p.id === paperId) ?? settings.papers[0];

  const autoPick = useMemo(
    () => pickBestMachine(settings.machines as unknown as Machine[], page, totalPages, qty),
    [settings.machines, page, totalPages, qty],
  );
  const machine: Machine =
    (machineId && settings.machines.find((m) => m.id === machineId)) ||
    autoPick?.machine ||
    settings.machines[2];

  const paperPrice = useMemo(
    () => (paper ? paperPricePerSheet(paper, machine.maxWIn, machine.maxHIn) : 0),
    [paper, machine.maxWIn, machine.maxHIn],
  );

  const result = useMemo(
    () =>
      calcBookCost({
        pages: totalPages,
        qty,
        page,
        machine,
        paperPricePerSheet: paperPrice,
        colorsPerSide,
        runWastagePct: settings.misc.runWastagePct,
        makereadyPerForma: Math.max(20, Math.round(settings.misc.makereadyWastage / 4)),
        cuttingPerCut: settings.misc.cuttingPerCut,
        carrying: settings.misc.carrying,
        profitPct,
        vatPct: settings.misc.defaultVatPct,
      }),
    [totalPages, qty, page, machine, paperPrice, colorsPerSide, settings.misc, profitPct],
  );

  // Per-machine comparison
  const machineCompare = useMemo(
    () =>
      settings.machines.map((m) => {
        const fb = pagesPerSheetFB(m, page);
        const fc = fb > 0 ? Math.ceil(totalPages / fb) : 0;
        return {
          machine: m,
          pgPerSheetFB: fb,
          formaCount: fc,
          plates: fc * colorsPerSide * 2,
          sheetsPerCopy: fc,
        };
      }),
    [settings.machines, page, totalPages, colorsPerSide],
  );

  // Multi-qty comparison
  const qtyCompare = useMemo(
    () =>
      COMPARE_QTYS.map((q) => {
        const r = calcBookCost({
          pages: totalPages,
          qty: q,
          page,
          machine,
          paperPricePerSheet: paperPrice,
          colorsPerSide,
          runWastagePct: settings.misc.runWastagePct,
          makereadyPerForma: Math.max(20, Math.round(settings.misc.makereadyWastage / 4)),
          cuttingPerCut: settings.misc.cuttingPerCut,
          carrying: settings.misc.carrying,
          profitPct,
          vatPct: settings.misc.defaultVatPct,
        });
        return { qty: q, perCopy: r.perCopy, grand: r.grandTotal };
      }),
    [totalPages, page, machine, paperPrice, colorsPerSide, settings.misc, profitPct],
  );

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
            <p className="font-display text-sm font-bold">
              {bn ? "বই / ম্যাগাজিন কস্টিং (Press Brain)" : "Book / Magazine Costing (Press Brain)"}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {bn
                ? `ফর্মা + ${IMPRESSION_MIN_SHEETS} শিট minimum + মেশিন comparison।`
                : `Forma + ${IMPRESSION_MIN_SHEETS}-sheet minimum + machine comparison.`}
            </p>
          </div>
        </div>
        {open ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
      </button>

      {open && (
        <div className="border-t border-border/60 p-5 space-y-5">
          {/* Inputs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Field label={bn ? "মোট পৃষ্ঠা" : "Total pages"}>
              <input className={inputCls} type="number" min={4} value={totalPages} disabled />
            </Field>
            <Field label={bn ? "কপি সংখ্যা" : "Quantity"}>
              <NumField min={1} className={inputCls} value={qty} onChange={(v) => setQty(Math.max(1, v))} />
            </Field>
            <Field label={bn ? "পেজ সাইজ" : "Page size"}>
              <select className={inputCls} value={pageKey} onChange={(e) => setPageKey(e.target.value as keyof typeof PAGE_SIZES)}>
                {Object.entries(PAGE_SIZES).map(([k, p]) => (
                  <option key={k} value={k}>{bn ? p.nameBn : p.nameEn} ({p.wIn}×{p.hIn}″)</option>
                ))}
              </select>
            </Field>
            <Field label={bn ? "ভিতরের কাগজ" : "Inner paper"}>
              <select className={inputCls} value={paperId} onChange={(e) => setPaperId(e.target.value)}>
                {settings.papers.map((p) => (
                  <option key={p.id} value={p.id}>{(bn ? p.nameBn : p.nameEn)} {p.gsm}gsm</option>
                ))}
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Field label={bn ? "মেশিন" : "Machine"}>
              <select className={inputCls} value={machineId} onChange={(e) => setMachineId(e.target.value)}>
                <option value="">
                  {bn ? "স্বয়ংক্রিয়" : "Auto"}{autoPick ? ` · ${bn ? autoPick.machine.nameBn : autoPick.machine.nameEn}` : ""}
                </option>
                {settings.machines.map((m) => (
                  <option key={m.id} value={m.id}>{bn ? m.nameBn : m.nameEn} ({m.maxWIn}×{m.maxHIn}″)</option>
                ))}
              </select>
            </Field>
            <Field label={bn ? "রং (প্রতি পিঠ)" : "Colors / side"}>
              <select className={inputCls} value={colorsPerSide} onChange={(e) => setColorsPerSide(+e.target.value as 1 | 2 | 4)}>
                <option value={1}>1 ({bn ? "সিঙ্গেল" : "single"})</option>
                <option value={2}>2</option>
                <option value={4}>4 ({bn ? "ফুল কালার" : "full color"})</option>
              </select>
            </Field>
            <Field label={bn ? `প্রফিট ${profitPct}%` : `Profit ${profitPct}%`}>
              <input type="range" min={0} max={100} value={profitPct} onChange={(e) => setProfitPct(+e.target.value)} className="w-full" />
            </Field>
            <Field label={bn ? "ইম্প্রেশন মিনিমাম" : "Impression min"}>
              <input className={inputCls} value={`${IMPRESSION_MIN_SHEETS} ${bn ? "শিট/ফর্মা" : "sh/forma"}`} disabled />
            </Field>
          </div>

          {/* Machine comparison */}
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-2">
              {bn ? "মেশিন তুলনা — কোন মেশিনে কত ফর্মা" : "Machine comparison — forma count"}
            </p>
            <div className="rounded-lg border border-border overflow-hidden text-sm">
              <div className="grid grid-cols-5 gap-2 px-3 py-2 bg-muted/40 text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                <span>{bn ? "মেশিন" : "Machine"}</span>
                <span className="text-right">{bn ? "শিট সাইজ" : "Sheet (in)"}</span>
                <span className="text-right">{bn ? "পেজ/শিট F+B" : "Pg/sheet F+B"}</span>
                <span className="text-right">{bn ? "ফর্মা" : "Forma"}</span>
                <span className="text-right">{bn ? "প্লেট" : "Plates"}</span>
              </div>
              {machineCompare.map((c) => (
                <div
                  key={c.machine.id}
                  className={cn(
                    "grid grid-cols-5 gap-2 px-3 py-2 border-t border-border/40 text-sm",
                    c.machine.id === machine.id && "bg-primary/5 font-semibold",
                  )}
                >
                  <span>{bn ? c.machine.nameBn : c.machine.nameEn}</span>
                  <span className="text-right font-mono tabular-nums">{c.machine.maxWIn}×{c.machine.maxHIn}</span>
                  <span className="text-right font-mono tabular-nums">{c.pgPerSheetFB || "—"}</span>
                  <span className="text-right font-mono tabular-nums">{c.formaCount || "—"}</span>
                  <span className="text-right font-mono tabular-nums">{c.plates || "—"}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Warnings */}
          {result.warnings.length > 0 && (
            <div className="rounded-lg border border-accent/40 bg-accent/5 p-3 flex gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-accent mt-0.5" />
              <ul className="text-xs text-muted-foreground space-y-0.5">
                {result.warnings.map((w, i) => <li key={i}>{w}</li>)}
              </ul>
            </div>
          )}

          {/* Step-by-step breakdown */}
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-2">
              {bn ? "ধাপে ধাপে হিসাব" : "Step-by-step breakdown"}
            </p>
            <div className="rounded-lg border border-border overflow-hidden text-sm">
              <StepRow
                label={bn ? "ফর্মা সংখ্যা" : "Forma count"}
                detail={`${totalPages} pg ÷ ${result.pgPerSheetFB} (F+B/sheet)`}
                value={`${result.formaCount}`}
              />
              <StepRow
                label={bn ? "প্লেট" : "Plates"}
                detail={`${result.formaCount} forma × ${colorsPerSide * 2} (${colorsPerSide}c × F+B)`}
                value={`${result.plateCount}`}
              />
              <StepRow
                label={bn ? "আসল শিট" : "Real sheets"}
                detail={`${result.formaCount} × ${qty}`}
                value={`${result.realSheets}`}
              />
              <StepRow
                label={bn ? "ওয়েস্টেজ + মেকরেডি" : "Wastage + makeready"}
                detail={`${(settings.misc.runWastagePct * 100).toFixed(0)}% + ${result.makereadySheets} sh`}
                value={`+${result.wastageSheets + result.makereadySheets}`}
              />
              <StepRow
                label={bn ? "মোট কাগজ" : "Total sheets"}
                detail={`≈ ${(result.totalSheets / 500).toFixed(1)} রিম`}
                value={`${result.totalSheets}`}
                bold
              />
              <StepRow
                label={bn ? "চার্জযোগ্য ইম্প্রেশন" : "Billed impressions"}
                detail={`${result.formaCount} × max(${qty}, ${IMPRESSION_MIN_SHEETS}) × 2`}
                value={`${result.billedImpressions.toLocaleString()}`}
              />
            </div>
          </div>

          {/* Cost rows */}
          <div className="rounded-lg border border-border overflow-hidden text-sm">
            <Row label={bn ? "কাগজ" : "Paper"} sub={`${result.totalSheets} sh × ৳${paperPrice.toFixed(2)}`} value={result.paper} />
            <Row label={bn ? "প্লেট" : "Plate"} sub={`${result.plateCount} × ৳${machine.platePrice}`} value={result.plate} />
            <Row label={bn ? "ইম্প্রেশন" : "Impression"} sub={`${(result.billedImpressions / 1000).toFixed(1)}k × ৳${machine.per1000Impression}`} value={result.impression} />
            <Row label={bn ? "কাটিং" : "Cutting"} value={result.cutting} />
            {result.carrying > 0 && <Row label={bn ? "ক্যারিং" : "Carrying"} value={result.carrying} />}
            <Row label={bn ? "সাবটোটাল" : "Subtotal"} value={result.subtotal} bold />
            <Row label={bn ? `প্রফিট ${profitPct}%` : `Profit ${profitPct}%`} value={result.profit} muted />
            {result.vat > 0 && <Row label={bn ? "ভ্যাট" : "VAT"} value={result.vat} muted />}
          </div>

          {/* Totals */}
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

          {/* Qty comparison */}
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
              <Info className="h-3 w-3" />
              {bn ? "কত কপি নিলে কত সস্তা" : "Economy of scale — per-copy at different quantities"}
            </p>
            <div className="rounded-lg border border-border overflow-hidden text-sm">
              <div className="grid grid-cols-3 gap-2 px-3 py-2 bg-muted/40 text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                <span>{bn ? "কপি" : "Qty"}</span>
                <span className="text-right">{bn ? "প্রতি কপি" : "Per copy"}</span>
                <span className="text-right">{bn ? "মোট" : "Grand total"}</span>
              </div>
              {qtyCompare.map((q) => (
                <div
                  key={q.qty}
                  className={cn(
                    "grid grid-cols-3 gap-2 px-3 py-2 border-t border-border/40 text-sm",
                    q.qty === qty && "bg-primary/5 font-semibold",
                    q.qty < IMPRESSION_MIN_SHEETS && "text-muted-foreground",
                  )}
                >
                  <span>{q.qty.toLocaleString()}</span>
                  <span className="text-right font-mono tabular-nums">৳ {q.perCopy.toFixed(2)}</span>
                  <span className="text-right font-mono tabular-nums">৳ {Math.round(q.grand).toLocaleString()}</span>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">
              {bn
                ? `Press rule: ${IMPRESSION_MIN_SHEETS} এর নিচে কপিতে প্রতি ফর্মার চার্জ একই — তাই per-copy বেশি।`
                : `Press rule: below ${IMPRESSION_MIN_SHEETS} copies, per-forma charge is fixed, so per-copy stays high.`}
            </p>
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
      muted && "text-muted-foreground",
    )}>
      <div className="flex items-baseline gap-2 min-w-0">
        <span className="truncate">{label}</span>
        {sub && <span className="text-[10px] font-mono text-muted-foreground/80 truncate">{sub}</span>}
      </div>
      <span className="font-mono tabular-nums">৳ {Math.round(value).toLocaleString("en-US")}</span>
    </div>
  );
}

function StepRow({ label, detail, value, bold }: { label: string; detail?: string; value: string; bold?: boolean }) {
  return (
    <div className={cn(
      "flex items-center justify-between gap-3 px-3 py-2 border-b border-border/40 last:border-b-0",
      bold && "bg-muted/40 font-semibold",
    )}>
      <div className="flex items-baseline gap-2 min-w-0">
        <span className="truncate">{label}</span>
        {detail && <span className="text-[10px] font-mono text-muted-foreground/80 truncate">{detail}</span>}
      </div>
      <span className="font-mono tabular-nums">{value}</span>
    </div>
  );
}
