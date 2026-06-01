// Unified Combo Plate — single simple page that replaces /tray + old /combo.
// Three steps: 1) Add jobs  2) Pick paper  3) See plate layout + per-product cost.
// Phase B: Advanced drawer, QuoteCard grid, Operator mode, WhatsApp export, Brain→Combo handoff.

import { useEffect, useMemo, useState } from "react";
import { Layers, Trash2, Send } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { calcCombo, JOB_COLORS, type ComboJob } from "@/lib/combo";
import { loadRates, PAPER_LABEL, type PaperKey } from "@/lib/brain/rates";
import { allocateCombo, type AllocJobMeta } from "@/lib/tray/allocate";
import { usePapers } from "@/lib/tray/storage";
import { ComboDiagram } from "@/components/combo/ComboDiagram";
import { JobBreakdown } from "@/components/combo/JobBreakdown";
import { PressOperatorView } from "@/components/combo/PressOperatorView";
import { QuoteCard } from "@/components/combo/QuoteCard";
import { AdvancedDrawer, defaultAdvanced, type AdvancedSettings } from "@/components/combo/AdvancedDrawer";
import PerProductCostTable from "@/components/tray/PerProductCostTable";
import JobInputList, { type CJob } from "@/components/combo/JobInputList";
import { buildComboWhatsAppText, openWhatsApp } from "@/lib/combo/whatsappExport";

const STORAGE_KEY = "pf.combo.jobs";
const STORAGE_PAPER = "pf.combo.paper";
const STORAGE_SHEET = "pf.combo.sheetId";
const STORAGE_ADV = "pf.combo.advanced";
const HANDOFF_KEY = "pf.combo.handoff";
const LEGACY_TRAY_KEY = "pf.tray";

const MM_PER_IN = 25.4;

function loadJobs(): CJob[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr as CJob[];
  } catch {
    return [];
  }
}

function loadAdvanced(): AdvancedSettings {
  if (typeof window === "undefined") return defaultAdvanced;
  try {
    const raw = localStorage.getItem(STORAGE_ADV);
    if (!raw) return defaultAdvanced;
    return { ...defaultAdvanced, ...JSON.parse(raw) };
  } catch {
    return defaultAdvanced;
  }
}

const tk = (n: number) => `৳${Math.round(n).toLocaleString("en-US")}`;

