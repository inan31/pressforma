// Sun Press Tray — one-page drag-and-drop calculator.
// A press owner clicks/drags products onto the sheet and instantly sees
// sheets needed, savings %, total cost, and friendly Bangla advice.

import { useEffect, useMemo, useState, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Plus, Minus, X, Move, ArrowRight, Sparkles, AlertTriangle, Check,
  Pencil, Settings, RotateCcw, ArrowLeftRight, Scissors, Maximize2, ChevronLeft, ChevronRight,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { calcCombo, JOB_COLORS, type ComboJob, type ComboResult } from "@/lib/combo";
import { compareCost } from "@/lib/combo/suggest";
import { buildAlternatives, type Alternative } from "@/lib/combo/alternatives";
import { buildLayoutVariants, type LayoutVariant } from "@/lib/combo/layoutVariants";
import { loadRates, PAPER_LABEL, type PaperKey } from "@/lib/brain/rates";
import { buildAdvice } from "@/lib/combo/advisor";
import { usePresets, usePapers, type Paper } from "@/lib/tray/storage";
import type { Preset } from "@/lib/combo/presets";
import { computeEmptySlots, mergeAdjacentSlots, type EmptySlot } from "@/lib/combo/slotFit";
import { allocateFillJobs, measureFillCapacity, type FillJobAllocation } from "@/lib/combo/fillAllocation";
import { Input } from "@/components/ui/input";
import { EditPresetDialog } from "@/components/tray/EditPresetDialog";
import { EditPapersDialog } from "@/components/tray/EditPapersDialog";
import { cn } from "@/lib/utils";
import PromoteBanner from "@/components/plan/PromoteBanner";
import PerProductColorPicker, { type PerProductMeta } from "@/components/tray/PerProductColorPicker";
import PerProductCostTable from "@/components/tray/PerProductCostTable";
import { allocateCombo, type AllocJobMeta } from "@/lib/tray/allocate";

type PresetFill = {
  preset: Preset;
  maxFits: number;
  perSheetCapacities: number[];
  sheetsUsed: number;
  suggestedQty: number;
  score: number;
};

type PresetNoFit = {
  preset: Preset;
  neededW: number;
  neededH: number;
  largestSlotW: number;
  largestSlotH: number;
};

type FillPreviewJobMap = Map<string, FillJobAllocation>;

type TrayJob = ComboJob & {
  fillMode?: "base" | "partial";
  sourcePresetId?: string;
};

export default function PressTray() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const rates = useMemo(() => loadRates(), []);

  const fmt2 = (v: number) => (Math.round(v * 100) / 100).toString();

  const { presets, upsert: upsertPreset, remove: removePreset, reset: resetPresets } = usePresets();
  const { papers, setPapers, reset: resetPapers } = usePapers();

  const [paperId, setPaperId] = useState<string>(papers[0]?.id ?? "23x36");
  const [paperKey, setPaperKey] = useState<PaperKey>("art-card-300");
  const [jobs, setJobs] = useState<TrayJob[]>([]);
  const [jobMeta, setJobMeta] = useState<Record<string, PerProductMeta>>({});
  const [dragOver, setDragOver] = useState(false);
  const dragJobRef = useRef<string | null>(null);
  

  const [editingPreset, setEditingPreset] = useState<Preset | null>(null);
  const [presetOpen, setPresetOpen] = useState(false);
  const [papersOpen, setPapersOpen] = useState(false);

  const sheet = papers.find((p) => p.id === paperId) ?? papers[0];
  const gripper = 0.5;
  const baseJobs = useMemo(() => jobs.filter((j) => j.fillMode !== "partial"), [jobs]);
  const fillJobs = useMemo(() => jobs.filter((j) => j.fillMode === "partial"), [jobs]);

  // Default meta = 4/4 both sides, no finishing
  const getMeta = (id: string): PerProductMeta =>
    jobMeta[id] ?? { colors: "4/4", sides: "both" };
  const updateMeta = (id: string, next: PerProductMeta) =>
    setJobMeta((m) => ({ ...m, [id]: next }));

  // ----- engine -----
  const result: ComboResult | null = useMemo(() => {
    if (baseJobs.length === 0 || !sheet) return null;
    return calcCombo({
      sheetW: sheet.w,
      sheetH: sheet.h,
      gripper,
      jobs: baseJobs,
      stocks: [{ id: sheet.id, w: sheet.w, h: sheet.h, label: sheet.label }],
    });
  }, [baseJobs, sheet?.id, sheet?.w, sheet?.h, sheet?.label]);

  const compare = useMemo(() => {
    if (!result || jobs.length === 0) return null;
    return compareCost({
      jobs: baseJobs, comboResult: result, rates, paper: paperKey, platesPerJob: 4, gripper,
    });
  }, [baseJobs, result, rates, paperKey]);

  // Per-product cost allocation — Phase 1 engine
  const allocation = useMemo(() => {
    if (!result || baseJobs.length === 0 || result.unfitted.length > 0) return null;
    const metaByJob: Record<string, AllocJobMeta> = {};
    for (const j of baseJobs) {
      const m = getMeta(j.id);
      metaByJob[j.id] = {
        jobId: j.id,
        colors: m.colors,
        sides: m.sides,
        finishing: m.finishing,
      };
    }
    return allocateCombo({
      result,
      rates,
      paper: paperKey,
      gripper,
      jobsMeta: metaByJob,
    });
  }, [result, baseJobs, rates, paperKey, jobMeta]);

  const baseEmptySlots: EmptySlot[] = useMemo(
    () => (result ? computeEmptySlots(result, gripper) : []),
    [result, gripper]
  );

  const fillAllocation = useMemo(
    () =>
      result
        ? allocateFillJobs({
            baseSlots: baseEmptySlots,
            totalSheets: result.totalSheets,
            jobs: fillJobs,
          })
        : null,
    [result, baseEmptySlots, fillJobs]
  );

  const remainingSlotsBySheet = useMemo<EmptySlot[][]>(() => {
    if (!result) return [];
    if (fillAllocation) return fillAllocation.remainingSlotsBySheet;
    const merged = mergeAdjacentSlots(baseEmptySlots);
    return Array.from({ length: result.totalSheets }, () => merged.map((slot) => ({ ...slot })));
  }, [result, fillAllocation, baseEmptySlots]);

  const fillPlacementsBySheet = fillAllocation?.fillPlacementsBySheet ?? [];
  const fillJobMap = useMemo(
    () => new Map(fillAllocation?.jobs.map((job) => [job.job.id, job]) ?? []),
    [fillAllocation]
  );

  const fills = useMemo<PresetFill[]>(() => {
    if (!result || baseJobs.length === 0 || result.unfitted.length > 0) return [];
    if (remainingSlotsBySheet.every((slots) => slots.length === 0)) return [];

    return presets
      .map<PresetFill | null>((p) => {
        const job: ComboJob = {
          id: p.id,
          name: bn ? p.nameBn : p.nameEn,
          pieceW: p.pieceW,
          pieceH: p.pieceH,
          qty: p.defaultQty,
          bleed: 0.125,
          rotate: true,
          color: p.color,
        };
        const capacity = measureFillCapacity(remainingSlotsBySheet, job);
        if (capacity.totalFits <= 0) return null;
        return {
          preset: p,
          maxFits: capacity.totalFits,
          perSheetCapacities: capacity.perSheetCapacities,
          sheetsUsed: capacity.sheetsUsed,
          suggestedQty: Math.min(p.defaultQty, capacity.totalFits),
          score: capacity.totalFits * p.pieceW * p.pieceH,
        };
      })
      .filter((x): x is PresetFill => x !== null)
      .sort((a, b) => b.score - a.score || b.maxFits - a.maxFits || a.sheetsUsed - b.sheetsUsed);
  }, [result, remainingSlotsBySheet, presets, baseJobs.length, bn]);

  // Presets that don't fit anywhere — explain why (largest available slot vs needed size)
  const noFits = useMemo<PresetNoFit[]>(() => {
    if (!result || baseJobs.length === 0 || result.unfitted.length > 0) return [];
    if (remainingSlotsBySheet.every((slots) => slots.length === 0)) return [];
    const fitIds = new Set(fills.map((f) => f.preset.id));
    const allSlots = remainingSlotsBySheet.flat();
    if (allSlots.length === 0) return [];
    const largest = allSlots.reduce(
      (best, s) => (s.w * s.h > best.w * best.h ? s : best),
      allSlots[0]
    );
    const bleed = 0.125;
    return presets
      .filter((p) => !fitIds.has(p.id))
      .map<PresetNoFit>((p) => ({
        preset: p,
        neededW: p.pieceW + bleed * 2,
        neededH: p.pieceH + bleed * 2,
        largestSlotW: largest.w,
        largestSlotH: largest.h,
      }));
  }, [result, remainingSlotsBySheet, presets, baseJobs.length, fills]);


  const adviceFills = useMemo(
    () =>
      fills.map((f) => ({
        job: {
          id: f.preset.id,
          name: bn ? f.preset.nameBn : f.preset.nameEn,
          pieceW: f.preset.pieceW,
          pieceH: f.preset.pieceH,
          qty: 0,
          bleed: 0.125,
          rotate: true,
          color: f.preset.color,
        } as ComboJob,
        fitsPerSheet: Math.max(...f.perSheetCapacities, 0),
        totalFits: f.maxFits,
        coverageOfQty: 0,
      })),
    [fills, bn]
  );

  const alternatives: Alternative[] = useMemo(() => {
    if (!result || !sheet) return [];
    if (result.unfitted.length === 0) return [];
      return buildAlternatives({
      jobs: baseJobs, currentPaperId: sheet.id, papers, gripper, rates, paperKey,
    });
  }, [result, baseJobs, sheet?.id, papers, rates, paperKey]);

  const variants = useMemo<LayoutVariant[]>(() => {
    if (!result || !sheet || baseJobs.length === 0 || result.unfitted.length > 0) return [];
    return buildLayoutVariants({
      jobs: baseJobs,
      sheetW: sheet.w,
      sheetH: sheet.h,
      sheetId: sheet.id,
      sheetLabel: sheet.label,
      gripper,
      rates,
      paperKey,
      maxVariants: 4,
    });
  }, [result, baseJobs, sheet?.id, sheet?.w, sheet?.h, sheet?.label, rates, paperKey]);

  const advice = useMemo(
    () => buildAdvice({ jobs, result, fills: adviceFills, compare, bn }),
    [jobs, result, adviceFills, compare, bn]
  );


  // ----- actions -----
  function addPreset(presetId: string) {
    const p = presets.find((x) => x.id === presetId);
    if (!p) return;
    const id = `${p.id}-${Date.now()}`;
    setJobs((prev) => [
      ...prev,
      {
        id, name: bn ? p.nameBn : p.nameEn,
        pieceW: p.pieceW, pieceH: p.pieceH,
        qty: p.defaultQty, bleed: 0.125,
        rotate: true, grain: "free",
        color: p.color || JOB_COLORS[prev.length % JOB_COLORS.length],
      },
    ]);
  }
  const removeJob = (id: string) => setJobs((prev) => prev.filter((j) => j.id !== id));
  const setQty = (id: string, qty: number) =>
    setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, qty: Math.max(1, qty) } : j)));

  function addFillFromPreset(presetId: string, qty: number) {
    const p = presets.find((x) => x.id === presetId);
    if (!p || qty <= 0) return;
    setJobs((prev) => {
      const presetName = bn ? p.nameBn : p.nameEn;
      const existing = prev.find(
        (j) => j.fillMode === "partial" && j.sourcePresetId === p.id
      );
      if (existing) {
        return prev.map((j) => (j.id === existing.id ? { ...j, qty } : j));
      }
      return [
        ...prev,
        {
          id: `${p.id}-${Date.now()}`,
          name: presetName,
          pieceW: p.pieceW,
          pieceH: p.pieceH,
          qty,
          bleed: 0.125,
          rotate: true,
          grain: "free",
          fillMode: "partial",
          sourcePresetId: p.id,
          color: p.color || JOB_COLORS[prev.length % JOB_COLORS.length],
        },
      ];
    });
  }

  function addCustom(w: number, h: number, qty: number) {
    setJobs((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        name: bn ? `কাস্টম ${w}×${h}` : `Custom ${w}×${h}`,
        pieceW: w, pieceH: h, qty, bleed: 0.125,
        rotate: true, grain: "free",
        color: JOB_COLORS[prev.length % JOB_COLORS.length],
      },
    ]);
  }

  function applyShrink(alt: Extract<Alternative, { kind: "shrink" }>) {
    setJobs((prev) => prev.map((j) =>
      j.id === alt.jobId ? { ...j, pieceW: alt.newW, pieceH: alt.newH } : j
    ));
  }

  function applyVariant(v: LayoutVariant) {
    // Re-order base jobs to match variant; preserve fill jobs at end.
    setJobs((prev) => {
      const fills = prev.filter((j) => j.fillMode === "partial");
      const baseMap = new Map(prev.filter((j) => j.fillMode !== "partial").map((j) => [j.id, j]));
      const reordered: TrayJob[] = [];
      for (const vj of v.jobs) {
        const original = baseMap.get(vj.id);
        if (original) reordered.push({ ...original, rotate: vj.rotate });
      }
      // append any base jobs that weren't in the variant (shouldn't normally happen)
      for (const [, j] of baseMap) {
        if (!v.jobs.find((vj) => vj.id === j.id)) reordered.push(j);
      }
      return [...reordered, ...fills];
    });
  }


  return (
    <div className={cn("min-h-[calc(100dvh-4rem)]", bn && "font-bn")}>
      <div className="container pt-3"><PromoteBanner /></div>
      {/* Title bar */}
      <div className="border-b border-border bg-surface/40">
        <div className="container py-3 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h1 className="font-display text-lg md:text-xl font-bold tracking-tight">
              {bn ? "সান প্রেস ট্রে" : "Sun Press Tray"}
            </h1>
            <p className="text-[11px] md:text-xs text-muted-foreground">
              {bn ? "পণ্য বাছুন → কাগজে ছাড়ুন → হিসাব পান"
                  : "Pick a product → drop on the sheet → see the cost"}
            </p>
          </div>
          {jobs.length > 0 && (
            <button onClick={() => setJobs([])}
              className="text-xs text-muted-foreground hover:text-destructive underline">
              {bn ? "সব মুছুন" : "Clear all"}
            </button>
          )}
        </div>
      </div>

      <div className="container py-4 grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)_340px] gap-4">
        {/* ============ LEFT: Product Library ============ */}
        <aside className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">
              {bn ? "পণ্য বাছুন" : "Pick a product"}
            </h2>
            <button onClick={resetPresets}
              title={bn ? "ডিফল্টে ফেরান" : "Reset"}
              className="text-muted-foreground hover:text-foreground">
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
            {presets.map((p) => (
              <div key={p.id}
                draggable
                onDragStart={(e) => {
                  dragJobRef.current = p.id;
                  e.dataTransfer.effectAllowed = "copy";
                }}
                className="group relative flex items-center gap-2 rounded-lg border-2 border-border bg-surface p-2.5 hover:border-primary hover:bg-primary/5 transition cursor-grab active:cursor-grabbing"
                style={{ borderLeftColor: p.color, borderLeftWidth: 4 }}
              >
                <button onClick={() => addPreset(p.id)} className="flex flex-1 items-center gap-2 text-left min-w-0">
                  <span className="text-2xl shrink-0">{p.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold truncate">{bn ? p.nameBn : p.nameEn}</div>
                    <div className="text-[10px] text-muted-foreground font-mono">{p.pieceW}×{p.pieceH}″</div>
                  </div>
                  <Plus className="h-4 w-4 text-muted-foreground group-hover:text-primary shrink-0" />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); setEditingPreset(p); setPresetOpen(true); }}
                  title={bn ? "সম্পাদনা" : "Edit"}
                  className="absolute top-1 right-1 h-5 w-5 grid place-items-center rounded text-muted-foreground/60 hover:text-primary hover:bg-primary/10 opacity-0 group-hover:opacity-100 transition"
                >
                  <Pencil className="h-3 w-3" />
                </button>
              </div>
            ))}
            <button
              onClick={() => { setEditingPreset(null); setPresetOpen(true); }}
              className="rounded-lg border-2 border-dashed border-border bg-surface p-2.5 text-sm font-medium text-muted-foreground hover:border-primary hover:text-primary transition flex items-center justify-center gap-1.5"
            >
              <Plus className="h-4 w-4" />
              {bn ? "নতুন পণ্য" : "New product"}
            </button>
            <CustomAdd onAdd={addCustom} bn={bn} />
          </div>
        </aside>

        {/* ============ CENTER: Sheet Canvas ============ */}
        <section className="space-y-3 min-w-0">
          {/* Sheet + paper picker */}
          <div className="flex flex-wrap gap-2 items-center text-sm">
            <label className="text-muted-foreground text-xs">{bn ? "কাগজ:" : "Paper:"}</label>
            <select value={paperId}
              onChange={(e) => setPaperId(e.target.value)}
              className="rounded-md border border-border bg-surface px-2 py-1 text-sm">
              {papers.map((s) => (<option key={s.id} value={s.id}>{s.label}</option>))}
            </select>
            <button onClick={() => setPapersOpen(true)}
              title={bn ? "কাগজ সম্পাদনা" : "Edit papers"}
              className="h-7 w-7 grid place-items-center rounded border border-border text-muted-foreground hover:text-primary hover:border-primary">
              <Settings className="h-3.5 w-3.5" />
            </button>

            <label className="text-muted-foreground text-xs ml-2">{bn ? "ধরন:" : "Type:"}</label>
            <select value={paperKey}
              onChange={(e) => setPaperKey(e.target.value as PaperKey)}
              className="rounded-md border border-border bg-surface px-2 py-1 text-sm">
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
              if (dragJobRef.current) { addPreset(dragJobRef.current); dragJobRef.current = null; }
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
            ) : sheet ? (
              <SheetPreview
                result={result}
                sheet={sheet}
                gripper={gripper}
                bn={bn}
                remainingSlotsBySheet={remainingSlotsBySheet}
                fillPlacementsBySheet={fillPlacementsBySheet}
                fillJobMap={fillJobMap}
              />
            ) : null}
          </div>

          {/* Job chips with qty editor + per-job ups */}
          {jobs.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {bn ? "শিটে যা আছে" : "On the sheet"}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {jobs.map((j) => {
                  const fillMeta = fillJobMap.get(j.id);
                  const pj = result?.perJob.find((p) => p.job.id === j.id);
                  const produced = fillMeta?.allocatedQty ?? (pj ? pj.upsPerSheet * result!.totalSheets : 0);
                  const fits = fillMeta ? fillMeta.allocatedQty > 0 : Boolean(pj && pj.upsPerSheet > 0);
                  return (
                    <div key={j.id}
                      className="rounded-lg border border-border bg-surface p-2"
                      style={{ borderLeftColor: j.color, borderLeftWidth: 4 }}>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium truncate">{j.name}</div>
                          <div className="text-[10px] text-muted-foreground font-mono">{j.pieceW}×{j.pieceH}″</div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button onClick={() => setQty(j.id, j.qty - 100)}
                            className="h-7 w-7 grid place-items-center rounded border border-border hover:bg-muted">
                            <Minus className="h-3 w-3" />
                          </button>
                          <Input type="number" value={j.qty}
                            onChange={(e) => setQty(j.id, Number(e.target.value))}
                            className="h-7 w-20 text-center text-sm px-1" />
                          <button onClick={() => setQty(j.id, j.qty + 100)}
                            className="h-7 w-7 grid place-items-center rounded border border-border hover:bg-muted">
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <button onClick={() => removeJob(j.id)}
                          className="h-7 w-7 grid place-items-center rounded text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      {j.fillMode !== "partial" && (
                        <div className="mt-1.5 flex items-center justify-between gap-2">
                          <span className="text-[10px] text-muted-foreground">
                            {bn ? "রং ও ফিনিশিং:" : "Colors & finishing:"}
                          </span>
                          <PerProductColorPicker
                            meta={getMeta(j.id)}
                            onChange={(next) => updateMeta(j.id, next)}
                            bn={bn}
                          />
                        </div>
                      )}
                      {(pj || fillMeta) && (
                        <div className="mt-1.5 text-[11px] flex flex-wrap gap-x-3 gap-y-0.5">
                          {fits ? (
                            <>
                              {fillMeta ? (
                                <span className="text-muted-foreground">
                                  <span className="font-semibold text-foreground">{fillMeta.sheetsUsed}</span>/{result?.totalSheets ?? 0} {bn ? "শিটে বসেছে" : "sheets used"}
                                </span>
                              ) : (
                                <span className="text-muted-foreground">
                                  <span className="font-semibold text-foreground">{pj!.upsPerSheet}</span> /{bn ? "শিট" : "sheet"}
                                </span>
                              )}
                              <span className="text-muted-foreground">
                                = <span className="font-semibold text-foreground">{produced}</span> {bn ? "ছাপা" : "printed"}
                              </span>
                              {fillMeta ? (
                                fillMeta.capacity > j.qty ? (
                                  <span className="text-success">✓ {bn ? "যতটুকু দরকার ততটুকুই বসেছে" : "only requested qty allocated"}</span>
                                ) : fillMeta.allocatedQty < j.qty ? (
                                  <span className="text-warning">{bn ? `আরো ${j.qty - fillMeta.allocatedQty} টি জায়গা পায়নি` : `${j.qty - fillMeta.allocatedQty} could not fit`}</span>
                                ) : (
                                  <span className="text-success">✓ {bn ? "ঠিকঠাক" : "exact"}</span>
                                )
                              ) : pj!.surplus > 0 ? (
                                <span className="text-warning">+{pj!.surplus} {bn ? "উদ্বৃত্ত" : "extra"}</span>
                              ) : (
                                <span className="text-success">✓ {bn ? "ঠিকঠাক" : "exact"}</span>
                              )}
                            </>
                          ) : (
                            <span className="text-destructive">⚠ {bn ? "এই কাগজে ফিট হচ্ছে না" : "Doesn't fit on this paper"}</span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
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

          <div className="space-y-2">
            <StatRow icon="📄" label={bn ? "শিট লাগবে" : "Sheets needed"}
              value={result ? `${result.totalSheets}` : "—"} suffix={bn ? "টা" : ""} />
            <StatRow icon="✂️" label={bn ? "কাগজ ব্যবহার" : "Paper usage"}
              value={result ? `${result.utilizationPct.toFixed(0)}%` : "—"}
              tone={result && result.utilizationPct >= 75 ? "good" : "warn"} />
            <StatRow icon="💰" label={bn ? "সাশ্রয়" : "Saved"}
              value={compare ? `${Math.max(0, compare.savingsPct).toFixed(0)}%` : "—"} tone="good"
              hint={compare ? (bn ? `আলাদা ছাপলে ${compare.separate.totalSheets} শিট লাগত`
                                  : `Separately would need ${compare.separate.totalSheets} sheets`) : undefined} />
            <StatRow icon="💵" label={bn ? "মোট খরচ" : "Total cost"}
              value={allocation ? `৳${Math.round(allocation.grandTotal).toLocaleString()}` : compare ? `৳${Math.round(compare.combo.total).toLocaleString()}` : "—"} big />
          </div>

          {/* Per-product cost breakdown — Phase 1-5 */}
          {allocation && allocation.perProduct.length > 0 && (
            <PerProductCostTable allocation={allocation} bn={bn} />
          )}

          {/* Advice */}
          <div className={cn(
            "rounded-xl border-2 p-3",
            advice.tone === "good" && "border-success/40 bg-success/5",
            advice.tone === "info" && "border-primary/40 bg-primary/5",
            advice.tone === "warn" && "border-warning/40 bg-warning/5",
            advice.tone === "error" && "border-destructive/40 bg-destructive/5"
          )}>
            <div className="flex items-center gap-2 mb-1.5">
              {advice.tone === "good" && <Check className="h-4 w-4 text-success" />}
              {advice.tone === "info" && <Sparkles className="h-4 w-4 text-primary" />}
              {(advice.tone === "warn" || advice.tone === "error") && (
                <AlertTriangle className={cn("h-4 w-4",
                  advice.tone === "warn" ? "text-warning" : "text-destructive")} />
              )}
              <h3 className="font-semibold text-sm">{advice.title}</h3>
            </div>
            <p className="text-sm leading-relaxed text-foreground/80">{advice.body}</p>
          </div>

          {/* Alternatives — only when something doesn't fit */}
          {alternatives.length > 0 && (
            <div className="rounded-xl border-2 border-primary/30 bg-primary/5 p-3 space-y-2">
              <h3 className="text-xs font-semibold text-primary uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                {bn ? "বিকল্প সমাধান" : "Alternatives"}
              </h3>
              <div className="space-y-1.5">
                {alternatives.map((alt, i) => {
                  if (alt.kind === "bigger-paper") {
                    return (
                      <button key={i} onClick={() => setPaperId(alt.paperId)}
                        className="w-full text-left rounded-md border border-border bg-background hover:border-primary hover:bg-primary/5 px-2.5 py-2 transition">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <ArrowLeftRight className="h-3.5 w-3.5 text-primary shrink-0" />
                          {bn ? `${alt.paperLabel} কাগজে নিন` : `Switch to ${alt.paperLabel}`}
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-0.5 ml-5">
                          {alt.sheets} {bn ? "শিট" : "sheets"} · ৳{Math.round(alt.cost).toLocaleString()}
                        </div>
                      </button>
                    );
                  }
                  if (alt.kind === "split") {
                    return (
                      <div key={i} className="rounded-md border border-border bg-background px-2.5 py-2">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <Scissors className="h-3.5 w-3.5 text-primary shrink-0" />
                          {bn ? "আলাদা শিটে ছাপুন" : "Print separately"}
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-0.5 ml-5 leading-relaxed">
                          {bn
                            ? `কম্বো: ${alt.fittingNames.join(", ")} (${alt.comboSheets} শিট) + আলাদা: ${alt.separateNames.join(", ")} (${alt.separateSheets} শিট) = মোট ${alt.totalSheets} শিট · ৳${Math.round(alt.totalCost).toLocaleString()}`
                            : `Combo: ${alt.fittingNames.join(", ")} (${alt.comboSheets} sh) + Separate: ${alt.separateNames.join(", ")} (${alt.separateSheets} sh) = ${alt.totalSheets} sh · ৳${Math.round(alt.totalCost).toLocaleString()}`}
                        </div>
                      </div>
                    );
                  }
                  // shrink
                  return (
                    <button key={i} onClick={() => applyShrink(alt)}
                      className="w-full text-left rounded-md border border-border bg-background hover:border-primary hover:bg-primary/5 px-2.5 py-2 transition">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <Maximize2 className="h-3.5 w-3.5 text-primary shrink-0" />
                        {bn ? `${alt.jobName} সাইজ কমান` : `Shrink ${alt.jobName}`}
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-0.5 ml-5">
                        {alt.oldW}×{alt.oldH}″ → <span className="font-semibold text-foreground">{alt.newW}×{alt.newH}″</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Layout variants — same paper, different arrangements */}
          {variants.length > 0 && (
            <div className="rounded-xl border-2 border-accent/40 bg-accent/5 p-3 space-y-2">
              <h3 className="text-xs font-semibold text-accent uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                {bn ? "বিকল্প সাজানো" : "Other arrangements"}
                <span className="text-[10px] font-normal text-muted-foreground normal-case">
                  ({bn ? `${variants.length} টি` : variants.length})
                </span>
              </h3>
              <div className="space-y-1.5">
                {variants.map((v) => {
                  const cur = result!;
                  const sheetDiff = v.result.totalSheets - cur.totalSheets;
                  const better = sheetDiff < 0 || (sheetDiff === 0 && v.result.utilizationPct > cur.utilizationPct);
                  return (
                    <button
                      key={v.id}
                      onClick={() => applyVariant(v)}
                      className="w-full text-left rounded-md border border-border bg-background hover:border-accent hover:bg-accent/5 transition p-2 flex items-center gap-2.5"
                    >
                      <MiniSheetPreview variant={v} />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold truncate">
                          {bn ? v.labelBn : v.label}
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-0.5 font-mono tabular-nums">
                          {v.result.totalSheets} {bn ? "শিট" : "sh"}
                          {" · "}
                          {v.result.utilizationPct.toFixed(0)}%
                          {v.cost > 0 && (
                            <> {" · "} ৳{Math.round(v.cost).toLocaleString()}</>
                          )}
                        </div>
                      </div>
                      {better && (
                        <span className="shrink-0 text-[10px] font-semibold text-success bg-success/10 px-1.5 py-0.5 rounded">
                          {bn ? "ভাল" : "better"}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-muted-foreground leading-relaxed">
                {bn
                  ? "ক্লিক করলে শিটে সেইভাবে সাজানো হবে — কোনো পণ্য মুছবে না।"
                  : "Click to apply — products stay, only the order/rotation changes."}
              </p>
            </div>
          )}



          {/* Fill empty space — only when nothing is unfitted */}
          {result && result.unfitted.length === 0 && (fills.length > 0 || noFits.length > 0) && (
            <div className="rounded-lg border border-border bg-surface/40 p-3">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                {bn ? "খালি জায়গা ভরুন" : "Fill empty space"}
              </h3>
              {fills.length > 0 && (
                <div className="space-y-1.5">
                  {fills.map((f) => {
                    const name = bn ? f.preset.nameBn : f.preset.nameEn;
                    const maxPerSheet = Math.max(...f.perSheetCapacities, 0);
                    return (
                      <button
                        key={f.preset.id}
                        onClick={() => addFillFromPreset(f.preset.id, f.maxFits)}
                        className="w-full rounded-md border border-border bg-background px-2.5 py-2 text-left hover:border-primary hover:bg-primary/5 transition"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="min-w-0 flex-1 flex items-center gap-1.5">
                            <span className="text-base shrink-0">{f.preset.emoji}</span>
                            <span className="truncate font-medium">+ {name}</span>
                            <span className="text-[10px] text-muted-foreground font-mono shrink-0">
                              {f.preset.pieceW}×{f.preset.pieceH}″
                            </span>
                          </span>
                          <span className="shrink-0 text-right">
                            <span className="block text-sm font-semibold text-primary">{f.maxFits} {bn ? "টি বসবে" : "fit"}</span>
                            <span className="block text-[10px] text-muted-foreground font-mono">
                              {f.sheetsUsed} {bn ? "শিটে" : "sheets"} · {maxPerSheet}/{bn ? "শিট" : "sh"}
                            </span>
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
              <p className="mt-2 text-[10px] text-muted-foreground leading-relaxed">
                {bn
                  ? `টিপ: ক্লিক করলে যোগ হবে। পরে চিপ থেকে পরিমাণ কমালে শুধু সেইটুকুই বসবে — বাকি শিট বদলাবে না।`
                  : `Tip: click to add. Lower the qty on the chip later and only that many will print — base sheets stay the same.`}
              </p>

              {noFits.length > 0 && (
                <details className="mt-3 border-t border-border pt-2">
                  <summary className="text-[11px] font-semibold text-muted-foreground cursor-pointer">
                    {bn ? `কেন বসছে না (${noFits.length})` : `Doesn't fit (${noFits.length})`}
                  </summary>
                  <ul className="mt-1.5 space-y-1">
                    {noFits.map((nf) => {
                      const name = bn ? nf.preset.nameBn : nf.preset.nameEn;
                      const need = `${fmt2(nf.neededW)}×${fmt2(nf.neededH)}″`;
                      const got = `${fmt2(nf.largestSlotW)}×${fmt2(nf.largestSlotH)}″`;
                      return (
                        <li key={nf.preset.id} className="text-[11px] text-muted-foreground leading-snug flex items-start gap-1.5">
                          <span className="shrink-0">{nf.preset.emoji}</span>
                          <span>
                            <span className="font-medium text-foreground">{name}</span>{" "}
                            <span className="font-mono">{nf.preset.pieceW}×{nf.preset.pieceH}″</span>
                            {" — "}
                            {bn
                              ? `লাগে ${need} জায়গা, সবচেয়ে বড় খালি স্লট মাত্র ${got}`
                              : `needs ${need}, biggest free slot is only ${got}`}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </details>
              )}
            </div>
          )}


          {compare && jobs.length > 0 && result?.unfitted.length === 0 && (
            <Link to="/quotation"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground px-4 py-2.5 text-sm font-semibold hover:bg-primary/90 transition">
              {bn ? "কোটেশন বানান" : "Build quotation"}
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </aside>
      </div>

      {/* Edit dialogs */}
      <EditPresetDialog
        open={presetOpen}
        onOpenChange={setPresetOpen}
        preset={editingPreset}
        onSave={upsertPreset}
        onDelete={editingPreset ? removePreset : undefined}
        bn={bn}
      />
      <EditPapersDialog
        open={papersOpen}
        onOpenChange={setPapersOpen}
        papers={papers}
        onSave={(next) => { setPapers(next); if (!next.find((p) => p.id === paperId)) setPaperId(next[0]?.id ?? ""); }}
        onReset={resetPapers}
        bn={bn}
      />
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
        <span className={cn(
          "font-display font-bold tabular-nums",
          big ? "text-xl" : "text-lg",
          tone === "good" && "text-success",
          tone === "warn" && "text-warning"
        )}>
          {value}{suffix && <span className="text-xs font-normal ml-1 text-muted-foreground">{suffix}</span>}
        </span>
      </div>
      {hint && <p className="text-[10px] text-muted-foreground mt-1">{hint}</p>}
    </div>
  );
}

function SheetPreview({
  result,
  sheet: _sheet,
  gripper,
  bn,
  remainingSlotsBySheet,
  fillPlacementsBySheet,
  fillJobMap,
}: {
  result: ComboResult | null;
  sheet: { w: number; h: number };
  gripper: number;
  bn: boolean;
  remainingSlotsBySheet: EmptySlot[][];
  fillPlacementsBySheet: { x: number; y: number; w: number; h: number; jobId: string; rotated: boolean }[][];
  fillJobMap: FillPreviewJobMap;
}) {
  const [zoom, setZoom] = useState(1);
  const [sheetIdx, setSheetIdx] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const pinchRef = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [containerW, setContainerW] = useState(560);

  useEffect(() => {
    if (!scrollRef.current) return;
    const el = scrollRef.current;
    const measure = () => setContainerW(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fmt = (v: number) => (Math.round(v * 100) / 100).toString();
  const slotLabel = (w: number, h: number) =>
    bn ? `${fmt(w)}″ × ${fmt(h)}″` : `${fmt(w)}″ × ${fmt(h)}″`;

  const jobSignature = [
    result?.perJob.map((p) => `${p.job.id}:${p.job.qty}`).join("|") ?? "",
    ...Array.from(fillJobMap.values()).map((job) => `${job.job.id}:${job.requestedQty}:${job.allocatedQty}`),
  ].join("|");

  useEffect(() => {
    setSheetIdx(0);
  }, [jobSignature]);

  useEffect(() => {
    if (!result) {
      setSheetIdx(0);
      return;
    }
    setSheetIdx((idx) => Math.min(idx, Math.max(0, result.totalSheets - 1)));
  }, [result]);

  if (!result || !result.sheets[0]) {
    return <div className="p-8 text-center text-sm text-muted-foreground">...</div>;
  }
  const currentSheet = result.sheets[sheetIdx] ?? result.sheets[0];
  const fillPlacements = fillPlacementsBySheet[sheetIdx] ?? [];
  const mergedPlacements = [...currentSheet.placements, ...fillPlacements];
  const visibleSlots = remainingSlotsBySheet[sheetIdx] ?? [];
  const W = currentSheet.stockW || result.chosenStock.w;
  const H = currentSheet.stockH || result.chosenStock.h;
  // Responsive: fit fully inside the actual scroll container (minus its padding),
  // so left/right edges never crop. Zoom only enlarges past base-fit.
  const PAD = 24; // matches p-3 on the scroll container
  const availW = Math.max(160, containerW - PAD);
  const maxH = 460;
  const baseScale = Math.min(availW / W, maxH / H);
  const scale = baseScale * zoom;
  const vw = W * scale, vh = H * scale;

  const clamp = (z: number) => Math.max(0.4, Math.min(3, z));

  // largest rect per jobId — only that one shows the name (avoid repetition)
  const labelRectIdx = new Map<string, number>();
  mergedPlacements.forEach((p, i) => {
    const cur = labelRectIdx.get(p.jobId);
    if (cur === undefined) { labelRectIdx.set(p.jobId, i); return; }
    const prev = mergedPlacements[cur];
    if (p.w * p.h > prev.w * prev.h) labelRectIdx.set(p.jobId, i);
  });

  function handleWheel(e: React.WheelEvent) {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    setZoom((z) => clamp(z + (e.deltaY < 0 ? 0.15 : -0.15)));
  }
  function handleTouchMove(e: React.TouchEvent) {
    if (e.touches.length !== 2) return;
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    const dist = Math.hypot(dx, dy);
    if (pinchRef.current != null) {
      const ratio = dist / pinchRef.current;
      setZoom((z) => clamp(z * ratio));
    }
    pinchRef.current = dist;
  }

  return (
    <div className="p-3 flex flex-col items-center gap-2 w-full">
      {/* Zoom controls */}
      <div className="w-full flex items-center justify-between gap-2 text-xs">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-muted-foreground font-mono truncate">
            {W}″ × {H}″
          </span>
          <div className="flex items-center gap-1 rounded-md border border-border bg-background px-1 py-1">
            <button
              onClick={() => setSheetIdx((idx) => Math.max(0, idx - 1))}
              disabled={sheetIdx === 0}
              className="h-6 w-6 grid place-items-center rounded hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed"
              title={bn ? "আগের শিট" : "Previous sheet"}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="px-1 text-[11px] font-mono tabular-nums text-muted-foreground">
              {bn ? "শিট" : "sheet"} {sheetIdx + 1}/{result.totalSheets}
            </span>
            <button
              onClick={() => setSheetIdx((idx) => Math.min(result.totalSheets - 1, idx + 1))}
              disabled={sheetIdx >= result.totalSheets - 1}
              className="h-6 w-6 grid place-items-center rounded hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed"
              title={bn ? "পরের শিট" : "Next sheet"}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button onClick={() => setZoom((z) => clamp(z - 0.2))}
            className="h-7 w-7 grid place-items-center rounded border border-border hover:bg-muted"
            title={bn ? "ছোট করুন" : "Zoom out"}>
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => setZoom(1)}
            className="h-7 px-2 rounded border border-border hover:bg-muted font-mono tabular-nums text-[11px]"
            title={bn ? "ফিট" : "Fit"}>
            {Math.round(zoom * 100)}%
          </button>
          <button onClick={() => setZoom((z) => clamp(z + 0.2))}
            className="h-7 w-7 grid place-items-center rounded border border-border hover:bg-muted"
            title={bn ? "বড় করুন" : "Zoom in"}>
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="w-full min-h-[360px] md:min-h-[420px] max-h-[70dvh] overflow-auto rounded border border-border bg-muted/30 p-3 flex items-start justify-center"
        onWheel={handleWheel}
        onTouchStart={() => { pinchRef.current = null; }}
        onTouchMove={handleTouchMove}
        onTouchEnd={() => { pinchRef.current = null; }}
      >
        <svg width={vw} height={vh} className="rounded border border-border bg-white shadow-sm shrink-0">
          <defs>
            {mergedPlacements.map((p, i) => (
              <clipPath key={i} id={`tray-clip-${i}`}>
                <rect x={p.x * scale + 2} y={p.y * scale + 2}
                  width={Math.max(0, p.w * scale - 4)} height={Math.max(0, p.h * scale - 4)} />
              </clipPath>
            ))}
          </defs>

          {/* gripper */}
          <rect x={0} y={0} width={vw} height={gripper * scale} fill="#fef3c7" stroke="#f59e0b" strokeWidth={0.5} />
          <text x={vw / 2} y={Math.max(8, gripper * scale * 0.7)} textAnchor="middle" fontSize={9} fill="#92400e">gripper</text>

          {(() => {
            const largestIdx = visibleSlots.reduce(
              (bi, s, i) => (s.w * s.h > visibleSlots[bi].w * visibleSlots[bi].h ? i : bi),
              0
            );
            return visibleSlots.map((slot, i) => {
              const slotW = slot.w * scale;
              const slotH = slot.h * scale;
              const slotId = `${slot.kind}-${i}`;
              const isSelected = selectedSlot === slotId;
              const dimText = slotLabel(slot.w, slot.h);
              const isLargest = i === largestIdx && visibleSlots.length > 0 && slot.w * slot.h > 4;
              const showDim = slotW > 70 && slotH > 22;
              const showKindLabel = slotW > 90 && slotH > 44;
              return (
                <g
                  key={`remaining-slot-${i}`}
                  onClick={(e) => { e.stopPropagation(); setSelectedSlot(isSelected ? null : slotId); }}
                  style={{ cursor: "pointer" }}
                >
                  <rect
                    x={slot.x * scale}
                    y={slot.y * scale}
                    width={slotW}
                    height={slotH}
                    fill={isLargest ? "hsl(var(--accent))" : "hsl(var(--muted-foreground))"}
                    fillOpacity={isSelected ? 0.22 : isLargest ? 0.16 : 0.08}
                    stroke={isLargest ? "hsl(var(--accent))" : "hsl(var(--muted-foreground))"}
                    strokeOpacity={isSelected ? 0.9 : isLargest ? 0.8 : 0.45}
                    strokeDasharray="6 4"
                    strokeWidth={isSelected || isLargest ? 1.5 : 1}
                  >
                    <title>
                      {`${slot.kind === "band" ? (bn ? "খালি জায়গা" : "Empty space") : (bn ? "খালি স্লট" : "Open slot")} — ${dimText}${isLargest ? (bn ? " (সবচেয়ে বড়)" : " (largest)") : ""}`}
                    </title>
                  </rect>
                  {showKindLabel && (
                    <text
                      x={(slot.x + slot.w / 2) * scale}
                      y={(slot.y + slot.h / 2) * scale - 6}
                      textAnchor="middle"
                      fontSize={10}
                      fill="hsl(var(--muted-foreground))"
                      fontStyle="italic"
                      style={{ pointerEvents: "none" }}
                    >
                      {slot.kind === "band"
                        ? (bn ? "খালি জায়গা" : "Empty space")
                        : (bn ? "খালি স্লট" : "Open slot")}
                    </text>
                  )}
                  {showDim && (
                    <text
                      x={(slot.x + slot.w / 2) * scale}
                      y={(slot.y + slot.h / 2) * scale + (showKindLabel ? 8 : 4)}
                      textAnchor="middle"
                      fontSize={11}
                      fontWeight={600}
                      fill={isLargest ? "hsl(var(--accent))" : "hsl(var(--foreground))"}
                      style={{ pointerEvents: "none" }}
                    >
                      {dimText}
                    </text>
                  )}
                </g>
              );
            });
          })()}

          {mergedPlacements.map((p, i) => {
            const job = result.perJob.find((pj) => pj.job.id === p.jobId);
            const fillJob = fillJobMap.get(p.jobId);
            const color = job?.job.color ?? fillJob?.job.color ?? "#7c3aed";
            const x = p.x * scale, y = p.y * scale;
            const w = p.w * scale, h = p.h * scale;
            const isLabelRect = labelRectIdx.get(p.jobId) === i;
            const name = job?.job.name ?? fillJob?.job.name ?? "";
            const ups = job?.upsPerSheet ?? fillJob?.sheetsUsed ?? 0;
            const fontSize = Math.max(7, Math.min(14, Math.min(w, h) / 4.5));
            const showName = isLabelRect && w > 28 && h > 16;
            const showUps = isLabelRect && w > 44 && h > 30;
            const innerW = Math.max(0, w - 8);
            const maxChars = Math.max(2, Math.floor(innerW / (fontSize * 0.55)));
            const display = name.length > maxChars ? name.slice(0, Math.max(1, maxChars - 1)) + "…" : name;
            return (
              <g key={i}>
                <rect x={x} y={y} width={w} height={h}
                  fill={color} fillOpacity={0.18}
                  stroke={color} strokeWidth={0.8}>
                  <title>{name} — {ups}/{bn ? "শিট" : "sheet"}</title>
                </rect>
                {showName && (
                  <text x={x + w / 2} y={y + h / 2 + (showUps ? -2 : fontSize / 3)}
                    textAnchor="middle" fontSize={fontSize}
                    fontWeight={600} fill={color}
                    clipPath={`url(#tray-clip-${i})`}
                    style={{ pointerEvents: "none" }}>
                    {display}
                  </text>
                )}
                {showUps && (
                  <text x={x + w / 2} y={y + h / 2 + fontSize + 2}
                    textAnchor="middle" fontSize={fontSize * 0.75}
                    fill={color} fillOpacity={0.85}
                    clipPath={`url(#tray-clip-${i})`}
                    style={{ pointerEvents: "none" }}>
                    {ups}/{bn ? "শিট" : "sheet"}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Per-sheet legend — show what's on the currently viewed sheet */}
      {result.totalSheets > 1 && mergedPlacements.length > 0 && (() => {
        const counts = new Map<string, { name: string; color: string; count: number }>();
        for (const p of mergedPlacements) {
          const job = result.perJob.find((pj) => pj.job.id === p.jobId);
          const fillJob = fillJobMap.get(p.jobId);
          const name = job?.job.name ?? fillJob?.job.name ?? p.jobId;
          const color = job?.job.color ?? fillJob?.job.color ?? "#7c3aed";
          const ex = counts.get(p.jobId);
          if (ex) ex.count += 1;
          else counts.set(p.jobId, { name, color, count: 1 });
        }
        return (
          <div className="w-full flex flex-wrap gap-1.5 justify-center">
            <span className="text-[10px] text-muted-foreground">
              {bn ? "এই শিটে:" : "On this sheet:"}
            </span>
            {Array.from(counts.values()).map((c, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1 text-[10px] font-mono tabular-nums rounded border px-1.5 py-0.5"
                style={{ borderColor: c.color, color: c.color, backgroundColor: `${c.color}14` }}
              >
                <span
                  className="inline-block w-1.5 h-1.5 rounded-sm"
                  style={{ backgroundColor: c.color }}
                />
                {c.name} ×{c.count}
              </span>
            ))}
          </div>
        );
      })()}

      <p className="text-[10px] text-muted-foreground italic text-center">
        {bn ? "টিপ: Ctrl + স্ক্রল বা পিঞ্চ দিয়ে জুম · সবচেয়ে বড় খালি জায়গা হাইলাইট করা · ক্লিকে আরো তথ্য"
            : "Tip: Ctrl + scroll or pinch to zoom · largest free area is highlighted · click any slot for more"}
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
      <button onClick={() => setOpen(true)}
        className="rounded-lg border-2 border-dashed border-border bg-surface p-2.5 text-sm font-medium text-muted-foreground hover:border-primary hover:text-primary transition flex items-center justify-center gap-1.5">
        <Plus className="h-4 w-4" />
        {bn ? "একবারের জন্য কাস্টম" : "One-off custom"}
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
        <button onClick={() => { onAdd(w, h, q); setOpen(false); }}
          className="flex-1 rounded bg-primary text-primary-foreground text-xs font-semibold py-1.5">
          {bn ? "যোগ করুন" : "Add"}
        </button>
        <button onClick={() => setOpen(false)}
          className="rounded border border-border px-2 py-1.5 text-xs">
          {bn ? "বাদ" : "Cancel"}
        </button>
      </div>
    </div>
  );
}

function MiniSheetPreview({ variant }: { variant: LayoutVariant }) {
  const sheet = variant.result.sheets[0];
  if (!sheet) return <div className="w-[88px] h-[60px] rounded border border-border bg-muted/40 shrink-0" />;
  const W = sheet.stockW || variant.result.chosenStock.w;
  const H = sheet.stockH || variant.result.chosenStock.h;
  const vw = 88, vh = 60;
  const scale = Math.min(vw / W, vh / H);
  const w = W * scale, h = H * scale;
  return (
    <svg
      width={w}
      height={h}
      className="shrink-0 rounded border border-border bg-white"
      aria-hidden
    >
      {sheet.placements.map((p, i) => {
        const job = variant.result.perJob.find((pj) => pj.job.id === p.jobId);
        const color = job?.job.color ?? "#7c3aed";
        return (
          <rect
            key={i}
            x={p.x * scale}
            y={p.y * scale}
            width={Math.max(0.5, p.w * scale)}
            height={Math.max(0.5, p.h * scale)}
            fill={color}
            fillOpacity={0.28}
            stroke={color}
            strokeWidth={0.4}
          />
        );
      })}
    </svg>
  );
}

