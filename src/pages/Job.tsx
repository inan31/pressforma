// /job — unified Layout-First hub (Stage 2 + 3).
// Replaces /tray, /combo, and (eventually) /brain + /calculator + /plan + /advisor.
//
// Mode: "একক জব" (single) or "একাধিক জব" (multi).
// Step 1: জব (jobs)  →  Step 2: কাগজ (paper + sheet)  →  Step 3: লেআউট (layout).
// Cost reveal is intentionally LOCKED — unlocks in Stage 6.

import { useEffect, useMemo, useRef, useState } from "react";
import { Layers, Lock, Save, FolderOpen, X as XIcon } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { JOB_COLORS, type ComboJob } from "@/lib/combo";
import { PAPER_LABEL, type PaperKey } from "@/lib/brain/rates";
import { ComboDiagram } from "@/components/combo/ComboDiagram";
import {
  AdvancedDrawer,
  defaultAdvanced,
  type AdvancedSettings,
} from "@/components/combo/AdvancedDrawer";
import JobInputList, { type CJob } from "@/components/combo/JobInputList";
import ModeToggle, { type JobMode } from "@/components/job/ModeToggle";
import SingleJobForm, { type SingleJob } from "@/components/job/SingleJobForm";
import LayoutStats from "@/components/job/LayoutStats";
import VariantGrid from "@/components/job/VariantGrid";
import LayoutFinalButton from "@/components/job/LayoutFinalButton";
import SaveQuoteDialog from "@/components/job/SaveQuoteDialog";
import { buildVariants, type JobVariant } from "@/lib/job/variants";
import { calcJobCost, type JobFinishingMap } from "@/lib/job/cost";
import CostPanel from "@/components/job/CostPanel";
import { suggestForSingleJob } from "@/lib/job/singleSuggest";
import { useSettings } from "@/lib/settings/useSettings";
import { loadFinishingRates } from "@/lib/job/finishing";
import { loadQuote, saveQuote, updateQuote, type SavedQuote } from "@/lib/job/quoteStorage";
import { buildQuotePdf, downloadQuotePdf, nextQuoteNumber, safeFilename } from "@/lib/job/pdfQuote";
import StickyCostBar from "@/components/job/StickyCostBar";
import KeyboardHintBar from "@/components/job/KeyboardHintBar";
import MultiJobTrayInterface from "@/components/job/MultiJobTrayInterface";

const MM_PER_IN = 25.4;

const CUSTOM_SHEET_ID = "__custom__";

const STORAGE = {
  mode: "pf.job.mode",
  single: "pf.job.single",
  multi: "pf.combo.jobs",   // reuse Combo key for migration continuity
  paper: "pf.job.paper",
  sheet: "pf.job.sheet",
  customSheet: "pf.job.customSheet",
  adv: "pf.combo.advanced", // shared with Combo
};

type CustomSheet = { w: number; h: number; label: string };
const defaultCustomSheet = (): CustomSheet => ({ w: 23, h: 36, label: "" });


const defaultSingle = (): SingleJob => ({
  id: `vcard-${Date.now()}`,
  name: "Visiting Card",
  pieceW: 3.5,
  pieceH: 2,
  qty: 1000,
  bleed: 0.125,
  rotate: true,
  grain: "free",
  color: JOB_COLORS[0],
  meta: { colors: "4/4", sides: "both" },
});

