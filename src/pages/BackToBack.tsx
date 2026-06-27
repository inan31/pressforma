import { useMemo, useState } from "react";
import { Repeat, AlertTriangle, Sparkles, FlipHorizontal, FlipVertical, RotateCw } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useSettingsV2 } from "@/lib/settings/v2/store";
import { paperPricePerSheet } from "@/lib/settings/v2/lookup";
import {
  calcB2BJob,
  piecesPerSide,
  recommendMachineForB2B,
  type B2BMode,
} from "@/lib/b2b/workAndTurn";
import { IMPRESSION_MIN_SHEETS } from "@/lib/forma/pressLogic";
import NumField from "@/components/ui/NumField";
import type { Machine } from "@/lib/settings/v2/types";

const inputCls = "w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50";

const PIECE_PRESETS = [
  { label: "Half A4 (5.83×8.27)", w: 5.83, h: 8.27 },
  { label: "A4 (8.27×11.69)",     w: 8.27, h: 11.69 },
  { label: "A5 (5.83×8.27)",      w: 5.83, h: 8.27 },
  { label: "A6 (4.13×5.83)",      w: 4.13, h: 5.83 },
  { label: "Business Card (3.5×2)", w: 3.5, h: 2 },
  { label: "DL Flyer (3.9×8.3)",  w: 3.9, h: 8.3 },
];

const COMPARE_QTYS = [200, 500, 1000, 2000, 5000, 10000];

