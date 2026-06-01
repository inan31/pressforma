// MultiJobTrayInterface — Press Tray–style 2-column UI for /job multi mode.
// Left: product library (click or drag). Right: drop zone + jobs list +
// "আরো ভরতে পারেন" fill-suggestion panel. The hisab/cost column lives in
// Job.tsx (CostPanel) so it isn't duplicated here.
//
// Engine/logic: zero changes. Uses the same calcCombo + computeEmptySlots +
// measureFillCapacity helpers as PressTray for the fill suggestions only —
// the real cost pipeline keeps running in Job.tsx untouched.

import * as React from "react";
import { Plus, Minus, X, Move, Pencil, Sparkles, RotateCcw } from "lucide-react";
import { JOB_COLORS, calcCombo, type ComboJob, type ComboResult } from "@/lib/combo";
import { usePresets, type Preset } from "@/lib/tray/storage";
import { computeEmptySlots, mergeAdjacentSlots, type EmptySlot } from "@/lib/combo/slotFit";
import { measureFillCapacity } from "@/lib/combo/fillAllocation";
import { Input } from "@/components/ui/input";
import { EditPresetDialog } from "@/components/tray/EditPresetDialog";
import PerProductColorPicker, { type PerProductMeta } from "@/components/tray/PerProductColorPicker";
import FinishingPicker from "@/components/job/FinishingPicker";
import type { FinishingType } from "@/lib/job/finishing";
import type { CJob } from "@/components/combo/JobInputList";
import { cn } from "@/lib/utils";

const defaultMeta: PerProductMeta = { colors: "4/4", sides: "both" };

export interface MultiJobTrayInterfaceProps {
  jobs: CJob[];
  onJobsChange: React.Dispatch<React.SetStateAction<CJob[]>>;
  sheet: { w: number; h: number; id: string; label: string } | null;
  gripper: number;
  bn: boolean;
}