function loadJSON<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function Job() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const { settings } = useSettings();
  const papers = settings.trayPapers;
  const rates = settings.rates;
  const defaultMarkup = settings.defaults?.markupPct ?? 30;

  const [mode, setMode] = useState<JobMode>(() =>
    (localStorage.getItem(STORAGE.mode) as JobMode) || "single",
  );
  const [single, setSingle] = useState<SingleJob>(() => loadJSON(STORAGE.single, defaultSingle()));
  const [multi, setMulti] = useState<CJob[]>(() => loadJSON<CJob[]>(STORAGE.multi, []));
  const [paperKey, setPaperKey] = useState<PaperKey>(
    () => (localStorage.getItem(STORAGE.paper) as PaperKey) || "art-card-300",
  );
  const [sheetId, setSheetId] = useState<string>(
    () => localStorage.getItem(STORAGE.sheet) || papers[0]?.id || "23x36",
  );
  const [customSheet, setCustomSheet] = useState<CustomSheet>(
    () => loadJSON(STORAGE.customSheet, defaultCustomSheet()),
  );

  const [advanced, setAdvanced] = useState<AdvancedSettings>(
    () => ({ ...defaultAdvanced, ...loadJSON(STORAGE.adv, {}) }),
  );
  const [selectedVariantId, setSelectedVariantId] = useState<string>("as-is");
  const [layoutFinal, setLayoutFinal] = useState<boolean>(false);
  const [costRevealed, setCostRevealed] = useState<boolean>(false);
  const [markupPct, setMarkupPct] = useState<number>(defaultMarkup);
  const costRef = useRef<HTMLElement | null>(null);

  // Stage 8 — finishing rates (read once from localStorage, refresh on focus)
  const [finishingRates, setFinishingRates] = useState(() => loadFinishingRates());
  useEffect(() => {
    const refresh = () => setFinishingRates(loadFinishingRates());
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  // Stage 9 — saved-quote editing context
  const [searchParams, setSearchParams] = useSearchParams();
  const editingQuoteId = searchParams.get("quoteId");
  const [editingQuote, setEditingQuote] = useState<SavedQuote | null>(null);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const loadedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!editingQuoteId || loadedRef.current === editingQuoteId) return;
    const q = loadQuote(editingQuoteId);
    if (!q) {
      toast.error(bn ? "কোটেশন পাওয়া যায়নি" : "Quote not found");
      setSearchParams({});
      return;
    }
    loadedRef.current = editingQuoteId;
    setEditingQuote(q);
    setMode(q.mode);
    if (q.mode === "single" && q.single) setSingle(q.single);
    if (q.mode === "multi" && q.multi) setMulti(q.multi);
    setPaperKey(q.paperKey);
    setSheetId(q.sheetId);
    setSelectedVariantId(q.variantId);
    setMarkupPct(q.markupPct);
    setLayoutFinal(true);
    setCostRevealed(true);
    toast.success(bn ? `${q.customerName} এর কোটেশন লোড হয়েছে` : `Loaded quote for ${q.customerName}`);
  }, [editingQuoteId, bn, setSearchParams]);

  // Auto-trigger PDF flag (consumed by effect after handleDownloadPdf is defined)
  const autoPdfRef = useRef(false);

  // ── persist
  useEffect(() => { try { localStorage.setItem(STORAGE.mode, mode); } catch {} }, [mode]);
  useEffect(() => { try { localStorage.setItem(STORAGE.single, JSON.stringify(single)); } catch {} }, [single]);
  useEffect(() => { try { localStorage.setItem(STORAGE.multi, JSON.stringify(multi)); } catch {} }, [multi]);
  useEffect(() => { try { localStorage.setItem(STORAGE.paper, paperKey); } catch {} }, [paperKey]);
  useEffect(() => { try { localStorage.setItem(STORAGE.sheet, sheetId); } catch {} }, [sheetId]);
  useEffect(() => { try { localStorage.setItem(STORAGE.customSheet, JSON.stringify(customSheet)); } catch {} }, [customSheet]);
  useEffect(() => { try { localStorage.setItem(STORAGE.adv, JSON.stringify(advanced)); } catch {} }, [advanced]);

  // ── sheet resolution
  const sheet = useMemo(() => {
    if (sheetId === CUSTOM_SHEET_ID) {
      const w = customSheet.w > 0 ? customSheet.w : 1;
      const h = customSheet.h > 0 ? customSheet.h : 1;
      const label = customSheet.label.trim() || (bn ? `কাস্টম ${w}×${h}″` : `Custom ${w}×${h}″`);
      return { id: CUSTOM_SHEET_ID, label, w, h };
    }
    return papers.find((p) => p.id === sheetId) || papers[0];
  }, [papers, sheetId, customSheet, bn]);


  // ── jobs feeding the engine (always CJob[] for one engine path)
  const engineJobs: CJob[] = useMemo(() => {
    if (mode === "single") return [single];
    return multi;
  }, [mode, single, multi]);

  const gripperIn = advanced.gripperMm / MM_PER_IN;
  const kerfIn = advanced.kerfMm / MM_PER_IN;
  const bleedIn = advanced.bleedMm / MM_PER_IN;

  // ── base engine (current ordering, for fallback + single suggestions)
  const baseJobs = useMemo<ComboJob[]>(() => {
    if (!sheet) return [];
    return engineJobs.map((j) => ({
      id: j.id,
      name: j.name,
      pieceW: j.pieceW,
      pieceH: j.pieceH,
      qty: j.qty,
      bleed: bleedIn || j.bleed,
      rotate: advanced.rotateAllowed && j.rotate,
      grain: j.grain,
      color: j.color,
    }));
  }, [sheet, engineJobs, bleedIn, advanced.rotateAllowed]);

  // Build a per-job finishings map for cost calc.
  const finishingsMap: JobFinishingMap = useMemo(() => {
    const m: JobFinishingMap = {};
    for (const j of engineJobs) {
      if (j.finishings && j.finishings.length > 0) m[j.id] = j.finishings;
    }
    return m;
  }, [engineJobs]);

  // ── variants (cost-aware when rates/paper available)
  const variants: JobVariant[] = useMemo(() => {
    if (!sheet || baseJobs.length === 0) return [];
    return buildVariants({
      jobs: baseJobs,
      sheetW: sheet.w,
      sheetH: sheet.h,
      sheetId: sheet.id,
      sheetLabel: sheet.label,
      gripper: gripperIn,
      kerf: kerfIn,
      max: 4,
      rates,
      paperKey,
      markupPct,
      finishings: finishingsMap,
      finishingRates,
    });
  }, [sheet, baseJobs, gripperIn, kerfIn, rates, paperKey, markupPct, finishingsMap, finishingRates]);

  // Make sure selected id stays valid as variants change
  useEffect(() => {
    if (variants.length === 0) return;
    if (!variants.some((v) => v.id === selectedVariantId)) {
      const cur = variants.find((v) => v.isCurrent) ?? variants[0];
      setSelectedVariantId(cur.id);
    }
  }, [variants, selectedVariantId]);

  const activeVariant = useMemo(
    () =>
      variants.find((v) => v.id === selectedVariantId) ??
      variants.find((v) => v.isCurrent) ??
      variants[0] ??
      null,
    [variants, selectedVariantId],
  );

  // Reset "Layout Final" + collapse cost whenever the underlying inputs change.
  useEffect(() => {
    setLayoutFinal(false);
    setCostRevealed(false);
  }, [baseJobs, paperKey, sheetId, selectedVariantId, advanced.rotateAllowed]);

  const result = activeVariant?.result ?? null;

  // ── single-mode smart suggestions
  const suggest = useMemo(() => {
    if (mode !== "single" || !sheet) return null;
    return suggestForSingleJob({
      pieceW: single.pieceW,
      pieceH: single.pieceH,
      sheetW: sheet.w,
      sheetH: sheet.h,
      bleed: bleedIn || single.bleed,
      gripper: gripperIn,
      qty: single.qty,
    });
  }, [mode, sheet, single, bleedIn, gripperIn]);

  const upsTotal = result?.perJob.reduce((s, j) => s + j.upsPerSheet, 0) ?? 0;
  const utilization = (result?.utilizationPct ?? 0) / 100;
  const sheetsNeeded = result?.totalSheets ?? 0;

  // ── Stage 6 + 8: full cost computation (only when revealed)
  const cost = useMemo(() => {
    if (!costRevealed || !result || !sheet) return null;
    return calcJobCost({
      result,
      paperKey,
      rates,
      markupPct,
      finishings: finishingsMap,
      finishingRates,
    });
  }, [costRevealed, result, sheet, paperKey, rates, markupPct, finishingsMap, finishingRates]);

  const canReveal = !!result && engineJobs.length > 0 && (mode === "single" || layoutFinal);

  const handleReveal = () => {
    setCostRevealed(true);
    toast.success(bn ? "মূল্য হিসাব হয়েছে" : "Price calculated");
    // wait for panel mount, then scroll
    setTimeout(() => {
      costRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  };

  // Stage 11 — toast when variant changes after cost was revealed (now stale)
  const prevVariantRef = useRef<string>(selectedVariantId);
  useEffect(() => {
    if (prevVariantRef.current !== selectedVariantId && costRevealed === false && prevVariantRef.current) {
      // Cost was revealed and is now hidden again because variant changed
      toast.info(bn ? "লেআউট পরিবর্তন — পুনরায় হিসাব করুন" : "Layout changed — recalculate price");
    }
    prevVariantRef.current = selectedVariantId;
  }, [selectedVariantId, costRevealed, bn]);

  // Stage 9 — save handler (wired via SaveQuoteDialog)
  const handleSaveQuote = async (data: { customerName: string; customerPhone: string; notes?: string }) => {
    if (!cost) return;
    const payload = {
      ...data,
      mode,
      single: mode === "single" ? single : undefined,
      multi: mode === "multi" ? multi : undefined,
      paperKey,
      sheetId,
      variantId: activeVariant?.id ?? "as-is",
      markupPct,
      finishingRatesSnapshot: finishingRates,
      subtotal: cost.totals.subtotal,
      grandTotal: cost.totals.grandTotal,
    };
    if (editingQuote) {
      const next = updateQuote(editingQuote.id, payload);
      if (next) {
        setEditingQuote(next);
        toast.success(bn ? "কোটেশন আপডেট হয়েছে" : "Quote updated");
      }
    } else {
      const saved = saveQuote(payload);
      setEditingQuote(saved);
      setSearchParams({ quoteId: saved.id });
      toast.success(bn ? "কোটেশন সেভ হয়েছে" : "Quote saved");
    }
  };

  const handleSaveAsNew = async (data: { customerName: string; customerPhone: string; notes?: string }) => {
    if (!cost) return;
    const saved = saveQuote({
      ...data,
      mode,
      single: mode === "single" ? single : undefined,
      multi: mode === "multi" ? multi : undefined,
      paperKey,
      sheetId,
      variantId: activeVariant?.id ?? "as-is",
      markupPct,
      finishingRatesSnapshot: finishingRates,
      subtotal: cost.totals.subtotal,
      grandTotal: cost.totals.grandTotal,
    });
    setEditingQuote(saved);
    setSearchParams({ quoteId: saved.id });
    toast.success(bn ? "নতুন কোটেশন সেভ হয়েছে" : "New quote saved");
  };

  const clearEditing = () => {
    setEditingQuote(null);
    loadedRef.current = null;
    setSearchParams({});
  };

  const paperLabel = PAPER_LABEL[paperKey]
    ? bn ? PAPER_LABEL[paperKey].bn : PAPER_LABEL[paperKey].en
    : paperKey;
  const variantLabel = activeVariant
    ? bn ? activeVariant.labelBn : activeVariant.label
    : "—";

  // Stage 10 — PDF download
  const handleDownloadPdf = async () => {
    if (!cost) return;
    const quoteNumber = editingQuote?.quoteNumber ?? nextQuoteNumber();
    toast.info(bn ? "PDF তৈরি হচ্ছে..." : "Generating PDF...");
    try {
      const blob = await buildQuotePdf({
        cost,
        paperLabel,
        variantLabel,
        markupPct,
        customerName: editingQuote?.customerName,
        customerPhone: editingQuote?.customerPhone,
        notes: editingQuote?.notes,
        quoteNumber,
        bn,
      });
      const name = safeFilename(editingQuote?.customerName || "draft");
      downloadQuotePdf(blob, `Quotation-${name}-${quoteNumber}.pdf`);
      toast.success(bn ? "PDF ডাউনলোড শুরু" : "PDF download started");
    } catch (e) {
      console.error(e);
      toast.error(bn ? "PDF তৈরি ব্যর্থ" : "PDF generation failed");
    }
  };

  // Stage 11 — keyboard shortcuts (desktop)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "s") {
        if (cost) {
          e.preventDefault();
          setSaveDialogOpen(true);
        }
      } else if (mod && e.key.toLowerCase() === "p") {
        if (cost) {
          e.preventDefault();
          handleDownloadPdf();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cost, editingQuote, bn, markupPct, paperLabel, variantLabel]);

  // Stage 10 — auto-download PDF when navigated with ?autopdf=1
  useEffect(() => {
    if (autoPdfRef.current) return;
    if (searchParams.get("autopdf") !== "1") return;
    if (!editingQuote || !cost) return;
    autoPdfRef.current = true;
    handleDownloadPdf().finally(() => {
      const next = new URLSearchParams(searchParams);
      next.delete("autopdf");
      setSearchParams(next, { replace: true });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingQuote, cost]);

  return (
    <main className={cn("min-h-[calc(100dvh-4rem)] bg-background pb-24 md:pb-6", bn && "font-bn")}>
     {/* Title bar — Press Tray style */}
     <div className="border-b border-border bg-surface/40">
       <div className="container max-w-[1400px] mx-auto px-3 md:px-6 py-3 flex items-center justify-between gap-3 flex-wrap">
         <div>
           <h1 className="font-display text-lg md:text-xl font-bold tracking-tight">
             {bn ? "জব ক্যালকুলেটর" : "Job Calculator"}
           </h1>
           <p className="text-[11px] md:text-xs text-muted-foreground mt-0.5">
             {bn
               ? "জব দিন → কাগজ ছাড়ুন → হিসাব পান"
               : "Add job → pick paper → get the cost"}
           </p>
         </div>
         <div className="flex items-center gap-2">
           <Link
             to="/quotes"
             className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition"
           >
             <FolderOpen className="h-3.5 w-3.5" />
             {bn ? "সেভড কোটেশন" : "Saved Quotes"}
           </Link>
           <ModeToggle value={mode} onChange={setMode} bn={bn} />
         </div>
       </div>
     </div>

     <div className="container max-w-[1400px] mx-auto px-3 md:px-6 py-4 md:py-5 space-y-4">


      {/* Editing banner */}
      {editingQuote && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-amber-400/40 bg-amber-50/70 dark:bg-amber-950/20 px-3 py-2">
          <div className="text-xs">
            <span className="font-semibold text-amber-700 dark:text-amber-300">
              {bn ? "এডিটিং:" : "Editing:"}
            </span>{" "}
            <span className="font-bold">{editingQuote.customerName}</span>
            {editingQuote.customerPhone && (
              <span className="text-muted-foreground font-mono ml-2">
                {editingQuote.customerPhone}
              </span>
            )}
          </div>
          <button
            onClick={clearEditing}
            className="grid h-6 w-6 place-items-center rounded text-amber-700 dark:text-amber-300 hover:bg-amber-200/60 dark:hover:bg-amber-900/40 transition"
            aria-label="Close"
          >
            <XIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Step 1 — Job */}
      {mode === "single" ? (
        <section className="rounded-lg border border-border bg-surface/30 p-3 md:p-4 space-y-3">
          <StepHeader n={1} title={bn ? "জব" : "Job"} />
          <SingleJobForm
            value={single}
            onChange={setSingle}
            paperKey={paperKey}
            onPaperChange={setPaperKey}
            bn={bn}
          />
        </section>
      ) : (
        <section className="space-y-3">
          <MultiJobTrayInterface
            jobs={multi}
            onJobsChange={setMulti}
            sheet={sheet ?? null}
            gripper={gripperIn}
            bn={bn}
          />
        </section>
      )}

      {/* Step 2 — Paper / sheet */}
      <section className="rounded-lg border border-border bg-surface/30 p-3 md:p-4 space-y-3">

        <StepHeader n={2} title={bn ? "কাগজ ও শীট সাইজ" : "Paper & sheet"} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {mode === "multi" && (
            <label className="block">
              <span className="block text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                {bn ? "কাগজের ধরন" : "Paper type"}
              </span>
              <select
                value={paperKey}
                onChange={(e) => setPaperKey(e.target.value as PaperKey)}
                className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-xs font-mono"
              >
                {(Object.keys(PAPER_LABEL) as PaperKey[]).map((k) => (
                  <option key={k} value={k}>{bn ? PAPER_LABEL[k].bn : PAPER_LABEL[k].en}</option>
                ))}
              </select>
            </label>
          )}
          <label className="block">
            <span className="block text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
              {bn ? "শীট সাইজ" : "Sheet size"}
            </span>
            <select
              value={sheetId}
              onChange={(e) => setSheetId(e.target.value)}
              className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-xs font-mono"
            >
              {papers.map((p) => (
                <option key={p.id} value={p.id}>{p.label} — {p.w}×{p.h}″</option>
              ))}
              <option value={CUSTOM_SHEET_ID}>
                {bn ? "➕ কাস্টম সাইজ…" : "➕ Custom size…"}
              </option>
            </select>
          </label>
        </div>

        {sheetId === CUSTOM_SHEET_ID && (
          <div className="rounded-lg border border-dashed border-primary/40 bg-primary/5 p-3 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-primary">
              {bn ? "কাস্টম শীট সাইজ (ইঞ্চি)" : "Custom sheet size (inches)"}
            </p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              <label className="block">
                <span className="block text-[10px] text-muted-foreground mb-1">
                  {bn ? "প্রস্থ (W)" : "Width (W)"}
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.25"
                  min={1}
                  value={customSheet.w}
                  onChange={(e) => setCustomSheet({ ...customSheet, w: Number(e.target.value) || 0 })}
                  className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-xs font-mono"
                />
              </label>
              <label className="block">
                <span className="block text-[10px] text-muted-foreground mb-1">
                  {bn ? "উচ্চতা (H)" : "Height (H)"}
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.25"
                  min={1}
                  value={customSheet.h}
                  onChange={(e) => setCustomSheet({ ...customSheet, h: Number(e.target.value) || 0 })}
                  className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-xs font-mono"
                />
              </label>
              <label className="block md:col-span-1 col-span-2">
                <span className="block text-[10px] text-muted-foreground mb-1">
                  {bn ? "লেবেল (ঐচ্ছিক)" : "Label (optional)"}
                </span>
                <input
                  type="text"
                  value={customSheet.label}
                  onChange={(e) => setCustomSheet({ ...customSheet, label: e.target.value })}
                  placeholder={bn ? `কাস্টম ${customSheet.w}×${customSheet.h}″` : `Custom ${customSheet.w}×${customSheet.h}″`}
                  className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-xs"
                />
              </label>
            </div>
            <p className="text-[10px] text-muted-foreground">
              {bn
                ? "এই সাইজ শুধু এই সেশনের জন্য — পার্মানেন্ট যোগ করতে Settings → Papers এ যান।"
                : "Session-only — add permanently in Settings → Papers."}
            </p>
          </div>
        )}

        <p className="text-[10px] text-muted-foreground">
          {bn
            ? "তালিকা সেটিংস থেকে আসে — Settings → Papers এ এডিট করুন।"
            : "List comes from Settings → Papers."}
        </p>
      </section>

      {/* Advanced */}
      <AdvancedDrawer value={advanced} onChange={setAdvanced} bn={bn} />

      {/* Step 3 — Layout */}
      <section className="rounded-xl border border-border/60 bg-card/80 backdrop-blur-sm p-3 md:p-4 shadow-sm space-y-4">
        <StepHeader n={3} title={bn ? "লেআউট" : "Layout"} />
        {!result || !sheet || engineJobs.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-background/40 px-4 py-10 text-center text-xs text-muted-foreground">
            {bn ? "জব যোগ করলে লেআউট দেখা যাবে।" : "Add a job to see the layout."}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-[1fr,280px] gap-4">
              <div className="rounded-lg border border-border bg-background overflow-hidden">
                <ComboDiagram
                  sheetW={result.chosenStock.w}
                  sheetH={result.chosenStock.h}
                  gripper={gripperIn}
                  perJob={result.perJob}
                  bn={bn}
                />
              </div>
              <LayoutStats
                ups={upsTotal}
                utilization={utilization}
                sheetsNeeded={sheetsNeeded}
                suggest={mode === "single" ? suggest : null}
                bn={bn}
              />
            </div>

            {/* Step 3.5 — Variants */}
            {variants.length > 1 && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center gap-2">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-primary/15 text-primary text-[10px] font-bold">
                    ◆
                  </span>
                  <h3 className="text-xs font-semibold">
                    {bn ? "বিকল্প লেআউট তুলনা" : "Compare layout options"}
                  </h3>
                  <span className="text-[10px] text-muted-foreground">
                    {bn ? "যেটা বেশি ভালো লাগে সেটা বাছুন" : "Pick the one that looks better"}
                  </span>
                </div>
                <VariantGrid
                  variants={variants}
                  selectedId={activeVariant?.id ?? "as-is"}
                  onSelect={setSelectedVariantId}
                  gripper={gripperIn}
                  bn={bn}
                />
              </div>
            )}

            {/* Stage 5 — multi-mode "Layout Final" gate */}
            {mode === "multi" && (
              <div className="flex justify-end pt-1">
                <LayoutFinalButton
                  locked={layoutFinal}
                  disabled={!result || engineJobs.length === 0}
                  onLock={() => {
                    setLayoutFinal(true);
                    toast.success(bn ? "লেআউট লক করা হয়েছে" : "Layout locked");
                  }}
                  onScrollToCost={() =>
                    costRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
                  }
                  bn={bn}
                />
              </div>
            )}
          </>
        )}
      </section>

      {/* Step 4 — Cost (Stage 6: reveal on click) */}
      <section ref={costRef} className="space-y-3">
        {!costRevealed ? (
          <div
            className={cn(
              "rounded-xl border px-4 py-4 flex flex-col md:flex-row md:items-center gap-3 transition-colors",
              canReveal
                ? "border-primary/40 bg-primary/5"
                : "border-dashed border-border bg-muted/20",
            )}
          >
            <Lock
              className={cn(
                "h-4 w-4 shrink-0",
                canReveal ? "text-primary" : "text-muted-foreground",
              )}
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground">
                {bn ? "মূল্য হিসাব" : "Calculate price"}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {!result || engineJobs.length === 0
                  ? bn
                    ? "আগে জব ও লেআউট তৈরি করুন।"
                    : "Add a job and layout first."
                  : mode === "multi" && !layoutFinal
                    ? bn
                      ? "মাল্টি জব মোডে আগে লেআউট লক করুন।"
                      : "Lock the layout first in multi mode."
                    : bn
                      ? "এক ক্লিকে per-জব দাম ও কোটেশন দেখাবে।"
                      : "One click — per-job cost + WhatsApp quote."}
              </p>
            </div>
            <button
              type="button"
              onClick={handleReveal}
              disabled={!canReveal}
              className={cn(
                "rounded-md px-4 py-2 text-xs font-semibold transition-colors",
                canReveal
                  ? "bg-primary text-primary-foreground hover:bg-primary/90"
                  : "bg-muted text-muted-foreground cursor-not-allowed",
              )}
              title={
                !canReveal && mode === "multi" && !layoutFinal
                  ? bn ? "আগে লেআউট লক করুন" : "Lock layout first"
                  : undefined
              }
            >
              {bn ? "মূল্য হিসাব করুন" : "Calculate Price"}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <CostPanel
              cost={cost}
              markupPct={markupPct}
              onMarkupChange={setMarkupPct}
              paperLabel={paperLabel}
              variantLabel={variantLabel}
              bn={bn}
              onDownloadPdf={handleDownloadPdf}
            />
            {cost && (
              <div className="flex justify-end gap-2">
                {editingQuote && (
                  <button
                    type="button"
                    onClick={() =>
                      handleSaveAsNew({
                        customerName: editingQuote.customerName + (bn ? " (কপি)" : " (copy)"),
                        customerPhone: editingQuote.customerPhone,
                        notes: editingQuote.notes,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold hover:bg-muted transition"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {bn ? "নতুন হিসেবে সেভ" : "Save as new"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSaveDialogOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition"
                >
                  <Save className="h-3.5 w-3.5" />
                  {editingQuote
                    ? bn ? "আপডেট" : "Update Quote"
                    : bn ? "কোটেশন সেভ" : "Save Quote"}
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      <SaveQuoteDialog
        open={saveDialogOpen}
        onOpenChange={setSaveDialogOpen}
        bn={bn}
        isUpdate={!!editingQuote}
        initial={editingQuote ? {
          customerName: editingQuote.customerName,
          customerPhone: editingQuote.customerPhone,
          notes: editingQuote.notes,
        } : undefined}
        onSubmit={handleSaveQuote}
      />

      <StickyCostBar
        grandTotal={cost?.totals.grandTotal ?? null}
        targetRef={costRef}
        onDownloadPdf={cost ? handleDownloadPdf : undefined}
        bn={bn}
      />

      <KeyboardHintBar bn={bn} />
     </div>
    </main>
  );
}

function StepHeader({ n, title }: { n: number; title: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="grid h-5 w-5 place-items-center rounded-full bg-primary/15 text-primary text-[10px] font-bold">
        {n}
      </span>
      <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{title}</h2>
    </div>
  );
}
