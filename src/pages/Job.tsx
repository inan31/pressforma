// /job — Stage 7: single continuous page.
// All sections (Order+Paper, Layout, Machine, Cost) are visible top-to-bottom.
// No Stepper, no Back/Next, no StickyCostBar. Cost engine, draft schema,
// quotation bridge, PDF — all unchanged.

import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { FolderOpen, X as XIcon } from "lucide-react";
import { quotationLinesFromJob, stashJobBridge } from "@/lib/quotation/fromJob";

import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useSettingsV2 } from "@/lib/settings/v2/store";
import {
  stockOptionsFromV2,
  withCustomSheet,
  pickMachineForSheet,
  costFromV2,
  jobsMetaFromCjobs,
  type StockOption,
} from "@/lib/job/v2Adapter";

import { JOB_COLORS, calcCombo, type ComboJob, type ComboResult } from "@/lib/combo";
import { buildVariants, type JobVariant } from "@/lib/job/variants";
import { suggestForSingleJob } from "@/lib/job/singleSuggest";
import { loadFinishingRates } from "@/lib/job/finishing";
import { loadQuote, saveQuote, updateQuote, type SavedQuote } from "@/lib/job/quoteStorage";
import { buildQuotePdf, downloadQuotePdf, nextQuoteNumber, safeFilename } from "@/lib/job/pdfQuote";
import { computeEmptySlots, mergeAdjacentSlots, type EmptySlot } from "@/lib/combo/slotFit";
import { measureFillCapacity } from "@/lib/combo/fillAllocation";
import { usePresets } from "@/lib/tray/storage";

import StepOrder from "@/components/job/StepOrder";
import StepLayout from "@/components/job/StepLayout";
import StepMachine from "@/components/job/StepMachine";
import StepCost from "@/components/job/StepCost";
import SaveQuoteDialog from "@/components/job/SaveQuoteDialog";
import type { FillSuggestion } from "@/components/job/FillMorePanel";
import { defaultAdvanced, type AdvancedSettings } from "@/components/combo/AdvancedDrawer";
import type { JobMode } from "@/components/job/ModeToggle";
import type { SingleJob } from "@/components/job/SingleJobForm";
import type { CJob } from "@/components/combo/JobInputList";
import type { Machine } from "@/lib/settings/v2/types";
import { emptySheetState, type SheetState } from "@/lib/sheet-editor/types";
import { productsToCJobs, sheetStateToComboResult } from "@/lib/sheet-editor/comboBridge";

const MM_PER_IN = 25.4;
const DEFAULT_GRIPPER_IN = 10 / MM_PER_IN;
const DEFAULT_BLEED_IN = 0.125;

const DRAFT_KEY = "pf.job.draft.v2";

type Draft = {
  // step/furthest kept for backward draft compat — not used by UI any more.
  step: 1 | 2 | 3 | 4;
  furthest: 1 | 2 | 3 | 4;
  mode: JobMode;
  single: SingleJob;
  multi: CJob[];
  sheetState?: SheetState;
  stockId: string;
  customMode: boolean;
  customSheet: { w: number; h: number; label: string };
  selectedVariantId: string;
  machineOverride?: Machine["id"];
  profitPct?: number;
  advanced?: AdvancedSettings;
};

const defaultSingle = (): SingleJob => ({
  id: `vcard-${Date.now()}`,
  name: "Visiting Card",
  pieceW: 3.5,
  pieceH: 2,
  qty: 1000,
  bleed: DEFAULT_BLEED_IN,
  rotate: true,
  grain: "free",
  color: JOB_COLORS[0],
  meta: { colors: "4/4", sides: "both" },
});

function loadDraft(): Partial<Draft> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch (e) {
    console.warn("[Job] Failed to parse draft, ignoring.", e);
    return {};
  }
}

