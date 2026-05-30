// Sun Press Tray — one-page drag-and-drop calculator.
// A press owner clicks/drags products onto the sheet and instantly sees
// sheets needed, savings %, total cost, and a friendly Bangla advice.

import { useMemo, useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { Plus, Minus, X, Move, ArrowRight, Sparkles, AlertTriangle, Check } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { calcCombo, JOB_COLORS, type ComboJob, type ComboResult } from "@/lib/combo";
import { compareCost, suggestLeftoverFills } from "@/lib/combo/suggest";
import { loadRates, PAPER_LABEL, type PaperKey } from "@/lib/brain/rates";
import { PRESETS } from "@/lib/combo/presets";
import { buildAdvice } from "@/lib/combo/advisor";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type TrayJob = ComboJob;

const PAPER_SIZES = [
  { id: "23x36", w: 23, h: 36, label: "23×36 (ডেমি)" },
  { id: "22x34", w: 22, h: 34, label: "22×34 (রয়াল)" },
  { id: "20x30", w: 20, h: 30, label: "20×30" },
  { id: "25x36", w: 25, h: 36, label: "25×36" },
];

export default function PressTray() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const rates = useMemo(() => loadRates(), []);

  const [sheetIdx, setSheetIdx] = useState(0);
  const [paperKey, setPaperKey] = useState<PaperKey>("art-card-300");
  const [jobs, setJobs] = useState<TrayJob[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const dragJobRef = useRef<string | null>(null);

  const sheet = PAPER_SIZES[sheetIdx];
  const gripper = 0.5;

  // ----- engine -----
  const result: ComboResult | null = useMemo(() => {
    if (jobs.length === 0) return null;
    return calcCombo({
      sheetW: sheet.w,
      sheetH: sheet.h,
      gripper,
      jobs,
      stocks: [{ id: sheet.id, w: sheet.w, h: sheet.h, label: sheet.label }],
    });
  }, [jobs, sheet.id, sheet.w, sheet.h, sheet.label]);

  const compare = useMemo(() => {
    if (!result || jobs.length === 0) return null;
    return compareCost({
      jobs,
      comboResult: result,
      rates,
      paper: paperKey,
      platesPerJob: 4,
      gripper,
    });
  }, [jobs, result, rates, paperKey]);

  const fills = useMemo(() => {
    if (!result) return [];
    // suggest filling with the other presets that aren't already on the sheet
    const candidates: ComboJob[] = PRESETS.filter((p) => !jobs.some((j) => j.id.startsWith(p.id))).map(
      (p) => ({
        id: `cand-${p.id}`,
        name: bn ? p.nameBn : p.nameEn,
        pieceW: p.pieceW,
        pieceH: p.pieceH,
        qty: p.defaultQty,
        bleed: 0.125,
        rotate: true,
        grain: "free",
        color: p.color,
      })
    );
    return suggestLeftoverFills(result, candidates, gripper, 0);
  }, [result, jobs, bn]);

  const advice = useMemo(
    () => buildAdvice({ jobs, result, fills, compare, bn }),
    [jobs, result, fills, compare, bn]
  );

  // ----- actions -----
  function addPreset(presetId: string) {
    const p = PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    const id = `${p.id}-${Date.now()}`;
    setJobs((prev) => [
      ...prev,
      {
        id,
        name: bn ? p.nameBn : p.nameEn,
        pieceW: p.pieceW,
        pieceH: p.pieceH,
        qty: p.defaultQty,
        bleed: 0.125,
        rotate: true,
        grain: "free",
        color: p.color || JOB_COLORS[prev.length % JOB_COLORS.length],
      },
    ]);
  }

  function removeJob(id: string) {
    setJobs((prev) => prev.filter((j) => j.id !== id));
  }

  function setQty(id: string, qty: number) {
    setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, qty: Math.max(1, qty) } : j)));
  }

  function addCustom(w: number, h: number, qty: number) {
    const id = `custom-${Date.now()}`;
    setJobs((prev) => [
      ...prev,
      {
        id,
        name: bn ? `কাস্টম ${w}×${h}` : `Custom ${w}×${h}`,
        pieceW: w,
        pieceH: h,
        qty,
        bleed: 0.125,
        rotate: true,
        grain: "free",
        color: JOB_COLORS[prev.length % JOB_COLORS.length],
      },
    ]);
  }

  return (
    <div className={cn("min-h-[calc(100dvh-4rem)]", bn && "font-bn")}>
      {/* Title bar */}
      <div className="border-b border-border bg-surface/40">
        <div className="container py-3 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h1 className="font-display text-lg md:text-xl font-bold tracking-tight">
              {bn ? "সান প্রেস ট্রে" : "Sun Press Tray"}
            </h1>
            <p className="text-[11px] md:text-xs text-muted-foreground">
              {bn
                ? "পণ্য বাছুন → কাগজে ছাড়ুন → হিসাব পান"
                : "Pick a product → drop on the sheet → see the cost"}
            </p>
          </div>
          {jobs.length > 0 && (
            <button
              onClick={() => setJobs([])}
              className="text-xs text-muted-foreground hover:text-destructive underline"
            >
              {bn ? "সব মুছুন" : "Clear all"}
            </button>
          )}
        </div>
      </div>

      <div className="container py-4 grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)_320px] gap-4">
        {/* ============ LEFT: Product Library ============ */}
        <aside className="space-y-2">
          <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">
            {bn ? "পণ্য বাছুন" : "Pick a product"}
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                onClick={() => addPreset(p.id)}
                draggable
                onDragStart={(e) => {
                  dragJobRef.current = p.id;
                  e.dataTransfer.effectAllowed = "copy";
                }}
                className="group flex items-center gap-2 rounded-lg border-2 border-border bg-surface p-2.5 text-left hover:border-primary hover:bg-primary/5 transition cursor-grab active:cursor-grabbing"
                style={{ borderLeftColor: p.color, borderLeftWidth: 4 }}
              >
                <span className="text-2xl shrink-0">{p.emoji}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold truncate">
                    {bn ? p.nameBn : p.nameEn}
                  </div>
                  <div className="text-[10px] text-muted-foreground font-mono">
                    {p.pieceW}×{p.pieceH}″
                  </div>
                </div>
                <Plus className="h-4 w-4 text-muted-foreground group-hover:text-primary shrink-0" />
              </button>
            ))}
            <CustomAdd onAdd={addCustom} bn={bn} />
          </div>
        </aside>

        {/* ============ CENTER: Sheet Canvas ============ */}
        <section className="space-y-3 min-w-0">
          {/* Sheet + paper picker */}
          <div className="flex flex-wrap gap-2 items-center text-sm">
            <label className="text-muted-foreground text-xs">{bn ? "কাগজ:" : "Paper size:"}</label>
            <select
              value={sheetIdx}
              onChange={(e) => setSheetIdx(Number(e.target.value))}
              className="rounded-md border border-border bg-surface px-2 py-1 text-sm"
            >
              {PAPER_SIZES.map((s, i) => (
                <option key={s.id} value={i}>{s.label}</option>
              ))}
            </select>

            <label className="text-muted-foreground text-xs ml-2">{bn ? "ধরন:" : "Type:"}</label>
            <select
              value={paperKey}
              onChange={(e) => setPaperKey(e.target.value as PaperKey)}
              className="rounded-md border border-border bg-surface px-2 py-1 text-sm"
            >
              {Object.entries(PAPER_LABEL).map(([k, v]) => (
                <option key={k} value={k}>{bn ? v.bn : v.en}</option>
              ))}
            </select>
          </div>

          {/* Drop zone canvas */}
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              if (dragJobRef.current) {
                addPreset(dragJobRef.current);
                dragJobRef.current = null;
              }
            }}
            className={cn(
              "relative rounded-xl border-2 border-dashed transition bg-surface/40",
              dragOver ? "border-primary bg-primary/10" : "border-border",
              jobs.length === 0 && "min-h-[280px] flex items-center justify-center"
            )}
          >
            {jobs.length === 0 ? (
              <div className="text-center px-6 py-12">
                <Move className="h-10 w-10 mx-auto mb-3 text-muted-foreground/60" />
                <p className="text-sm font-medium text-muted-foreground">
                  {bn ? "পণ্য টেনে এখানে ছাড়ুন" : "Drop a product here"}
                </p>
                <p className="text-xs text-muted-foreground/70 mt-1">
                  {bn ? "অথবা বাঁ পাশের কার্ডে ক্লিক করুন" : "Or click a card on the left"}
                </p>
              </div>
            ) : (
              <SheetPreview result={result} sheet={sheet} gripper={gripper} />
            )}
          </div>

          {/* Job chips with qty editor */}
          {jobs.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {bn ? "শিটে যা আছে" : "On the sheet"}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {jobs.map((j) => (
                  <div
                    key={j.id}
                    className="flex items-center gap-2 rounded-lg border border-border bg-surface p-2"
                    style={{ borderLeftColor: j.color, borderLeftWidth: 4 }}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{j.name}</div>
                      <div className="text-[10px] text-muted-foreground font-mono">
                        {j.pieceW}×{j.pieceH}″
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setQty(j.id, j.qty - 100)}
                        className="h-7 w-7 grid place-items-center rounded border border-border hover:bg-muted"
                        aria-label="decrease"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <Input
                        type="number"
                        value={j.qty}
                        onChange={(e) => setQty(j.id, Number(e.target.value))}
                        className="h-7 w-20 text-center text-sm px-1"
                      />
                      <button
                        onClick={() => setQty(j.id, j.qty + 100)}
                        className="h-7 w-7 grid place-items-center rounded border border-border hover:bg-muted"
                        aria-label="increase"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <button
                      onClick={() => removeJob(j.id)}
                      className="h-7 w-7 grid place-items-center rounded text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      aria-label="remove"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Cutting instructions */}
          {result && result.cutSequence.cuts.length > 0 && (
            <details className="rounded-lg border border-border bg-surface/40 p-3">
              <summary className="text-sm font-semibold cursor-pointer">
                {bn ? "কাটিং নির্দেশনা" : "Cutting instructions"}{" "}
                <span className="text-xs text-muted-foreground font-normal">
                  ({result.cutSequence.cuts.length} {bn ? "টি কাট" : "cuts"})
                </span>
              </summary>
              <ol className="mt-3 space-y-1 text-sm">
                {result.cutSequence.cuts.map((c) => (
                  <li key={c.step} className="flex gap-2">
                    <span className="font-mono text-xs text-primary w-6 shrink-0">{c.step}.</span>
                    <span>
                      {c.axis === "horizontal"
                        ? (bn ? `উপর থেকে ${c.position.toFixed(1)}″ এ আড়াআড়ি কাটুন` : `Horizontal cut at ${c.position.toFixed(1)}″ from top`)
                        : (bn ? `বাঁ থেকে ${c.position.toFixed(1)}″ এ লম্বালম্বি কাটুন` : `Vertical cut at ${c.position.toFixed(1)}″ from left`)}
                      {c.label && <span className="text-muted-foreground text-xs ml-1">— {c.label}</span>}
                    </span>
                  </li>
                ))}
              </ol>
            </details>
          )}
        </section>

        {/* ============ RIGHT: Verdict Panel ============ */}
        <aside className="space-y-3">
          <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">
            {bn ? "হিসাব" : "Result"}
          </h2>

          {/* Big numbers */}
          <div className="space-y-2">
            <StatRow
              icon="📄"
              label={bn ? "শিট লাগবে" : "Sheets needed"}
              value={result ? `${result.totalSheets}` : "—"}
              suffix={bn ? "টা" : ""}
            />
            <StatRow
              icon="✂️"
              label={bn ? "কাগজ ব্যবহার" : "Paper usage"}
              value={result ? `${result.utilizationPct.toFixed(0)}%` : "—"}
              tone={result && result.utilizationPct >= 75 ? "good" : "warn"}
            />
            <StatRow
              icon="💰"
              label={bn ? "সাশ্রয়" : "Saved"}
              value={compare ? `${Math.max(0, compare.savingsPct).toFixed(0)}%` : "—"}
              tone="good"
              hint={
                compare
                  ? bn
                    ? `আলাদা ছাপলে ${compare.separate.totalSheets} শিট লাগত`
                    : `Separately would need ${compare.separate.totalSheets} sheets`
                  : undefined
              }
            />
            <StatRow
              icon="💵"
              label={bn ? "মোট খরচ" : "Total cost"}
              value={compare ? `৳${Math.round(compare.combo.total).toLocaleString()}` : "—"}
              big
            />
          </div>

          {/* Advice box */}
          <div
            className={cn(
              "rounded-xl border-2 p-3",
              advice.tone === "good" && "border-success/40 bg-success/5",
              advice.tone === "info" && "border-primary/40 bg-primary/5",
              advice.tone === "warn" && "border-warning/40 bg-warning/5",
              advice.tone === "error" && "border-destructive/40 bg-destructive/5"
            )}
          >
            <div className="flex items-center gap-2 mb-1.5">
              {advice.tone === "good" && <Check className="h-4 w-4 text-success" />}
              {advice.tone === "info" && <Sparkles className="h-4 w-4 text-primary" />}
              {(advice.tone === "warn" || advice.tone === "error") && (
                <AlertTriangle className={cn("h-4 w-4", advice.tone === "warn" ? "text-warning" : "text-destructive")} />
              )}
              <h3 className="font-semibold text-sm">{advice.title}</h3>
            </div>
            <p className="text-sm leading-relaxed text-foreground/80">{advice.body}</p>
          </div>

          {/* Quick fill suggestions */}
          {fills.length > 0 && fills[0].fitsPerSheet >= 1 && (
            <div className="rounded-lg border border-border bg-surface/40 p-3">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                {bn ? "খালি জায়গা ভরুন" : "Fill empty space"}
              </h3>
              <div className="space-y-1.5">
                {fills.slice(0, 3).map((f) => (
                  <button
                    key={f.job.id}
                    onClick={() => {
                      const presetId = f.job.id.replace("cand-", "");
                      addPreset(presetId);
                    }}
                    className="w-full flex items-center justify-between gap-2 text-sm rounded-md border border-border bg-background hover:bg-primary/5 hover:border-primary px-2.5 py-1.5 transition"
                  >
                    <span className="truncate">+ {f.job.name}</span>
                    <span className="text-xs text-muted-foreground font-mono shrink-0">
                      ~{f.fitsPerSheet}/{bn ? "শিট" : "sheet"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {compare && jobs.length > 0 && (
            <Link
              to="/quotation"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground px-4 py-2.5 text-sm font-semibold hover:bg-primary/90 transition"
            >
              {bn ? "কোটেশন বানান" : "Build quotation"}
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </aside>
      </div>
    </div>
  );
}

// ============ Sub-components ============

function StatRow({
  icon, label, value, suffix, tone, big, hint,
}: {
  icon: string; label: string; value: string; suffix?: string;
  tone?: "good" | "warn"; big?: boolean; hint?: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-surface p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground flex items-center gap-1.5">
          <span className="text-base">{icon}</span>{label}
        </span>
        <span
          className={cn(
            "font-display font-bold tabular-nums",
            big ? "text-xl" : "text-lg",
            tone === "good" && "text-success",
            tone === "warn" && "text-warning"
          )}
        >
          {value}{suffix && <span className="text-xs font-normal ml-1 text-muted-foreground">{suffix}</span>}
        </span>
      </div>
      {hint && <p className="text-[10px] text-muted-foreground mt-1">{hint}</p>}
    </div>
  );
}

function SheetPreview({
  result, sheet, gripper,
}: {
  result: ComboResult | null;
  sheet: { w: number; h: number };
  gripper: number;
}) {
  if (!result || !result.sheets[0]) {
    return <div className="p-8 text-center text-sm text-muted-foreground">...</div>;
  }
  const firstSheet = result.sheets[0];
  const W = sheet.w;
  const H = sheet.h;
  // Render to fit a viewport ~ max 420px tall
  const maxH = 420;
  const maxW = 600;
  const scale = Math.min(maxW / W, maxH / H);
  const vw = W * scale;
  const vh = H * scale;

  return (
    <div className="p-4 flex flex-col items-center gap-2">
      <svg width={vw} height={vh} className="rounded shadow-sm bg-white border border-border">
        {/* gripper edge */}
        <rect x={0} y={0} width={vw} height={gripper * scale} fill="#fef3c7" stroke="#f59e0b" strokeWidth={0.5} />
        <text x={vw / 2} y={gripper * scale * 0.7} textAnchor="middle" fontSize={9} fill="#92400e">
          gripper
        </text>
        {/* placements */}
        {firstSheet.placements.map((p, i) => {
          const job = result.perJob.find((pj) => pj.job.id === p.jobId);
          const color = job?.job.color ?? "#7c3aed";
          return (
            <g key={i}>
              <rect
                x={p.x * scale}
                y={p.y * scale}
                width={p.w * scale}
                height={p.h * scale}
                fill={color}
                fillOpacity={0.25}
                stroke={color}
                strokeWidth={0.6}
              />
            </g>
          );
        })}
      </svg>
      <p className="text-[10px] text-muted-foreground font-mono">
        {W}″ × {H}″ · sheet 1 of {result.totalSheets}
      </p>
    </div>
  );
}

function CustomAdd({ onAdd, bn }: { onAdd: (w: number, h: number, qty: number) => void; bn: boolean }) {
  const [open, setOpen] = useState(false);
  const [w, setW] = useState(4);
  const [h, setH] = useState(6);
  const [q, setQ] = useState(500);
  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="rounded-lg border-2 border-dashed border-border bg-surface p-2.5 text-sm font-medium text-muted-foreground hover:border-primary hover:text-primary transition flex items-center justify-center gap-1.5"
      >
        <Plus className="h-4 w-4" />
        {bn ? "কাস্টম সাইজ" : "Custom size"}
      </button>
    );
  }
  return (
    <div className="rounded-lg border-2 border-primary bg-primary/5 p-2.5 space-y-2">
      <div className="text-xs font-semibold">{bn ? "কাস্টম সাইজ" : "Custom size"}</div>
      <div className="grid grid-cols-3 gap-1">
        <Input type="number" value={w} onChange={(e) => setW(Number(e.target.value))} className="h-8 text-xs" placeholder="W" />
        <Input type="number" value={h} onChange={(e) => setH(Number(e.target.value))} className="h-8 text-xs" placeholder="H" />
        <Input type="number" value={q} onChange={(e) => setQ(Number(e.target.value))} className="h-8 text-xs" placeholder="Qty" />
      </div>
      <div className="flex gap-1">
        <button
          onClick={() => { onAdd(w, h, q); setOpen(false); }}
          className="flex-1 rounded bg-primary text-primary-foreground text-xs font-semibold py-1.5"
        >
          {bn ? "যোগ করুন" : "Add"}
        </button>
        <button
          onClick={() => setOpen(false)}
          className="rounded border border-border px-2 py-1.5 text-xs"
        >
          {bn ? "বাদ" : "Cancel"}
        </button>
      </div>
    </div>
  );
}
