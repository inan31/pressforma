// JobInputList — simple Tray-style job list for the unified Combo page.
// Adds presets / custom jobs, supports inline qty + per-product color/finishing.

import * as React from "react";
import { Plus, X, Minus } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import PerProductColorPicker, { type PerProductMeta } from "@/components/tray/PerProductColorPicker";
import { PRESETS } from "@/lib/combo/presets";
import { JOB_COLORS, type ComboJob } from "@/lib/combo";
import FinishingPicker from "@/components/job/FinishingPicker";
import type { FinishingType } from "@/lib/job/finishing";
import { cn } from "@/lib/utils";

export type CJob = ComboJob & { meta: PerProductMeta; finishings?: FinishingType[] };

const defaultMeta: PerProductMeta = { colors: "4/4", sides: "both" };

export default function JobInputList({
  jobs,
  setJobs,
  bn,
}: {
  jobs: CJob[];
  setJobs: React.Dispatch<React.SetStateAction<CJob[]>>;
  bn: boolean;
}) {
  const [customW, setCustomW] = React.useState(3.5);
  const [customH, setCustomH] = React.useState(2);
  const [customQty, setCustomQty] = React.useState(1000);
  const [customName, setCustomName] = React.useState("");
  const [presetOpen, setPresetOpen] = React.useState(false);
  const [customOpen, setCustomOpen] = React.useState(false);

  const addPreset = (id: string) => {
    const p = PRESETS.find((x) => x.id === id);
    if (!p) return;
    setJobs((prev) => [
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
    setPresetOpen(false);
  };

  const addCustom = () => {
    if (customW <= 0 || customH <= 0 || customQty <= 0) return;
    const name = customName.trim() || (bn ? `কাস্টম ${customW}×${customH}` : `Custom ${customW}×${customH}`);
    setJobs((prev) => [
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
    setJobs((prev) => prev.filter((j) => j.id !== id));
  const updateQty = (id: string, qty: number) =>
    setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, qty: Math.max(1, qty) } : j)));
  const updateMeta = (id: string, meta: PerProductMeta) =>
    setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, meta } : j)));
  const updateFinishings = (id: string, finishings: FinishingType[]) =>
    setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, finishings } : j)));

  return (
    <div className="space-y-2">
      {/* Add buttons */}
      <div className="flex gap-2">
        <Popover open={presetOpen} onOpenChange={setPresetOpen}>
          <PopoverTrigger asChild>
            <button className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-primary/40 bg-primary/5 px-3 py-2 text-sm font-medium text-primary hover:bg-primary/10 transition">
              <Plus className="h-4 w-4" />
              {bn ? "প্রিসেট দিয়ে যোগ" : "Add from preset"}
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-64 p-2" align="start">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 px-1">
              {bn ? "প্রিসেট বাছুন" : "Pick a preset"}
            </p>
            <div className="grid grid-cols-2 gap-1.5 max-h-72 overflow-y-auto">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => addPreset(p.id)}
                  className="text-left rounded-md border border-border p-2 hover:border-primary hover:bg-primary/5 transition"
                  style={{ borderLeftColor: p.color, borderLeftWidth: 3 }}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="text-lg leading-none">{p.emoji}</span>
                    <span className="text-xs font-semibold truncate">
                      {bn ? p.nameBn : p.nameEn}
                    </span>
                  </div>
                  <div className="text-[10px] text-muted-foreground font-mono mt-0.5">
                    {p.pieceW}×{p.pieceH}″
                  </div>
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        <Popover open={customOpen} onOpenChange={setCustomOpen}>
          <PopoverTrigger asChild>
            <button className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-border bg-surface px-3 py-2 text-sm font-medium text-muted-foreground hover:border-primary hover:text-primary transition">
              <Plus className="h-4 w-4" />
              {bn ? "কাস্টম মাপ" : "Add custom"}
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-60 p-3 space-y-2" align="end">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {bn ? "কাস্টম জব" : "Custom job"}
            </p>
            <input
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder={bn ? "নাম (ঐচ্ছিক)" : "Name (optional)"}
              className="w-full rounded border border-border bg-background px-2 py-1.5 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-[10px] text-muted-foreground">W (in)</span>
                <input
                  type="number"
                  step="0.125"
                  value={customW}
                  onChange={(e) => setCustomW(Number(e.target.value) || 0)}
                  className="mt-0.5 w-full rounded border border-border bg-background px-2 py-1 text-xs font-mono"
                />
              </label>
              <label className="block">
                <span className="text-[10px] text-muted-foreground">H (in)</span>
                <input
                  type="number"
                  step="0.125"
                  value={customH}
                  onChange={(e) => setCustomH(Number(e.target.value) || 0)}
                  className="mt-0.5 w-full rounded border border-border bg-background px-2 py-1 text-xs font-mono"
                />
              </label>
            </div>
            <label className="block">
              <span className="text-[10px] text-muted-foreground">
                {bn ? "পরিমাণ" : "Quantity"}
              </span>
              <input
                type="number"
                value={customQty}
                onChange={(e) => setCustomQty(Number(e.target.value) || 0)}
                className="mt-0.5 w-full rounded border border-border bg-background px-2 py-1 text-xs font-mono"
              />
            </label>
            <button
              onClick={addCustom}
              className="w-full rounded-md bg-primary text-primary-foreground px-3 py-1.5 text-xs font-semibold hover:bg-primary/90 transition"
            >
              {bn ? "যোগ করো" : "Add"}
            </button>
          </PopoverContent>
        </Popover>
      </div>

      {/* Job list */}
      {jobs.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-muted/20 px-4 py-8 text-center">
          <Plus className="h-6 w-6 mx-auto text-muted-foreground/50 mb-1.5" />
          <p className="text-xs text-muted-foreground">
            {bn ? "এখনো কোনো জব নেই — উপরের বোতাম দিয়ে যোগ করুন" : "No jobs yet — add one using the buttons above"}
          </p>
        </div>
      ) : (
        <ul className="space-y-1.5">
          {jobs.map((j) => (
            <li
              key={j.id}
              className="rounded-lg border border-border bg-surface px-2.5 py-2 space-y-2"
              style={{ borderLeft: `4px solid ${j.color}` }}
            >
             <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold truncate">{j.name}</div>
                <div className="text-[10px] text-muted-foreground font-mono">
                  {j.pieceW}×{j.pieceH}″
                </div>
              </div>

              {/* qty stepper */}
              <div className="flex items-center gap-0.5 rounded-md border border-border bg-background">
                <button
                  onClick={() => updateQty(j.id, j.qty - 100)}
                  className="grid h-6 w-6 place-items-center text-muted-foreground hover:text-foreground"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <input
                  type="number"
                  value={j.qty}
                  onChange={(e) => updateQty(j.id, Number(e.target.value) || 1)}
                  className="w-14 bg-transparent text-center text-xs font-mono focus:outline-none"
                />
                <button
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
                onClick={() => removeJob(j.id)}
                className="grid h-6 w-6 place-items-center rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition"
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
  );
}