// ── inline section divider ──────────────────────────────────────────────
interface SectionDividerProps {
  index: number;
  labelBn: string;
  labelEn: string;
  bn: boolean;
  done?: boolean;
}
function SectionDivider({ index, labelBn, labelEn, bn, done }: SectionDividerProps) {
  return (
    <div className="flex items-center gap-3 pt-2">
      <span
        className={cn(
          "grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold tabular-nums",
          done ? "bg-emerald-500 text-white" : "bg-primary text-primary-foreground",
        )}
      >
        {index}
      </span>
      <h2 className="text-sm md:text-base font-bold tracking-tight whitespace-nowrap">
        {bn ? labelBn : labelEn}
      </h2>
      <span className="flex-1 h-px bg-border" />
    </div>
  );
}

export default function Job() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const settings = useSettingsV2();
  const navigate = useNavigate();

  const stocks = useMemo(() => stockOptionsFromV2(settings, bn), [settings, bn]);

  // ── state (with draft restore)
  const draft = useRef<Partial<Draft>>(loadDraft()).current;

  const [mode, setMode] = useState<JobMode>(draft.mode ?? "single");
  const [single, setSingle] = useState<SingleJob>(draft.single ?? defaultSingle());
  const [multi, setMulti] = useState<CJob[]>(draft.multi ?? []);
  const [sheetState, setSheetState] = useState<SheetState>(draft.sheetState ?? emptySheetState());
  const [stockId, setStockId] = useState<string>(draft.stockId ?? "");
  const [customMode, setCustomMode] = useState<boolean>(!!draft.customMode);
  const [customSheet, setCustomSheet] = useState(draft.customSheet ?? { w: 23, h: 36, label: "" });
  const [selectedVariantId, setSelectedVariantId] = useState<string>(draft.selectedVariantId ?? "as-is");
  const [machineOverride, setMachineOverride] = useState<Machine["id"] | undefined>(draft.machineOverride);
  const [profitPct, setProfitPct] = useState<number>(draft.profitPct ?? settings.misc.defaultProfitPct);
  const [advanced, setAdvanced] = useState<AdvancedSettings>(draft.advanced ?? defaultAdvanced);

  // Keep `multi` (used by quotation bridge + save payload) in sync with the
  // manual editor's products list. In multi mode the editor is the source of truth.
  useEffect(() => {
    if (mode !== "multi") return;
    setMulti(productsToCJobs(sheetState.products));
  }, [mode, sheetState.products]);

  // Derived inches from Advanced Settings (Stage 8)
  const GRIPPER_IN = advanced.gripperMm / MM_PER_IN;
  const KERF_IN = advanced.kerfMm / MM_PER_IN;
  const BLEED_IN = advanced.bleedMm / MM_PER_IN;

  // Initialize stockId once stocks load.
  useEffect(() => {
    if (!stockId && stocks.length > 0) setStockId(stocks[0].id);
  }, [stocks, stockId]);

  // ── finishing rates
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

  // ── saved-quote editing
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
    if (q.sheetId && stocks.some((s) => s.id === q.sheetId)) setStockId(q.sheetId);
    setSelectedVariantId(q.variantId);
    setProfitPct(q.markupPct);
    toast.success(bn ? `${q.customerName} এর কোটেশন লোড হয়েছে` : `Loaded quote for ${q.customerName}`);
  }, [editingQuoteId, bn, setSearchParams, stocks]);

  // ── persist draft (debounced) — step/furthest pinned for backward compat
  useEffect(() => {
    const t = setTimeout(() => {
      const d: Draft = {
        step: 1, furthest: 4,
        mode, single, multi, sheetState, stockId, customMode, customSheet,
        selectedVariantId, machineOverride, profitPct, advanced,
      };
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify(d)); } catch {}
    }, 400);
    return () => clearTimeout(t);
  }, [mode, single, multi, sheetState, stockId, customMode, customSheet, selectedVariantId, machineOverride, profitPct, advanced]);

  // ── resolved stock (with custom sheet override)
  const selectedStock: StockOption | null = useMemo(() => {
    const base = stocks.find((s) => s.id === stockId) ?? stocks[0] ?? null;
    if (!base) return null;
    if (customMode) {
      const w = customSheet.w > 0 ? customSheet.w : 1;
      const h = customSheet.h > 0 ? customSheet.h : 1;
      const label = customSheet.label || `Custom ${w}×${h}″`;
      return withCustomSheet(base, w, h, label);
    }
    return base;
  }, [stocks, stockId, customMode, customSheet]);

  const sheet = selectedStock
    ? { w: selectedStock.wIn, h: selectedStock.hIn, id: selectedStock.id, label: selectedStock.label }
    : null;

  // ── jobs feeding the engine — skip qty<=0 so freshly-added presets
  // (qty entered later in the cart) don't break the solver.
  const engineJobs: CJob[] = (mode === "single" ? [single as CJob] : multi).filter(
    (j) => (j.qty ?? 0) > 0,
  );

  const baseJobs = useMemo<ComboJob[]>(() => {
    if (!sheet) return [];
    return engineJobs.map((j) => ({
      id: j.id, name: j.name, pieceW: j.pieceW, pieceH: j.pieceH, qty: j.qty,
      bleed: BLEED_IN || j.bleed,
      rotate: advanced.rotateAllowed ? j.rotate : false,
      grain: j.grain, color: j.color,
    }));
  }, [sheet, engineJobs, BLEED_IN, advanced.rotateAllowed]);

  // ── variants (single mode only). Multi mode is fully manual now.
  const variants: JobVariant[] = useMemo(() => {
    if (mode !== "single") return [];
    if (!sheet || baseJobs.length === 0) return [];
    return buildVariants({
      jobs: baseJobs, sheetW: sheet.w, sheetH: sheet.h,
      sheetId: sheet.id, sheetLabel: sheet.label,
      gripper: GRIPPER_IN, kerf: KERF_IN, max: 4,
    });
  }, [mode, sheet, baseJobs]);

  // Stage 4 — variant auto-reset hygiene.
  const variantInputsKey = useMemo(() => {
    const jobsSig = engineJobs
      .map((j) => `${j.id}:${j.pieceW}x${j.pieceH}:${j.qty}:${j.rotate ? 1 : 0}:${j.grain}`)
      .join("|");
    return `${mode}|${sheet?.id ?? "-"}|${sheet?.w ?? 0}x${sheet?.h ?? 0}|${jobsSig}`;
  }, [mode, sheet?.id, sheet?.w, sheet?.h, engineJobs]);

  const lastVariantKeyRef = useRef<string>(variantInputsKey);
  useEffect(() => {
    if (lastVariantKeyRef.current !== variantInputsKey) {
      lastVariantKeyRef.current = variantInputsKey;
      setSelectedVariantId("as-is");
    }
  }, [variantInputsKey]);

  useEffect(() => {
    if (variants.length === 0) return;
    if (!variants.some((v) => v.id === selectedVariantId)) {
      setSelectedVariantId(variants.find((v) => v.isCurrent)?.id ?? variants[0].id);
    }
  }, [variants, selectedVariantId]);

  // Manual ComboResult built from the SheetEditor's placements.
  const manualResult: ComboResult | null = useMemo(() => {
    if (mode !== "multi" || !sheet) return null;
    return sheetStateToComboResult({ state: sheetState, sheet, gripper: GRIPPER_IN, bleed: BLEED_IN });
  }, [mode, sheet, sheetState, GRIPPER_IN, BLEED_IN]);

  const manualVariant: JobVariant | null = useMemo(() => {
    if (!manualResult) return null;
    return {
      id: "manual",
      label: "Manual",
      labelBn: "ম্যানুয়াল",
      jobs: [],
      result: manualResult,
      ups: manualResult.perJob.reduce((s, p) => s + p.upsPerSheet, 0),
      sheets: manualResult.totalSheets,
      utilizationPct: manualResult.utilizationPct,
      isCurrent: true,
      isBest: true,
      isCheapest: true,
    };
  }, [manualResult]);

  const activeVariant =
    mode === "multi"
      ? manualVariant
      : (variants.find((v) => v.id === selectedVariantId) ??
         variants.find((v) => v.isCurrent) ??
         variants[0] ??
         null);

  const result = activeVariant?.result ?? null;

  const suggest = useMemo(() => {
    if (mode !== "single" || !sheet) return null;
    return suggestForSingleJob({
      pieceW: single.pieceW, pieceH: single.pieceH,
      sheetW: sheet.w, sheetH: sheet.h,
      bleed: BLEED_IN, gripper: GRIPPER_IN, qty: single.qty,
    });
  }, [mode, sheet, single]);

  const sheetsNeeded = result?.totalSheets ?? 0;

  // ── Display-cap: respect ordered qty so a tiny job on a huge sheet
  // does not visually claim hundreds of ups. Cost engine still uses
  // the raw `result` for unaffected math.
  const displayPerJob = useMemo(() => {
    if (!result) return [];
    const sheets = Math.max(1, result.totalSheets);
    return result.perJob.map((p) => {
      const need = Math.max(0, p.job.qty);
      const cap = Math.min(p.upsPerSheet, Math.max(1, Math.ceil(need / sheets)));
      const effective = need > 0 ? cap : p.upsPerSheet;
      return {
        ...p,
        upsPerSheet: effective,
        rects: p.rects.slice(0, effective),
      };
    });
  }, [result]);

  const upsTotal = displayPerJob.reduce((s, j) => s + j.upsPerSheet, 0);
  const utilization = useMemo(() => {
    if (!result) return 0;
    const sheetArea = result.chosenStock.w * result.chosenStock.h;
    if (sheetArea <= 0) return 0;
    const used = displayPerJob.reduce(
      (s, j) => s + j.rects.reduce((a, r) => a + r.w * r.h, 0),
      0,
    );
    return Math.min(1, used / sheetArea);
  }, [result, displayPerJob]);

  // Raw (uncapped) ups across the whole sheet — shown as a small secondary
  // note when it differs from displayed ups (huge sheet, tiny order).
  const rawUpsTotal = result?.perJob.reduce((s, j) => s + j.upsPerSheet, 0) ?? 0;

  // ── Stage 8: fill-suggestions for Layout right column (multi mode only)
  const { presets } = usePresets();
  const fillResult: ComboResult | null = useMemo(() => {
    if (mode !== "multi" || !sheet || multi.length === 0) return null;
    try {
      return calcCombo({
        sheetW: sheet.w,
        sheetH: sheet.h,
        gripper: GRIPPER_IN,
        jobs: baseJobs,
        stocks: [{ id: sheet.id, w: sheet.w, h: sheet.h, label: sheet.label }],
      });
    } catch {
      return null;
    }
  }, [mode, sheet, multi.length, baseJobs, GRIPPER_IN]);

  const remainingSlotsBySheet: EmptySlot[][] = useMemo(() => {
    if (!fillResult) return [];
    const merged = mergeAdjacentSlots(computeEmptySlots(fillResult, GRIPPER_IN));
    return Array.from({ length: fillResult.totalSheets }, () =>
      merged.map((s) => ({ ...s })),
    );
  }, [fillResult, GRIPPER_IN]);

  const hasAnyEmptySlot = useMemo(
    () => remainingSlotsBySheet.some((slots) => slots.length > 0),
    [remainingSlotsBySheet],
  );

  const fills: FillSuggestion[] = useMemo(() => {
    if (!fillResult) return [];
    if (!hasAnyEmptySlot) return [];
    return presets
      .map((p) => {
        const probe: ComboJob = {
          id: p.id,
          name: bn ? p.nameBn : p.nameEn,
          pieceW: p.pieceW,
          pieceH: p.pieceH,
          qty: 1,
          bleed: BLEED_IN || 0.125,
          rotate: advanced.rotateAllowed,
          color: p.color,
        };
        // Geometric-only check: how many fit in the leftover slots of the
        // already-packed sheets. No solver re-pack — that would falsely
        // reject everything because calcCombo re-optimizes from scratch.
        const capacity = measureFillCapacity(remainingSlotsBySheet, probe);
        if (capacity.totalFits <= 0) return null;

        return {
          preset: p,
          maxFits: capacity.totalFits,
          sheetsUsed: capacity.sheetsUsed,
          maxPerSheet: Math.max(...capacity.perSheetCapacities, 0),
          addsSheets: 0,
        };
      })
      .filter((x): x is FillSuggestion => x !== null)
      .sort(
        (a, b) =>
          b.maxFits * b.preset.pieceW * b.preset.pieceH -
          a.maxFits * a.preset.pieceW * a.preset.pieceH,
      )
      .slice(0, 5);
  }, [fillResult, hasAnyEmptySlot, remainingSlotsBySheet, presets, bn, BLEED_IN, advanced.rotateAllowed]);


  const addPresetToMulti = (presetId: string) => {
    const p = presets.find((x) => x.id === presetId);
    if (!p) return;
    // If this came from a fill suggestion, use maxFits as qty so the
    // promised count is exactly added. Otherwise add empty (qty=0) so
    // the user types qty in the cart row.
    const fill = fills.find((f) => f.preset.id === presetId);
    const qty = fill ? fill.maxFits : 0;
    setMulti((prev) => [
      ...prev,
      {
        id: `${p.id}-${Date.now()}`,
        name: bn ? p.nameBn : p.nameEn,
        pieceW: p.pieceW,
        pieceH: p.pieceH,
        qty,
        bleed: 0.125,
        rotate: true,
        grain: "free",
        color: p.color || JOB_COLORS[prev.length % JOB_COLORS.length],
        meta: { colors: "4/4", sides: "both" },
      },
    ]);
  };

  // ── machine pick
  const { picked: autoMachine, candidates } = useMemo(() => {
    if (!sheet) return { picked: null, candidates: [] };
    return pickMachineForSheet(settings.machines, sheet.w, sheet.h);
  }, [settings.machines, sheet]);

  const machineFitsSheet = (m: Machine, s: { w: number; h: number } | null): boolean => {
    if (!s) return true;
    return (
      (s.w <= m.maxWIn && s.h <= m.maxHIn) ||
      (s.h <= m.maxWIn && s.w <= m.maxHIn)
    );
  };

  const lastRevertToastRef = useRef<number>(0);
  useEffect(() => {
    if (!machineOverride) return;
    const m = settings.machines.find((x) => x.id === machineOverride);
    if (!m) { setMachineOverride(undefined); return; }
    if (!machineFitsSheet(m, sheet)) {
      setMachineOverride(undefined);
      const now = Date.now();
      if (now - lastRevertToastRef.current > 1000) {
        lastRevertToastRef.current = now;
        toast.info(
          bn
            ? "মেশিন অটো‑পিকে ফিরিয়ে আনা হয়েছে (শীট সাইজ পাল্টেছে)"
            : "Reverted to auto-picked machine (sheet size changed)",
        );
      }
    }
  }, [sheet?.id, sheet?.w, sheet?.h, machineOverride, settings.machines, bn]);

  const activeMachine: Machine | null = useMemo(() => {
    if (machineOverride) {
      const m = settings.machines.find((x) => x.id === machineOverride);
      if (m && machineFitsSheet(m, sheet)) return m;
    }
    return autoMachine;
  }, [machineOverride, autoMachine, settings.machines, sheet]);

  const handleSelectMachine = (id: Machine["id"]) => {
    if (autoMachine && autoMachine.id === id) setMachineOverride(undefined);
    else setMachineOverride(id);
  };

  // ── cost (v2)
  const cost = useMemo(() => {
    if (!result || !selectedStock || !activeMachine || engineJobs.length === 0) return null;
    return costFromV2({
      result, stock: selectedStock, machine: activeMachine, settings,
      jobsMeta: jobsMetaFromCjobs(engineJobs),
      profitPct, finishingRates,
    });
  }, [result, selectedStock, activeMachine, settings, engineJobs, profitPct, finishingRates]);

  // ── labels
  const paperLabel = selectedStock ? selectedStock.label : "—";
  const variantLabel = activeVariant ? (bn ? activeVariant.labelBn : activeVariant.label) : "—";

  // ── save / PDF
  const buildSavePayload = () => ({
    mode,
    single: mode === "single" ? single : undefined,
    multi: mode === "multi" ? multi : undefined,
    paperKey: "art-card-300" as const,
    sheetId: selectedStock?.id ?? "",
    variantId: activeVariant?.id ?? "as-is",
    markupPct: profitPct,
    finishingRatesSnapshot: finishingRates,
    subtotal: cost?.totals.subtotal ?? 0,
    grandTotal: cost?.totals.grandTotal ?? 0,
  });

  const handleSaveQuote = async (data: { customerName: string; customerPhone: string; notes?: string }) => {
    if (!cost) return;
    const payload = { ...data, ...buildSavePayload() };
    if (editingQuote) {
      const next = updateQuote(editingQuote.id, payload as Partial<SavedQuote>);
      if (next) { setEditingQuote(next); toast.success(bn ? "কোটেশন আপডেট হয়েছে" : "Quote updated"); }
    } else {
      const saved = saveQuote(payload);
      setEditingQuote(saved);
      setSearchParams({ quoteId: saved.id });
      toast.success(bn ? "কোটেশন সেভ হয়েছে" : "Quote saved");
    }
  };

  const handleSaveAsNew = () => {
    if (!cost || !editingQuote) return;
    const saved = saveQuote({
      customerName: editingQuote.customerName + (bn ? " (কপি)" : " (copy)"),
      customerPhone: editingQuote.customerPhone,
      notes: editingQuote.notes,
      ...buildSavePayload(),
    });
    setEditingQuote(saved);
    setSearchParams({ quoteId: saved.id });
    toast.success(bn ? "নতুন কোটেশন সেভ হয়েছে" : "New quote saved");
  };

  const handleDownloadPdf = async () => {
    if (!cost) return;
    const quoteNumber = editingQuote?.quoteNumber ?? nextQuoteNumber();
    toast.info(bn ? "PDF তৈরি হচ্ছে..." : "Generating PDF...");
    try {
      const blob = await buildQuotePdf({
        cost, paperLabel, variantLabel, markupPct: profitPct,
        customerName: editingQuote?.customerName,
        customerPhone: editingQuote?.customerPhone,
        notes: editingQuote?.notes,
        quoteNumber, bn,
      });
      downloadQuotePdf(blob, `Quotation-${safeFilename(editingQuote?.customerName || "draft")}-${quoteNumber}.pdf`);
      toast.success(bn ? "PDF ডাউনলোড শুরু" : "PDF download started");
    } catch (e) {
      console.error(e);
      toast.error(bn ? "PDF তৈরি ব্যর্থ" : "PDF generation failed");
    }
  };

  const clearEditing = () => { setEditingQuote(null); loadedRef.current = null; setSearchParams({}); };

  const handleSendToQuotation = () => {
    if (!cost) {
      toast.error(bn ? "আগে কস্ট হিসাব করুন" : "Calculate cost first");
      return;
    }
    const colorsLabel = mode === "single" ? (single.meta?.colors ?? "") : "";
    const pieceLabel =
      mode === "single"
        ? `${single.pieceW}×${single.pieceH}″`
        : undefined;
    const lines = quotationLinesFromJob({
      mode, cost, paperLabel,
      jobName: mode === "single" ? single.name : "Combo job",
      colorsLabel: colorsLabel ? `${colorsLabel} color` : undefined,
      pieceLabel,
    });
    if (lines.length === 0) {
      toast.error(bn ? "লাইন তৈরি করা যায়নি" : "Could not build lines");
      return;
    }
    stashJobBridge({
      source: "job",
      jobName: mode === "single" ? single.name : "Combo",
      paperLabel, variantLabel, lines,
      customer: editingQuote
        ? { name: editingQuote.customerName, phone: editingQuote.customerPhone }
        : undefined,
    });
    navigate("/quotation?from=job");
  };

  // ── Stage 3 — non-destructive mode helpers
  const isSingleDirty = (() => {
    if (single.name !== "Visiting Card") return true;
    if (single.pieceW !== 3.5 || single.pieceH !== 2) return true;
    if (single.qty !== 1000) return true;
    if (single.meta?.colors !== "4/4") return true;
    if ((single.finishings?.length ?? 0) > 0) return true;
    return false;
  })();

  const promoteSingleToMulti = () => {
    if (multi.length > 0) {
      const ok = window.confirm(
        bn
          ? "একাধিক জবে ইতোমধ্যে কাজ আছে — এই জবটি যোগ করব?"
          : "Multi mode already has jobs — append this one?",
      );
      if (!ok) return;
    }
    const promoted: CJob = {
      ...(single as CJob),
      id: `${single.id.split("-")[0] || "job"}-${Date.now()}`,
    };
    setMulti((prev) => [...prev, promoted]);
    setMode("multi");
    toast.success(bn ? "একাধিক মোডে যোগ হয়েছে" : "Added to Multi mode");
  };

  const editMultiAsSingle = () => {
    if (multi.length !== 1) return;
    const j = multi[0];
    setSingle({
      ...(j as SingleJob),
      meta: (j as SingleJob).meta ?? { colors: "4/4", sides: "both" },
    });
    setMode("single");
    toast.success(bn ? "এককে এডিট করা হচ্ছে" : "Editing in Single mode");
  };

  const resetSingle = () => {
    const ok = window.confirm(
      bn ? "একক জব রিসেট করবেন? এটি multi-কে স্পর্শ করবে না।" : "Reset single job? Multi is untouched.",
    );
    if (!ok) return;
    setSingle(defaultSingle());
    toast.success(bn ? "একক জব রিসেট হয়েছে" : "Single job reset");
  };

  const resetMulti = () => {
    const ok = window.confirm(
      bn ? "একাধিক জব রিসেট করবেন? এটি single-কে স্পর্শ করবে না।" : "Reset multi jobs? Single is untouched.",
    );
    if (!ok) return;
    setMulti([]);
    toast.success(bn ? "একাধিক জব রিসেট হয়েছে" : "Multi jobs reset");
  };

  // ── progress flags (used only for divider check-mark)
  const orderDone = !!selectedStock && (mode === "single"
    ? single.qty > 0 && single.pieceW > 0 && single.pieceH > 0
    : multi.length > 0);
  const layoutDone = !!result;
  const machineDone = !!activeMachine;

  return (
    <main className={cn("min-h-[calc(100dvh-4rem)] bg-background pb-12", bn && "font-bn")}>
      <div className="border-b border-border bg-surface/40">
        <div className="container max-w-[1400px] mx-auto px-3 md:px-6 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h1 className="font-display text-lg md:text-xl font-bold tracking-tight">
              {bn ? "জব ক্যালকুলেটর" : "Job Calculator"}
            </h1>
            <p className="text-[11px] md:text-xs text-muted-foreground mt-0.5">
              {bn ? "অর্ডার ও কাগজ → লেআউট → মেশিন → কস্ট" : "Order & Paper → Layout → Machine → Cost"}
            </p>
          </div>
          <Link
            to="/quotes"
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            {bn ? "সেভড কোটেশন" : "Saved Quotes"}
          </Link>
        </div>
      </div>

      <div className="container max-w-[1400px] mx-auto px-3 md:px-6 py-4 space-y-2">
        {editingQuote && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-amber-400/40 bg-amber-50/70 dark:bg-amber-950/20 px-3 py-2">
            <div className="text-xs">
              <span className="font-semibold text-amber-700 dark:text-amber-300">
                {bn ? "এডিটিং:" : "Editing:"}
              </span>{" "}
              <span className="font-bold">{editingQuote.customerName}</span>
              {editingQuote.customerPhone && (
                <span className="text-muted-foreground font-mono ml-2">{editingQuote.customerPhone}</span>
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

        {/* ── 1. Order & Paper ─────────────────────────────────── */}
        <SectionDivider index={1} labelBn="অর্ডার ও কাগজ" labelEn="Order & Paper" bn={bn} done={orderDone} />
        <div className="pt-2 pb-4">
          <StepOrder
            mode={mode} onModeChange={setMode}
            single={single} onSingleChange={setSingle}
            multi={multi} onMultiChange={setMulti}
            sheet={sheet} gripper={GRIPPER_IN} bn={bn}
            stocks={stocks}
            stockId={stockId}
            onStockSelect={setStockId}
            customMode={customMode}
            onCustomToggle={setCustomMode}
            customSheet={customSheet}
            onCustomChange={setCustomSheet}
            selectedStock={selectedStock}
            singleHasWork={isSingleDirty}
            onPromoteToMulti={promoteSingleToMulti}
            onEditMultiAsSingle={editMultiAsSingle}
            onResetSingle={resetSingle}
            onResetMulti={resetMulti}
            advanced={advanced}
            onAdvancedChange={setAdvanced}
          />
        </div>

        {/* ── 2. Layout ────────────────────────────────────────── */}
        <SectionDivider index={2} labelBn="লেআউট" labelEn="Layout" bn={bn} done={layoutDone} />
        <div className="pt-2 pb-4">
          <StepLayout
            variants={variants}
            selectedVariantId={activeVariant?.id ?? "as-is"}
            onSelectVariant={setSelectedVariantId}
            activeVariant={activeVariant}
            gripperIn={GRIPPER_IN}
            ups={upsTotal}
            rawUps={rawUpsTotal}
            utilization={utilization}
            sheetsNeeded={sheetsNeeded}
            suggest={suggest}
            hasJobs={engineJobs.length > 0}
            bn={bn}
            displayPerJob={displayPerJob}
            fills={mode === "multi" ? fills : []}
            hasAnyEmptySlot={mode === "multi" && hasAnyEmptySlot}
            onAddFill={addPresetToMulti}
          />
        </div>

        {/* ── 3. Machine ───────────────────────────────────────── */}
        <SectionDivider index={3} labelBn="মেশিন" labelEn="Machine" bn={bn} done={machineDone} />
        <div className="pt-2 pb-4">
          <StepMachine
            candidates={candidates}
            selectedMachineId={activeMachine?.id ?? "gto"}
            autoMachineId={autoMachine?.id ?? null}
            overrideId={machineOverride ?? null}
            onSelectMachine={handleSelectMachine}
            onClearOverride={() => setMachineOverride(undefined)}
            hasUsableJob={!!result}
            bn={bn}
          />
        </div>

        {/* ── 4. Cost ──────────────────────────────────────────── */}
        <SectionDivider index={4} labelBn="কস্ট" labelEn="Cost" bn={bn} done={!!cost} />
        <div className="pt-2 pb-4">
          <StepCost
            cost={cost}
            profitPct={profitPct}
            onProfitChange={setProfitPct}
            paperLabel={paperLabel}
            variantLabel={variantLabel}
            onDownloadPdf={handleDownloadPdf}
            onSaveQuote={() => setSaveDialogOpen(true)}
            onSaveAsNew={editingQuote ? handleSaveAsNew : undefined}
            onSendToQuotation={handleSendToQuotation}
            isEditing={!!editingQuote}
            hasUsableJob={!!result}
            bn={bn}
          />
        </div>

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
      </div>
    </main>
  );
}