export default function Combo() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const rates = useMemo(() => loadRates(), []);
  const { papers } = usePapers();

  const [jobs, setJobs] = useState<CJob[]>(() => loadJobs());
  const [paperKey, setPaperKey] = useState<PaperKey>(
    () => (localStorage.getItem(STORAGE_PAPER) as PaperKey) || "art-100"
  );
  const [paperId, setPaperId] = useState<string>(
    () => localStorage.getItem(STORAGE_SHEET) || papers[0]?.id || "20x30"
  );
  const [advanced, setAdvanced] = useState<AdvancedSettings>(() => loadAdvanced());
  const [legacyTrayCount, setLegacyTrayCount] = useState<number>(0);

  // Persist
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs)); } catch {}
  }, [jobs]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_PAPER, paperKey); } catch {}
  }, [paperKey]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_SHEET, paperId); } catch {}
  }, [paperId]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_ADV, JSON.stringify(advanced)); } catch {}
  }, [advanced]);

  // ----- Brain → Combo handoff & legacy tray detection -----
  useEffect(() => {
    // Handoff pickup
    try {
      const raw = localStorage.getItem(HANDOFF_KEY);
      if (raw) {
        const incoming = JSON.parse(raw);
        const arr: any[] = Array.isArray(incoming) ? incoming : [incoming];
        const newJobs = arr.map((j, i) => mapHandoffToCJob(j, jobs.length + i));
        if (newJobs.length > 0) {
          setJobs((prev) => [...prev, ...newJobs]);
          if (j_paperOf(arr[0])) setPaperKey(j_paperOf(arr[0]) as PaperKey);
          toast.success(
            bn
              ? `${newJobs.length} টি জব Brain থেকে যোগ হলো`
              : `Added ${newJobs.length} job(s) from Brain`
          );
        }
        localStorage.removeItem(HANDOFF_KEY);
      }
    } catch {}

    // Legacy tray detection (one-time migration banner)
    try {
      const raw = localStorage.getItem(LEGACY_TRAY_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr) && arr.length > 0) setLegacyTrayCount(arr.length);
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const importLegacyTray = () => {
    try {
      const raw = localStorage.getItem(LEGACY_TRAY_KEY);
      if (!raw) return;
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return;
      const newJobs = arr.map((j: any, i: number) => mapHandoffToCJob(j, jobs.length + i));
      setJobs((prev) => [...prev, ...newJobs]);
      localStorage.removeItem(LEGACY_TRAY_KEY);
      setLegacyTrayCount(0);
      toast.success(bn ? `${newJobs.length} টি পুরোনো জব লোড হলো` : `Loaded ${newJobs.length} saved jobs`);
    } catch {}
  };

  const sheet = papers.find((p) => p.id === paperId) ?? papers[0];
  const gripperIn = advanced.gripperMm / MM_PER_IN;
  const kerfIn = advanced.kerfMm / MM_PER_IN;
  const bleedIn = advanced.bleedMm / MM_PER_IN;

  // Apply advanced overrides to rates
  const effectiveRates = useMemo(() => {
    const r = { ...rates };
    if (advanced.plateCostOverride && advanced.plateCostOverride > 0) {
      r.plate = { ...r.plate, large: advanced.plateCostOverride };
    }
    if (advanced.impressionRateOverride && advanced.impressionRateOverride > 0) {
      r.impression = { ...r.impression, big: advanced.impressionRateOverride };
    }
    return r;
  }, [rates, advanced.plateCostOverride, advanced.impressionRateOverride]);

  const result = useMemo(() => {
    if (!sheet || jobs.length === 0) return null;
    const cjobs: ComboJob[] = jobs.map((j) => ({
      id: j.id,
      name: j.name,
      pieceW: j.pieceW,
      pieceH: j.pieceH,
      qty: j.qty,
      bleed: bleedIn,
      rotate: advanced.rotateAllowed && j.rotate,
      grain: j.grain ?? "free",
      color: j.color,
    }));
    return calcCombo(
      {
        sheetW: sheet.w,
        sheetH: sheet.h,
        gripper: gripperIn,
        kerf: kerfIn,
        jobs: cjobs,
        stocks: [{ id: sheet.id, w: sheet.w, h: sheet.h, label: sheet.label }],
      },
      effectiveRates,
      paperKey
    );
  }, [jobs, sheet?.id, sheet?.w, sheet?.h, sheet?.label, effectiveRates, paperKey, gripperIn, kerfIn, bleedIn, advanced.rotateAllowed]);

  const allocation = useMemo(() => {
    if (!result || jobs.length === 0 || result.unfitted.length > 0) return null;
    const metaByJob: Record<string, AllocJobMeta> = {};
    for (const j of jobs) {
      metaByJob[j.id] = {
        jobId: j.id,
        colors: j.meta.colors,
        sides: j.meta.sides,
        finishing: j.meta.finishing,
      };
    }
    return allocateCombo({
      result,
      rates: effectiveRates,
      paper: paperKey,
      gripper: gripperIn,
      jobsMeta: metaByJob,
    });
  }, [result, jobs, effectiveRates, paperKey, gripperIn]);

  const handleAddSuggestion = (s: { name: string; pieceW: number; pieceH: number; qty: number }) => {
    setJobs((prev) => [
      ...prev,
      {
        id: `op-${Date.now()}`,
        name: s.name,
        pieceW: s.pieceW,
        pieceH: s.pieceH,
        qty: s.qty,
        bleed: bleedIn,
        rotate: true,
        grain: "free",
        color: JOB_COLORS[prev.length % JOB_COLORS.length],
        meta: { colors: "4/4", sides: "both" },
      },
    ]);
    toast.success(bn ? `"${s.name}" যোগ হলো` : `Added "${s.name}"`);
  };

  const handleWhatsApp = () => {
    if (!result) return;
    const text = buildComboWhatsAppText({ result, paperKey, bn });
    openWhatsApp(text);
  };

  return (
    <div className={cn("container py-6 md:py-8 max-w-[1200px]", bn && "font-bn")}>
      {/* Title */}
      <header className="mb-6 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-xl md:text-2xl font-bold tracking-tight">
              {bn ? "কম্বো প্লেট" : "Combo Plate"}
            </h1>
            <p className="text-xs md:text-sm text-muted-foreground">
              {bn
                ? "একটাই কাগজে অনেক জব — কে কত খরচ বহন করে দেখুন"
                : "Many jobs on one plate — see who pays what"}
            </p>
          </div>
        </div>
        {jobs.length > 0 && (
          <button
            onClick={() => {
              if (confirm(bn ? "সব জব মুছে দিতে চান?" : "Clear all jobs?")) setJobs([]);
            }}
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive transition"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {bn ? "সব মুছুন" : "Clear all"}
          </button>
        )}
      </header>

      {/* Legacy tray migration banner */}
      {legacyTrayCount > 0 && (
        <div className="mb-4 rounded-xl border border-accent/40 bg-accent/5 px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
          <span className="text-xs">
            {bn
              ? `পুরোনো Pending Tray এ ${legacyTrayCount} টি জব আছে।`
              : `${legacyTrayCount} job(s) found in old Pending Tray.`}
          </span>
          <button
            onClick={importLegacyTray}
            className="rounded-md bg-accent text-accent-foreground px-3 py-1.5 text-xs font-semibold hover:opacity-90 transition"
          >
            {bn ? "এখানে যোগ করুন" : "Load into Combo"}
          </button>
        </div>
      )}

      <div className="space-y-5">
        {/* ===== STEP 1 — Jobs ===== */}
        <section className="rounded-2xl border-2 border-border bg-surface/50 p-4 md:p-5">
          <StepHeader n={1} title={bn ? "জব যোগ করো" : "Add jobs"} bn={bn} />
          <JobInputList jobs={jobs} setJobs={setJobs} bn={bn} />
        </section>

        {/* ===== STEP 2 — Paper & sheet ===== */}
        <section className="rounded-2xl border-2 border-border bg-surface/50 p-4 md:p-5">
          <StepHeader n={2} title={bn ? "কাগজ ও প্লেট" : "Paper & plate"} bn={bn} />
          <div className="flex flex-wrap items-end gap-3">
            <label className="block">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {bn ? "কাগজের ধরন" : "Paper type"}
              </span>
              <select
                value={paperKey}
                onChange={(e) => setPaperKey(e.target.value as PaperKey)}
                className="mt-1 block rounded-md border border-border bg-background px-3 py-2 text-sm min-w-[200px]"
              >
                {(Object.keys(PAPER_LABEL) as PaperKey[]).map((k) => (
                  <option key={k} value={k}>
                    {PAPER_LABEL[k][bn ? "bn" : "en"]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {bn ? "শিট সাইজ" : "Sheet size"}
              </span>
              <select
                value={paperId}
                onChange={(e) => setPaperId(e.target.value)}
                className="mt-1 block rounded-md border border-border bg-background px-3 py-2 text-sm min-w-[180px]"
              >
                {papers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        {/* Advanced drawer */}
        <AdvancedDrawer value={advanced} onChange={setAdvanced} bn={bn} />

        {/* ===== STEP 3 — Result ===== */}
        <section className="rounded-2xl border-2 border-primary/30 bg-primary/[0.03] p-4 md:p-5">
          <div className="flex items-start justify-between gap-3 flex-wrap mb-3">
            <StepHeader n={3} title={bn ? "ফলাফল" : "Result"} bn={bn} accent />
            {result && result.unfitted.length === 0 && (
              <button
                onClick={handleWhatsApp}
                className="inline-flex items-center gap-1.5 rounded-lg bg-success/90 hover:bg-success px-3 py-1.5 text-xs font-semibold text-success-foreground transition shadow"
              >
                <Send className="h-3.5 w-3.5" />
                {bn ? "WhatsApp এ পাঠান" : "Send via WhatsApp"}
              </button>
            )}
          </div>

          {!result ? (
            <EmptyResult bn={bn} />
          ) : result.unfitted.length > 0 ? (
            <UnfittedNotice unfitted={result.unfitted} bn={bn} />
          ) : (
            <div className="space-y-4">
              {/* Top: plate layout + summary */}
              <div className="grid lg:grid-cols-[1fr_280px] gap-4 items-start">
                <div className="rounded-xl border border-border bg-background p-3">
                  <ComboDiagram
                    sheetW={result.chosenStock.w}
                    sheetH={result.chosenStock.h}
                    gripper={gripperIn}
                    perJob={result.perJob}
                    bn={bn}
                  />
                </div>

                <div className="rounded-xl border border-border bg-background p-4 space-y-3">
                  <SummaryRow
                    label={bn ? "মোট শিট" : "Total sheets"}
                    value={result.totalSheets.toLocaleString()}
                  />
                  <SummaryRow
                    label={bn ? "প্লেট ব্যবহার" : "Utilization"}
                    value={`${result.utilizationPct.toFixed(1)}%`}
                    tone="success"
                  />
                  <SummaryRow
                    label={bn ? "অপচয়" : "Waste"}
                    value={`${result.wastePct.toFixed(1)}%`}
                    tone={result.wastePct > 25 ? "warn" : undefined}
                  />
                  {result.totalRunCost ? (
                    <div className="border-t border-border pt-2 mt-2">
                      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        {bn ? "মোট রান খরচ" : "Total run cost"}
                      </div>
                      <div className="text-lg font-display font-bold text-primary tabular-nums">
                        {tk(result.totalRunCost)}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>

              {/* Per-product cost (Tray-style) */}
              {allocation && (
                <PerProductCostTable allocation={allocation} bn={bn} />
              )}

              {/* QuoteCards — per-customer */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                  {bn ? "প্রতি কাস্টমারের কোটেশন" : "Per-customer quote"}
                </h3>
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {result.perJob.map((pj) => (
                    <QuoteCard key={pj.job.id} pj={pj} result={result} bn={bn} />
                  ))}
                </div>
              </div>

              {/* Per-job breakdown cards (Combo-style) */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                  {bn ? "প্রতি জবের বিবরণ" : "Per-job breakdown"}
                </h3>
                <JobBreakdown result={result} bn={bn} />
              </div>

              {/* Press operator suggestions */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                  🎯 {bn ? "প্রেস অপারেটর সাজেশন" : "Press operator suggestions"}
                </h3>
                <PressOperatorView
                  result={result}
                  gripper={gripperIn}
                  kerf={kerfIn}
                  bn={bn}
                  onAddSuggestion={handleAddSuggestion}
                />
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

// ----- helpers -----

// Map a Brain handoff payload to CJob (Brain uses mm + paper key).
function mapHandoffToCJob(j: any, idx: number): CJob {
  const inMm = !!j && (j.pieceW > 30 || j.pieceH > 30); // brain stores mm typically
  const pw = inMm ? Number(j.pieceW) / MM_PER_IN : Number(j.pieceW);
  const ph = inMm ? Number(j.pieceH) / MM_PER_IN : Number(j.pieceH);
  const colors = (j?.colors || "4/4") as any;
  const sides = (j?.sides || "both") as any;
  return {
    id: j?.id || `handoff-${Date.now()}-${idx}`,
    name: j?.name || `Job ${idx + 1}`,
    pieceW: pw > 0 ? pw : 3.5,
    pieceH: ph > 0 ? ph : 2,
    qty: Math.max(1, Number(j?.qty) || 1000),
    bleed: 0.125,
    rotate: j?.rotate !== false,
    grain: "free",
    color: JOB_COLORS[idx % JOB_COLORS.length],
    meta: { colors, sides },
  };
}

function j_paperOf(j: any): string | null {
  return j && typeof j.paper === "string" ? j.paper : null;
}

function StepHeader({
  n,
  title,
  bn,
  accent,
}: {
  n: number;
  title: string;
  bn?: boolean;
  accent?: boolean;
}) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <span
        className={cn(
          "grid h-6 w-6 place-items-center rounded-full text-[11px] font-bold",
          accent
            ? "bg-primary text-primary-foreground"
            : "bg-primary/15 text-primary"
        )}
      >
        {n}
      </span>
      <h2 className="text-sm font-semibold uppercase tracking-wider text-foreground">
        {title}
      </h2>
    </div>
  );
}

function SummaryRow({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "success" | "warn";
}) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <span className="text-[11px] text-muted-foreground uppercase tracking-wider">
        {label}
      </span>
      <span
        className={cn(
          "text-sm font-bold tabular-nums",
          tone === "success" && "text-success",
          tone === "warn" && "text-warning"
        )}
      >
        {value}
      </span>
    </div>
  );
}

function EmptyResult({ bn }: { bn: boolean }) {
  return (
    <div className="py-10 text-center">
      <p className="text-sm text-muted-foreground">
        {bn
          ? "প্রথমে কিছু জব যোগ করুন — ফলাফল এখানে দেখা যাবে"
          : "Add jobs above to see the layout and cost here"}
      </p>
    </div>
  );
}

function UnfittedNotice({
  unfitted,
  bn,
}: {
  unfitted: { jobId: string; jobName: string; reason: string }[];
  bn: boolean;
}) {
  return (
    <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 space-y-1">
      <p className="text-xs font-semibold text-destructive">
        {bn ? "কিছু জব এই শিটে আঁটছে না:" : "Some jobs don't fit on this sheet:"}
      </p>
      <ul className="text-xs text-muted-foreground space-y-0.5">
        {unfitted.map((u) => (
          <li key={u.jobId}>
            • <span className="font-semibold">{u.jobName}</span> — {u.reason}
          </li>
        ))}
      </ul>
      <p className="text-[10px] text-muted-foreground mt-1.5">
        {bn
          ? "বড় শিট বেছে নিন অথবা সেই জবের সাইজ একটু কমান।"
          : "Try a larger sheet or reduce that job's size."}
      </p>
    </div>
  );
}