export default function MultiJobTrayInterface({
  jobs,
  onJobsChange,
  sheet,
  gripper,
  bn,
}: MultiJobTrayInterfaceProps) {
  const { presets, upsert: upsertPreset, remove: removePreset, reset: resetPresets } = usePresets();

  const [dragOver, setDragOver] = React.useState(false);
  const dragPresetRef = React.useRef<string | null>(null);
  const [editingPreset, setEditingPreset] = React.useState<Preset | null>(null);
  const [presetDialogOpen, setPresetDialogOpen] = React.useState(false);

  // Custom (one-off) inline form
  const [customOpen, setCustomOpen] = React.useState(false);
  const [customW, setCustomW] = React.useState(3.5);
  const [customH, setCustomH] = React.useState(2);
  const [customQty, setCustomQty] = React.useState(1000);
  const [customName, setCustomName] = React.useState("");

  // ── actions ──────────────────────────────────────────────────────────
  const addPreset = (presetId: string) => {
    const p = presets.find((x) => x.id === presetId);
    if (!p) return;
    onJobsChange((prev) => [
      ...prev,
      {
        id: `${p.id}-${Date.now()}`,
        name: bn ? p.nameBn : p.nameEn,
        pieceW: p.pieceW,
        pieceH: p.pieceH,
        qty: p.defaultQty,
        bleed: 0.125,
        rotate: true,
        grain: "free",
        color: p.color || JOB_COLORS[prev.length % JOB_COLORS.length],
        meta: { ...defaultMeta },
      },
    ]);
  };

  const addCustom = () => {
    if (customW <= 0 || customH <= 0 || customQty <= 0) return;
    const name =
      customName.trim() ||
      (bn ? `কাস্টম ${customW}×${customH}` : `Custom ${customW}×${customH}`);
    onJobsChange((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        name,
        pieceW: customW,
        pieceH: customH,
        qty: customQty,
        bleed: 0.125,
        rotate: true,
        grain: "free",
        color: JOB_COLORS[prev.length % JOB_COLORS.length],
        meta: { ...defaultMeta },
      },
    ]);
    setCustomName("");
    setCustomOpen(false);
  };

  const removeJob = (id: string) =>
    onJobsChange((prev) => prev.filter((j) => j.id !== id));
  const updateQty = (id: string, qty: number) =>
    onJobsChange((prev) =>
      prev.map((j) => (j.id === id ? { ...j, qty: Math.max(1, qty) } : j)),
    );
  const updateMeta = (id: string, meta: PerProductMeta) =>
    onJobsChange((prev) => prev.map((j) => (j.id === id ? { ...j, meta } : j)));
  const updateFinishings = (id: string, finishings: FinishingType[]) =>
    onJobsChange((prev) =>
      prev.map((j) => (j.id === id ? { ...j, finishings } : j)),
    );

  // ── fill suggestions (lightweight, only for this panel) ─────────────
  const fillResult: ComboResult | null = React.useMemo(() => {
    if (!sheet || jobs.length === 0) return null;
    try {
      return calcCombo({
        sheetW: sheet.w,
        sheetH: sheet.h,
        gripper,
        jobs: jobs as ComboJob[],
        stocks: [{ id: sheet.id, w: sheet.w, h: sheet.h, label: sheet.label }],
      });
    } catch {
      return null;
    }
  }, [sheet?.id, sheet?.w, sheet?.h, sheet?.label, gripper, jobs]);

  const remainingSlotsBySheet: EmptySlot[][] = React.useMemo(() => {
    if (!fillResult) return [];
    const merged = mergeAdjacentSlots(computeEmptySlots(fillResult, gripper));
    return Array.from({ length: fillResult.totalSheets }, () =>
      merged.map((s) => ({ ...s })),
    );
  }, [fillResult, gripper]);

  const fills = React.useMemo(() => {
    if (!fillResult || fillResult.unfitted.length > 0) return [];
    if (remainingSlotsBySheet.every((slots) => slots.length === 0)) return [];
    return presets
      .map((p) => {
        const probe: ComboJob = {
          id: p.id,
          name: bn ? p.nameBn : p.nameEn,
          pieceW: p.pieceW,
          pieceH: p.pieceH,
          qty: p.defaultQty,
          bleed: 0.125,
          rotate: true,
          color: p.color,
        };
        const capacity = measureFillCapacity(remainingSlotsBySheet, probe);
        if (capacity.totalFits <= 0) return null;
        return {
          preset: p,
          maxFits: capacity.totalFits,
          sheetsUsed: capacity.sheetsUsed,
          maxPerSheet: Math.max(...capacity.perSheetCapacities, 0),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort(
        (a, b) =>
          b.maxFits * b.preset.pieceW * b.preset.pieceH -
          a.maxFits * a.preset.pieceW * a.preset.pieceH,
      )
      .slice(0, 5);
  }, [fillResult, remainingSlotsBySheet, presets, bn]);

  // ── render ──────────────────────────────────────────────────────────
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-3">
      {/* ===== LEFT: Product library ===== */}
      <aside className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
            {bn ? "পণ্য বাছুন" : "Pick a product"}
          </h3>
          <button
            type="button"
            onClick={resetPresets}
            title={bn ? "ডিফল্টে ফেরান" : "Reset"}
            className="text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-1 gap-1.5">
          {presets.map((p) => (
            <div
              key={p.id}
              draggable
              onDragStart={(e) => {
                dragPresetRef.current = p.id;
                e.dataTransfer.effectAllowed = "copy";
              }}
              onDragEnd={() => {
                dragPresetRef.current = null;
              }}
              className="group relative flex items-center gap-2 rounded-lg border-2 border-border bg-surface p-2 hover:border-primary hover:bg-primary/5 transition cursor-grab active:cursor-grabbing"
              style={{ borderLeftColor: p.color, borderLeftWidth: 4 }}
            >
              <button
                type="button"
                onClick={() => addPreset(p.id)}
                className="flex flex-1 items-center gap-2 text-left min-w-0"
              >
                <span className="text-xl shrink-0">{p.emoji}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold truncate">
                    {bn ? p.nameBn : p.nameEn}
                  </div>
                  <div className="text-[10px] text-muted-foreground font-mono">
                    {p.pieceW}×{p.pieceH}″
                  </div>
                </div>
                <Plus className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setEditingPreset(p);
                  setPresetDialogOpen(true);
                }}
                title={bn ? "সম্পাদনা" : "Edit"}
                className="absolute top-0.5 right-0.5 h-5 w-5 grid place-items-center rounded text-muted-foreground/60 hover:text-primary hover:bg-primary/10 opacity-0 group-hover:opacity-100 transition"
              >
                <Pencil className="h-3 w-3" />
              </button>
            </div>
          ))}

          <button
            type="button"
            onClick={() => {
              setEditingPreset(null);
              setPresetDialogOpen(true);
            }}
            className="rounded-lg border-2 border-dashed border-border bg-surface p-2 text-xs font-medium text-muted-foreground hover:border-primary hover:text-primary transition flex items-center justify-center gap-1"
          >
            <Plus className="h-3.5 w-3.5" />
            {bn ? "নতুন পণ্য" : "New product"}
          </button>

          {/* One-off custom */}
          {!customOpen ? (
            <button
              type="button"
              onClick={() => setCustomOpen(true)}
              className="rounded-lg border-2 border-dashed border-border bg-surface p-2 text-xs font-medium text-muted-foreground hover:border-primary hover:text-primary transition flex items-center justify-center gap-1"
            >
              <Plus className="h-3.5 w-3.5" />
              {bn ? "একবারের জন্য কাস্টম" : "One-off custom"}
            </button>
          ) : (
            <div className="rounded-lg border-2 border-dashed border-primary/40 bg-primary/5 p-2 space-y-1.5">
              <input
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={bn ? "নাম (ঐচ্ছিক)" : "Name (optional)"}
                className="w-full rounded border border-border bg-background px-2 py-1 text-[11px]"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <label className="block">
                  <span className="text-[9px] text-muted-foreground">W (in)</span>
                  <input
                    type="number"
                    step="0.125"
                    value={customW}
                    onChange={(e) => setCustomW(Number(e.target.value) || 0)}
                    className="mt-0.5 w-full rounded border border-border bg-background px-1.5 py-1 text-[11px] font-mono"
                  />
                </label>
                <label className="block">
                  <span className="text-[9px] text-muted-foreground">H (in)</span>
                  <input
                    type="number"
                    step="0.125"
                    value={customH}
                    onChange={(e) => setCustomH(Number(e.target.value) || 0)}
                    className="mt-0.5 w-full rounded border border-border bg-background px-1.5 py-1 text-[11px] font-mono"
                  />
                </label>
              </div>
              <label className="block">
                <span className="text-[9px] text-muted-foreground">
                  {bn ? "পরিমাণ" : "Quantity"}
                </span>
                <input
                  type="number"
                  value={customQty}
                  onChange={(e) => setCustomQty(Number(e.target.value) || 0)}
                  className="mt-0.5 w-full rounded border border-border bg-background px-1.5 py-1 text-[11px] font-mono"
                />
              </label>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={addCustom}
                  className="flex-1 rounded-md bg-primary text-primary-foreground px-2 py-1 text-[11px] font-semibold hover:bg-primary/90 transition"
                >
                  {bn ? "যোগ" : "Add"}
                </button>
                <button
                  type="button"
                  onClick={() => setCustomOpen(false)}
                  className="rounded-md border border-border bg-background px-2 py-1 text-[11px] font-medium hover:bg-muted transition"
                >
                  {bn ? "বাতিল" : "Cancel"}
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* ===== RIGHT: Drop zone + jobs list + fill panel ===== */}
      <section className="space-y-3 min-w-0">
        {/* Drop / empty zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            if (dragPresetRef.current) {
              addPreset(dragPresetRef.current);
              dragPresetRef.current = null;
            }
          }}
          className={cn(
            "rounded-xl border-2 border-dashed transition bg-surface/40",
            dragOver ? "border-primary bg-primary/10" : "border-border",
            jobs.length === 0 && "min-h-[160px] flex items-center justify-center",
          )}
        >
          {jobs.length === 0 ? (
            <div className="text-center px-6 py-6">
              <Move className="h-8 w-8 mx-auto mb-2 text-muted-foreground/60" />
              <p className="text-sm font-medium text-muted-foreground">
                {bn ? "পণ্য টেনে এখানে ছাড়ুন" : "Drop a product here"}
              </p>
              <p className="text-[11px] text-muted-foreground/70 mt-0.5">
                {bn
                  ? "অথবা বাঁ পাশের কার্ডে ক্লিক করুন"
                  : "Or click a card on the left"}
              </p>
            </div>
          ) : (
            <ul className="p-2 space-y-1.5">
              {jobs.map((j) => (
                <li
                  key={j.id}
                  className="rounded-lg border border-border bg-background px-2.5 py-2 space-y-2"
                  style={{ borderLeft: `4px solid ${j.color}` }}
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold truncate">
                        {j.name}
                      </div>
                      <div className="text-[10px] text-muted-foreground font-mono">
                        {j.pieceW}×{j.pieceH}″
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 rounded-md border border-border bg-surface">
                      <button
                        type="button"
                        onClick={() => updateQty(j.id, j.qty - 100)}
                        className="grid h-6 w-6 place-items-center text-muted-foreground hover:text-foreground"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <Input
                        type="number"
                        value={j.qty}
                        onChange={(e) =>
                          updateQty(j.id, Number(e.target.value) || 1)
                        }
                        className="h-6 w-16 border-0 text-center text-xs font-mono px-1 focus-visible:ring-0"
                      />
                      <button
                        type="button"
                        onClick={() => updateQty(j.id, j.qty + 100)}
                        className="grid h-6 w-6 place-items-center text-muted-foreground hover:text-foreground"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    <PerProductColorPicker
                      meta={j.meta}
                      onChange={(m) => updateMeta(j.id, m)}
                      bn={bn}
                    />

                    <button
                      type="button"
                      onClick={() => removeJob(j.id)}
                      className="grid h-6 w-6 place-items-center rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition"
                      aria-label={bn ? "মুছুন" : "Remove"}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <FinishingPicker
                    value={j.finishings ?? []}
                    onChange={(next) => updateFinishings(j.id, next)}
                    bn={bn}
                    compact
                  />
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* "আরো ভরতে পারেন" — fill empty slots */}
        {fills.length > 0 && (
          <div className="rounded-xl border-2 border-accent/40 bg-accent/5 p-3 space-y-2">
            <h3 className="text-[11px] font-semibold text-accent uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              {bn ? "আরো ভরতে পারেন" : "You can also fit"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {fills.map((f) => {
                const name = bn ? f.preset.nameBn : f.preset.nameEn;
                return (
                  <button
                    key={f.preset.id}
                    type="button"
                    onClick={() => addPreset(f.preset.id)}
                    className="text-left rounded-md border border-border bg-background px-2.5 py-1.5 hover:border-accent hover:bg-accent/5 transition"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="min-w-0 flex-1 flex items-center gap-1.5">
                        <span className="text-base shrink-0">{f.preset.emoji}</span>
                        <span className="truncate text-xs font-medium">+ {name}</span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block text-xs font-semibold text-accent">
                          {f.maxFits} {bn ? "টি বসবে" : "fit"}
                        </span>
                        <span className="block text-[10px] text-muted-foreground font-mono">
                          {f.maxPerSheet}/{bn ? "শিট" : "sh"}
                        </span>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] text-muted-foreground leading-relaxed">
              {bn
                ? "ক্লিক করলে যোগ হবে — খালি জায়গায় বসে যাবে।"
                : "Click to add — fills the empty space on existing sheets."}
            </p>
          </div>
        )}
      </section>

      <EditPresetDialog
        open={presetDialogOpen}
        onOpenChange={setPresetDialogOpen}
        preset={editingPreset}
        onSave={upsertPreset}
        onDelete={editingPreset ? removePreset : undefined}
        bn={bn}
      />
    </div>
  );
}
