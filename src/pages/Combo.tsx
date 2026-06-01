// Unified Combo Plate — single simple page that replaces /tray + old /combo.
// Three steps: 1) Add jobs  2) Pick paper  3) See plate layout + per-product cost.
// All heavy lifting goes through calcCombo (engine) + allocateCombo (allocation).

import { useEffect, useMemo, useState } from "react";
import { Layers, Trash2, Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { calcCombo, type ComboJob } from "@/lib/combo";
import { loadRates, PAPER_LABEL, type PaperKey } from "@/lib/brain/rates";
import { allocateCombo, type AllocJobMeta } from "@/lib/tray/allocate";
import { usePapers } from "@/lib/tray/storage";
import { ComboDiagram } from "@/components/combo/ComboDiagram";
import { JobBreakdown } from "@/components/combo/JobBreakdown";
import PerProductCostTable from "@/components/tray/PerProductCostTable";
import JobInputList, { type CJob } from "@/components/combo/JobInputList";

const STORAGE_KEY = "pf.combo.jobs";
const STORAGE_PAPER = "pf.combo.paper";
const STORAGE_SHEET = "pf.combo.sheetId";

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

  // Persist
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs));
    } catch {}
  }, [jobs]);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PAPER, paperKey);
    } catch {}
  }, [paperKey]);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SHEET, paperId);
    } catch {}
  }, [paperId]);

  const sheet = papers.find((p) => p.id === paperId) ?? papers[0];
  const gripper = 0.5; // inches — standard

  const result = useMemo(() => {
    if (!sheet || jobs.length === 0) return null;
    const cjobs: ComboJob[] = jobs.map((j) => ({
      id: j.id,
      name: j.name,
      pieceW: j.pieceW,
      pieceH: j.pieceH,
      qty: j.qty,
      bleed: j.bleed,
      rotate: j.rotate,
      grain: j.grain ?? "free",
      color: j.color,
    }));
    return calcCombo(
      {
        sheetW: sheet.w,
        sheetH: sheet.h,
        gripper,
        jobs: cjobs,
        stocks: [{ id: sheet.id, w: sheet.w, h: sheet.h, label: sheet.label }],
      },
      rates,
      paperKey
    );
  }, [jobs, sheet?.id, sheet?.w, sheet?.h, sheet?.label, rates, paperKey]);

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
      rates,
      paper: paperKey,
      gripper,
      jobsMeta: metaByJob,
    });
  }, [result, jobs, rates, paperKey]);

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

        {/* ===== STEP 3 — Result ===== */}
        <section className="rounded-2xl border-2 border-primary/30 bg-primary/[0.03] p-4 md:p-5">
          <StepHeader n={3} title={bn ? "ফলাফল" : "Result"} bn={bn} accent />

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
                    gripper={gripper}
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

              {/* Per-job breakdown cards (Combo-style) */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                  {bn ? "প্রতি জবের বিবরণ" : "Per-job breakdown"}
                </h3>
                <JobBreakdown perJob={result.perJob} bn={bn} />
              </div>
            </div>
          )}
        </section>

        {/* Advanced placeholder for Phase B */}
        <div className="rounded-xl border border-dashed border-border bg-surface/30 px-4 py-3 text-center">
          <p className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" />
            {bn
              ? "অ্যাডভান্সড সেটিংস (gripper, kerf, অপারেটর মোড) পরবর্তী ফেজে আসছে"
              : "Advanced controls (gripper, kerf, operator mode) coming in Phase B"}
          </p>
        </div>
      </div>
    </div>
  );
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