export default function BackToBack() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const settings = useSettingsV2();

  const [pieceW, setPieceW] = useState(5.83);
  const [pieceH, setPieceH] = useState(8.27);
  const [qty, setQty] = useState(1000);
  const [colors, setColors] = useState<1 | 2 | 4>(4);
  const [mode, setMode] = useState<B2BMode>("work-and-turn");
  const [machineId, setMachineId] = useState<string>(""); // "" = auto
  const [paperId, setPaperId] = useState(settings.papers[0]?.id ?? "");
  const [profitPct, setProfitPct] = useState(settings.misc.defaultProfitPct);
  const [upOverride, setUpOverride] = useState<number>(0); // 0 = auto

  const paper = settings.papers.find((p) => p.id === paperId) ?? settings.papers[0];
  const paperPriceFn = (m: Machine) => (paper ? paperPricePerSheet(paper, m.maxWIn, m.maxHIn) : 0);

  const baseInput = {
    pieceWIn: pieceW,
    pieceHIn: pieceH,
    qty,
    colors,
    mode,
    runWastagePct: settings.misc.runWastagePct,
    makereadyPerPlate: Math.max(20, Math.round(settings.misc.makereadyWastage / 4)),
    cuttingPerCut: settings.misc.cuttingPerCut,
    carrying: settings.misc.carrying,
    profitPct,
    vatPct: settings.misc.defaultVatPct,
    upOverride: upOverride > 0 ? upOverride : undefined,
  };

  const recommended = useMemo(
    () => recommendMachineForB2B(settings.machines, { ...baseInput, paperPriceFn }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [settings.machines, pieceW, pieceH, qty, colors, mode, profitPct, upOverride, paper?.id, settings.misc],
  );

  const machine: Machine =
    (machineId && settings.machines.find((m) => m.id === machineId)) ||
    recommended?.machine ||
    settings.machines[0];

  const paperPrice = paperPriceFn(machine);

  const result = useMemo(
    () => calcB2BJob({ ...baseInput, machine, paperPricePerSheet: paperPrice }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [machine, paperPrice, pieceW, pieceH, qty, colors, mode, profitPct, upOverride, settings.misc],
  );

  // Savings: compare current mode vs the opposite (sheetwise <-> W&T)
  const altMode: B2BMode = mode === "sheetwise" ? "work-and-turn" : "sheetwise";
  const altResult = useMemo(
    () => calcB2BJob({ ...baseInput, mode: altMode, machine, paperPricePerSheet: paperPrice }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [machine, paperPrice, pieceW, pieceH, qty, colors, mode, profitPct, upOverride, settings.misc],
  );

  // Per-machine comparison
  const machineCompare = useMemo(
    () =>
      settings.machines.map((m) => {
        const r = calcB2BJob({ ...baseInput, machine: m, paperPricePerSheet: paperPriceFn(m) });
        return { machine: m, ppside: piecesPerSide(m, pieceW, pieceH), result: r };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [settings.machines, pieceW, pieceH, qty, colors, mode, profitPct, upOverride, paper?.id, settings.misc],
  );

  const qtyCompare = useMemo(
    () =>
      COMPARE_QTYS.map((q) => {
        const r = calcB2BJob({ ...baseInput, qty: q, machine, paperPricePerSheet: paperPrice });
        return { qty: q, perPiece: r.perPiece, grand: r.grandTotal };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [machine, paperPrice, pieceW, pieceH, colors, mode, profitPct, upOverride, settings.misc],
  );

  return (
    <div className={cn("container py-8 md:py-12", bn && "font-bn")}>
      <div className="flex items-center gap-3 mb-6">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-accent/10 text-accent">
          <Repeat className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
            {bn ? "ব্যাক টু ব্যাক প্রিন্ট (Work & Turn)" : "Back-to-Back Print (Work & Turn)"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {bn
              ? "একই প্লেটে front + back — plate বাঁচাও, খরচ কমাও। Leaflet, flyer, brochure এর জন্য আদর্শ।"
              : "Same plate prints front + back — saves plates, cuts cost. Ideal for leaflet, flyer, brochure."}
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-[420px_1fr] gap-6">
        {/* INPUTS */}
        <div className="rounded-xl border border-border bg-surface/60 p-5 space-y-5 self-start">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-2">
              {bn ? "পিস সাইজ" : "Piece size"}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Field label={bn ? "প্রস্থ (in)" : "Width (in)"}>
                <NumField className={inputCls} inputMode="decimal" step="0.1" value={pieceW} onChange={setPieceW} />
              </Field>
              <Field label={bn ? "উচ্চতা (in)" : "Height (in)"}>
                <NumField className={inputCls} inputMode="decimal" step="0.1" value={pieceH} onChange={setPieceH} />
              </Field>
            </div>
            <select
              className={cn(inputCls, "mt-2")}
              value=""
              onChange={(e) => {
                const p = PIECE_PRESETS.find((x) => x.label === e.target.value);
                if (p) { setPieceW(p.w); setPieceH(p.h); }
              }}
            >
              <option value="">{bn ? "— প্রিসেট পিস বেছে নাও —" : "— Pick a preset —"}</option>
              {PIECE_PRESETS.map((p) => <option key={p.label} value={p.label}>{p.label}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-border/60">
            <Field label={bn ? "কপি সংখ্যা" : "Quantity"}>
              <NumField min={1} className={inputCls} value={qty} onChange={(v) => setQty(Math.max(1, v))} />
            </Field>
            <Field label={bn ? "রং (প্রতি পিঠ)" : "Colors / side"}>
              <select className={inputCls} value={colors} onChange={(e) => setColors(+e.target.value as 1 | 2 | 4)}>
                <option value={1}>1 ({bn ? "সিঙ্গেল" : "single"})</option>
                <option value={2}>2</option>
                <option value={4}>4 ({bn ? "ফুল কালার" : "full color"})</option>
              </select>
            </Field>
          </div>

          <Field label={bn ? "প্রিন্ট মোড" : "Print mode"}>
            <div className="grid grid-cols-3 gap-1.5">
              {([
                { id: "sheetwise",       bn: "নরমাল (২ প্লেট)", en: "Sheetwise (2 plates)" },
                { id: "work-and-turn",   bn: "Work & Turn",      en: "Work & Turn" },
                { id: "work-and-tumble", bn: "Work & Tumble",    en: "Work & Tumble" },
              ] as { id: B2BMode; bn: string; en: string }[]).map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMode(m.id)}
                  className={cn(
                    "rounded-md border px-2 py-2 text-[11px] font-medium transition",
                    mode === m.id
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-surface text-muted-foreground hover:bg-muted/50",
                  )}
                >
                  {bn ? m.bn : m.en}
                </button>
              ))}
            </div>
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label={bn ? "মেশিন" : "Machine"}>
              <select className={inputCls} value={machineId} onChange={(e) => setMachineId(e.target.value)}>
                <option value="">
                  {bn ? "স্বয়ংক্রিয়" : "Auto"}{recommended ? ` · ${bn ? recommended.machine.nameBn : recommended.machine.nameEn}` : ""}
                </option>
                {settings.machines.map((m) => (
                  <option key={m.id} value={m.id}>{bn ? m.nameBn : m.nameEn} ({m.maxWIn}×{m.maxHIn}″)</option>
                ))}
              </select>
            </Field>
            <Field label={bn ? "কাগজ" : "Paper"}>
              <select className={inputCls} value={paperId} onChange={(e) => setPaperId(e.target.value)}>
                {settings.papers.map((p) => (
                  <option key={p.id} value={p.id}>{(bn ? p.nameBn : p.nameEn)} {p.gsm}gsm</option>
                ))}
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label={bn ? `প্রফিট ${profitPct}%` : `Profit ${profitPct}%`}>
              <input type="range" min={0} max={100} value={profitPct} onChange={(e) => setProfitPct(+e.target.value)} className="w-full" />
            </Field>
            <Field label={bn ? "Gang up override (0=auto)" : "Up override (0=auto)"}>
              <NumField min={0} className={inputCls} value={upOverride} onChange={(v) => setUpOverride(Math.max(0, v))} />
            </Field>
          </div>
        </div>

        {/* RESULT */}
        <div className="space-y-5">
          {/* Headline */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Stat label={bn ? "পিস/শিট" : "Pieces / sheet"} value={`${result.finishedPerSheet}`} sub={`raw ${result.piecesPerSide}/side`} primary />
            <Stat label={bn ? "প্লেট" : "Plates"} value={`${result.plates}`} sub={`${colors}c × ${mode === "sheetwise" ? "2 (F+B)" : "1 (W&T)"}`} />
            <Stat label={bn ? "মোট শিট" : "Total sheets"} value={`${result.totalSheets.toLocaleString()}`} sub={bn ? `আসল ${result.realSheets}` : `real ${result.realSheets}`} />
            <Stat label={bn ? "প্রতি পিস" : "Per piece"} value={`৳ ${result.perPiece.toFixed(2)}`} accent />
          </div>

          {/* Savings */}
          {mode !== "sheetwise" && (
            <div className="rounded-xl border border-piece/40 bg-piece/5 p-4 flex items-start gap-3">
              <Sparkles className="h-5 w-5 text-piece shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-display text-sm font-bold">
                  {bn ? "Work & Turn এ সাশ্রয়" : "Work & Turn savings"}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {bn
                    ? `নরমাল (sheetwise) এ ৳${Math.round(altResult.grandTotal).toLocaleString()} → এখন ৳${Math.round(result.grandTotal).toLocaleString()}`
                    : `Sheetwise would cost ৳${Math.round(altResult.grandTotal).toLocaleString()} → now ৳${Math.round(result.grandTotal).toLocaleString()}`}
                </p>
                <div className="mt-2 flex items-center gap-4 text-sm">
                  <span className="font-display text-lg font-bold text-piece">
                    {altResult.grandTotal > result.grandTotal ? "−" : "+"} ৳{Math.round(Math.abs(altResult.grandTotal - result.grandTotal)).toLocaleString()}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {bn ? `প্লেট বেঁচেছে ${altResult.plates - result.plates}টি` : `${altResult.plates - result.plates} plate(s) saved`}
                  </span>
                </div>
                {altResult.grandTotal < result.grandTotal && (
                  <p className="mt-1 text-[11px] text-accent">
                    {bn
                      ? "⚠ এই qty তে normal sheetwise সস্তা — paper খরচ বেশি হচ্ছে।"
                      : "⚠ Sheetwise is cheaper at this qty — extra paper outweighs plate savings."}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Machine comparison */}
          <div className="rounded-xl border border-border bg-surface/60 p-5">
            <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-3">
              {bn ? "মেশিন তুলনা — কোনটায় সবচেয়ে সস্তা" : "Machine comparison — cheapest wins"}
            </p>
            <div className="rounded-lg border border-border overflow-hidden text-sm">
              <div className="grid grid-cols-6 gap-2 px-3 py-2 bg-muted/40 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                <span>{bn ? "মেশিন" : "Machine"}</span>
                <span className="text-right">{bn ? "শিট সাইজ" : "Sheet"}</span>
                <span className="text-right">{bn ? "পিস/সাইড" : "Pcs/side"}</span>
                <span className="text-right">{bn ? "মোট শিট" : "Sheets"}</span>
                <span className="text-right">{bn ? "প্লেট" : "Plates"}</span>
                <span className="text-right">{bn ? "মোট ৳" : "Total ৳"}</span>
              </div>
              {machineCompare.map((c) => {
                const isWinner = recommended?.machine.id === c.machine.id;
                const isCurrent = machine.id === c.machine.id;
                return (
                  <div
                    key={c.machine.id}
                    className={cn(
                      "grid grid-cols-6 gap-2 px-3 py-2 border-t border-border/40 text-sm",
                      isCurrent && "bg-primary/5 font-semibold",
                    )}
                  >
                    <span className="flex items-center gap-1.5">
                      {bn ? c.machine.nameBn : c.machine.nameEn}
                      {isWinner && <span className="rounded bg-piece/15 px-1.5 py-0.5 text-[9px] font-mono text-piece">{bn ? "সেরা" : "BEST"}</span>}
                    </span>
                    <span className="text-right font-mono tabular-nums">{c.machine.maxWIn}×{c.machine.maxHIn}</span>
                    <span className="text-right font-mono tabular-nums">{c.ppside || "—"}</span>
                    <span className="text-right font-mono tabular-nums">{c.result.totalSheets.toLocaleString()}</span>
                    <span className="text-right font-mono tabular-nums">{c.result.plates}</span>
                    <span className="text-right font-mono tabular-nums">৳ {Math.round(c.result.grandTotal).toLocaleString()}</span>
                  </div>
                );
              })}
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

          {/* Mirror diagram */}
          <div className="rounded-xl border border-border bg-surface/60 p-5">
            <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-3">
              {bn ? "মিরর / ইম্পোজিশন ভিজ্যুয়াল" : "Mirror / imposition visual"}
            </p>
            <MirrorVisual mode={mode} ppside={result.piecesPerSide} bn={bn} />
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mt-4">
              {[
                { icon: FlipHorizontal, bn: "Horizontal Mirror", en: "Horizontal Mirror", active: mode === "work-and-turn" },
                { icon: FlipVertical,   bn: "Vertical Mirror",   en: "Vertical Mirror",   active: mode === "work-and-tumble" },
                { icon: RotateCw,       bn: "180° Rotate",       en: "180° Rotate",       active: false },
                { icon: Repeat,         bn: "Work & Turn",       en: "Work & Turn",       active: mode === "work-and-turn" },
                { icon: Repeat,         bn: "Work & Tumble",     en: "Work & Tumble",     active: mode === "work-and-tumble" },
              ].map((op, i) => (
                <div
                  key={i}
                  className={cn(
                    "flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-[11px]",
                    op.active ? "border-primary/50 bg-primary/10 text-primary" : "border-border bg-surface text-muted-foreground",
                  )}
                >
                  <op.icon className="h-3.5 w-3.5" />
                  <span>{bn ? op.bn : op.en}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Step breakdown */}
          <div className="rounded-xl border border-border bg-surface/60 p-5">
            <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-3">
              {bn ? "ধাপে ধাপে হিসাব" : "Step-by-step breakdown"}
            </p>
            <div className="rounded-lg border border-border overflow-hidden text-sm">
              <StepRow label={bn ? "পিস/সাইড (raw)" : "Pieces/side (raw)"} value={`${result.piecesPerSide}`} detail={`${pieceW}×${pieceH} on ${machine.maxWIn}×${machine.maxHIn}`} />
              <StepRow label={bn ? "ফিনিশড/শিট" : "Finished/sheet"} value={`${result.finishedPerSheet}`} detail={mode === "sheetwise" ? "= pcs/side" : "= pcs/side ÷ 2 (W&T)"} bold />
              <StepRow label={bn ? "প্লেট" : "Plates"} value={`${result.plates}`} detail={`${colors}c × ${result.plates / colors}`} />
              <StepRow label={bn ? "আসল শিট" : "Real sheets"} value={`${result.realSheets.toLocaleString()}`} detail={`${qty} ÷ ${result.finishedPerSheet}`} />
              <StepRow label={bn ? "ওয়েস্টেজ + মেকরেডি" : "Wastage + makeready"} value={`+${(result.wastageSheets + result.makereadySheets).toLocaleString()}`} detail={`${(settings.misc.runWastagePct * 100).toFixed(0)}% + ${result.makereadySheets}`} />
              <StepRow label={bn ? "মোট শিট" : "Total sheets"} value={`${result.totalSheets.toLocaleString()}`} detail={`≈ ${(result.totalSheets / 500).toFixed(1)} রিম`} bold />
              <StepRow label={bn ? "চার্জযোগ্য ইম্প্রেশন" : "Billed impressions"} value={`${result.billedImpressions.toLocaleString()}`} detail={`max(${result.realSheets}, ${IMPRESSION_MIN_SHEETS}) × ${result.printPasses} pass`} />
            </div>
          </div>

          {/* Cost */}
          <div className="rounded-xl border border-border bg-surface/60 p-5">
            <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-3">
              {bn ? "খরচ" : "Costs"}
            </p>
            <div className="rounded-lg border border-border overflow-hidden text-sm">
              <Row label={bn ? "কাগজ" : "Paper"} sub={`${result.totalSheets} sh × ৳${paperPrice.toFixed(2)}`} value={result.paper} />
              <Row label={bn ? "প্লেট" : "Plate"} sub={`${result.plates} × ৳${machine.platePrice}`} value={result.plate} />
              <Row label={bn ? "ইম্প্রেশন" : "Impression"} sub={`${(result.billedImpressions / 1000).toFixed(1)}k × ৳${machine.per1000Impression}`} value={result.impression} />
              <Row label={bn ? "কাটিং" : "Cutting"} value={result.cutting} />
              {result.carrying > 0 && <Row label={bn ? "ক্যারিং" : "Carrying"} value={result.carrying} />}
              <Row label={bn ? "সাবটোটাল" : "Subtotal"} value={result.subtotal} bold />
              <Row label={bn ? `প্রফিট ${profitPct}%` : `Profit ${profitPct}%`} value={result.profit} muted />
              {result.vat > 0 && <Row label={bn ? "ভ্যাট" : "VAT"} value={result.vat} muted />}
            </div>
            <div className="grid grid-cols-2 gap-3 mt-3">
              <div className="rounded-lg border border-primary/40 bg-primary/5 p-4">
                <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{bn ? "মোট" : "Grand total"}</p>
                <p className="mt-1 font-display text-2xl font-bold text-primary">৳ {Math.round(result.grandTotal).toLocaleString()}</p>
              </div>
              <div className="rounded-lg border border-border bg-surface-2 p-4">
                <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{bn ? "প্রতি পিস" : "Per piece"}</p>
                <p className="mt-1 font-display text-2xl font-bold">৳ {result.perPiece.toFixed(2)}</p>
              </div>
            </div>
          </div>

          {/* Qty compare */}
          <div className="rounded-xl border border-border bg-surface/60 p-5">
            <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-3">
              {bn ? "কত পিস নিলে কত সস্তা" : "Economy of scale"}
            </p>
            <div className="rounded-lg border border-border overflow-hidden text-sm">
              <div className="grid grid-cols-3 gap-2 px-3 py-2 bg-muted/40 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                <span>{bn ? "পিস" : "Qty"}</span>
                <span className="text-right">{bn ? "প্রতি পিস" : "Per piece"}</span>
                <span className="text-right">{bn ? "মোট" : "Grand total"}</span>
              </div>
              {qtyCompare.map((q) => (
                <div
                  key={q.qty}
                  className={cn(
                    "grid grid-cols-3 gap-2 px-3 py-2 border-t border-border/40 text-sm",
                    q.qty === qty && "bg-primary/5 font-semibold",
                  )}
                >
                  <span>{q.qty.toLocaleString()}</span>
                  <span className="text-right font-mono tabular-nums">৳ {q.perPiece.toFixed(2)}</span>
                  <span className="text-right font-mono tabular-nums">৳ {Math.round(q.grand).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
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

function Stat({ label, value, sub, primary, accent }: { label: string; value: string; sub?: string; primary?: boolean; accent?: boolean }) {
  return (
    <div className={cn(
      "rounded-lg border p-3.5",
      primary && "border-primary/40 bg-primary/5",
      accent && "border-accent/40 bg-accent/5",
      !primary && !accent && "border-border bg-surface-2",
    )}>
      <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={cn("mt-1 font-display text-lg font-bold tracking-tight", primary && "text-primary", accent && "text-accent")}>{value}</p>
      {sub && <p className="mt-0.5 text-[11px] text-muted-foreground">{sub}</p>}
    </div>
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
      <span className="font-mono tabular-nums">৳ {Math.round(value).toLocaleString()}</span>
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

/** Visual: shows how plate layout differs between Sheetwise and Work & Turn. */
function MirrorVisual({ mode, ppside, bn }: { mode: B2BMode; ppside: number; bn: boolean }) {
  // Choose grid: roughly square-ish
  const cols = Math.max(1, Math.min(4, Math.ceil(Math.sqrt(ppside))));
  const rows = Math.max(1, Math.ceil(ppside / cols));
  const cellW = 56, cellH = 36, gap = 4;
  const W = cols * cellW + (cols - 1) * gap + 16;
  const H = rows * cellH + (rows - 1) * gap + 16;

  const labels = (() => {
    const out: { txt: string; isFront: boolean }[] = [];
    if (mode === "sheetwise") {
      // Front plate: all F; Back plate (right) all B — we show both side-by-side
      for (let i = 0; i < ppside; i++) out.push({ txt: "F", isFront: true });
    } else {
      // W&T: half F, half B (alternating rows for clarity)
      for (let i = 0; i < ppside; i++) {
        const isFront = i % 2 === 0;
        out.push({ txt: isFront ? "F" : "B'", isFront });
      }
    }
    return out;
  })();

  const renderPlate = (title: string, items: { txt: string; isFront: boolean }[]) => (
    <div className="flex flex-col items-center gap-1.5">
      <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{title}</span>
      <svg width={W} height={H} className="rounded bg-muted/30">
        {items.map((it, i) => {
          const r = Math.floor(i / cols), c = i % cols;
          const x = 8 + c * (cellW + gap);
          const y = 8 + r * (cellH + gap);
          return (
            <g key={i}>
              <rect
                x={x} y={y} width={cellW} height={cellH}
                fill={it.isFront ? "hsl(var(--primary) / 0.7)" : "hsl(var(--accent) / 0.7)"}
                stroke="hsl(var(--background))" strokeWidth={1}
              />
              <text x={x + cellW / 2} y={y + cellH / 2 + 4} textAnchor="middle" fontSize={13} fontWeight="bold" fill="white" fontFamily="monospace">
                {it.txt}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );

  if (mode === "sheetwise") {
    const back = labels.map((l) => ({ ...l, txt: "B", isFront: false }));
    return (
      <div className="flex flex-wrap items-center gap-6">
        {renderPlate(bn ? "ফ্রন্ট প্লেট" : "Front plate", labels)}
        {renderPlate(bn ? "ব্যাক প্লেট" : "Back plate", back)}
        <p className="text-xs text-muted-foreground max-w-xs">
          {bn ? "২টি আলাদা প্লেট — শিট দু'বার মেশিনে যাবে, ভিন্ন প্লেট দিয়ে।" : "2 separate plates — sheet passes twice, once per plate."}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-6">
      {renderPlate(bn ? "একই প্লেট (F + B মিশ্র)" : "Same plate (F + B mixed)", labels)}
      <div className="flex flex-col items-center gap-1">
        <RotateCw className="h-6 w-6 text-piece" />
        <span className="text-[10px] font-mono text-piece">{mode === "work-and-turn" ? "TURN" : "TUMBLE"}</span>
      </div>
      {renderPlate(bn ? "শিট ঘুরিয়ে দ্বিতীয় পাস" : "Sheet flipped, 2nd pass", labels)}
      <p className="text-xs text-muted-foreground max-w-xs">
        {bn
          ? "একটাই প্লেট — শিট ঘুরিয়ে আবার ছাপা, কেটে দিলে F+B মিলে যায়। প্লেট ৫০% বাঁচে।"
          : "Single plate — flip the sheet, run again. After cutting, F+B align. 50% plate savings."}
      </p>
    </div>
  );
}
