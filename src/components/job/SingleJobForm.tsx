// SingleJobForm — minimal form for one job in "একক জব" mode.
// Output shape matches CJob from JobInputList so the same engine + SVG works.

import * as React from "react";
import { Minus, Plus } from "lucide-react";
import { PRESETS } from "@/lib/combo/presets";
import { JOB_COLORS, type ComboJob } from "@/lib/combo";
import type { PaperKey } from "@/lib/brain/rates";
import { PAPER_LABEL } from "@/lib/brain/rates";
import type { PerProductMeta } from "@/components/tray/PerProductColorPicker";
import FinishingPicker from "@/components/job/FinishingPicker";
import type { FinishingType } from "@/lib/job/finishing";
import { cn } from "@/lib/utils";

export type SingleJob = ComboJob & { meta: PerProductMeta; finishings?: FinishingType[] };

interface Props {
  value: SingleJob;
  onChange: (next: SingleJob) => void;
  paperKey: PaperKey;
  onPaperChange: (k: PaperKey) => void;
  bn: boolean;
}

const COLOR_OPTS: { id: PerProductMeta["colors"]; label: string }[] = [
  { id: "1/0", label: "1/0" },
  { id: "4/0", label: "4/0" },
  { id: "4/4", label: "4/4" },
];

export default function SingleJobForm({ value, onChange, paperKey, onPaperChange, bn }: Props) {
  const presetId = value.id.split("-")[0];

  const applyPreset = (id: string) => {
    if (id === "custom") {
      onChange({
        ...value,
        id: `custom-${Date.now()}`,
        name: bn ? "কাস্টম জব" : "Custom job",
        pieceW: 3.5,
        pieceH: 2,
        color: JOB_COLORS[0],
      });
      return;
    }
    const p = PRESETS.find((x) => x.id === id);
    if (!p) return;
    onChange({
      ...value,
      id: `${p.id}-${Date.now()}`,
      name: bn ? p.nameBn : p.nameEn,
      pieceW: p.pieceW,
      pieceH: p.pieceH,
      qty: p.defaultQty,
      color: p.color,
    });
  };

  return (
    <div className="space-y-3">
      {/* Preset row */}
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
          {bn ? "প্রোডাক্ট" : "Product"}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => {
            const active = presetId === p.id;
            return (
              <button
                key={p.id}
                onClick={() => applyPreset(p.id)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium transition",
                  active
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-surface text-muted-foreground hover:text-foreground hover:bg-muted/60",
                )}
              >
                <span className="text-sm leading-none">{p.emoji}</span>
                <span className="truncate max-w-[110px]">{bn ? p.nameBn : p.nameEn}</span>
              </button>
            );
          })}
          <button
            onClick={() => applyPreset("custom")}
            className={cn(
              "inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium transition",
              presetId === "custom"
                ? "border-primary bg-primary/10 text-primary"
                : "border-dashed border-border bg-background text-muted-foreground hover:text-foreground",
            )}
          >
            <Plus className="h-3 w-3" />
            {bn ? "কাস্টম" : "Custom"}
          </button>
        </div>
      </div>

      {/* Size + qty grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        <Field label={bn ? "প্রস্থ (ইঞ্চি)" : "Width (in)"}>
          <input
            type="number"
            inputMode="decimal"
            step="0.125"
            value={value.pieceW}
            onChange={(e) => onChange({ ...value, pieceW: Number(e.target.value) || 0 })}
            className={fieldCls}
          />
        </Field>
        <Field label={bn ? "উচ্চতা (ইঞ্চি)" : "Height (in)"}>
          <input
            type="number"
            inputMode="decimal"
            step="0.125"
            value={value.pieceH}
            onChange={(e) => onChange({ ...value, pieceH: Number(e.target.value) || 0 })}
            className={fieldCls}
          />
        </Field>
        <Field label={bn ? "পরিমাণ" : "Quantity"}>
          <div className="flex items-center gap-0.5 rounded-md border border-border bg-background">
            <button
              type="button"
              onClick={() => onChange({ ...value, qty: Math.max(1, value.qty - 100) })}
              className="grid h-9 w-9 md:h-7 md:w-7 min-h-11 min-w-11 md:min-h-0 md:min-w-0 place-items-center text-muted-foreground hover:text-foreground"
              aria-label={bn ? "পরিমাণ কমান ১০০" : "Decrease quantity by 100"}
            >
              <Minus className="h-3 w-3" />
            </button>
            <input
              type="number"
              inputMode="numeric"
              value={value.qty}
              onChange={(e) => onChange({ ...value, qty: Math.max(1, Number(e.target.value) || 1) })}
              aria-label={bn ? "পরিমাণ" : "Quantity"}
              className="flex-1 bg-transparent px-1 py-1 text-center text-xs font-mono focus:outline-none"
            />
            <button
              type="button"
              onClick={() => onChange({ ...value, qty: value.qty + 100 })}
              className="grid h-9 w-9 md:h-7 md:w-7 min-h-11 min-w-11 md:min-h-0 md:min-w-0 place-items-center text-muted-foreground hover:text-foreground"
              aria-label={bn ? "পরিমাণ বাড়ান ১০০" : "Increase quantity by 100"}
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>
        </Field>
        <Field label={bn ? "রং" : "Colors"}>
          <div
            role="radiogroup"
            aria-label={bn ? "প্রিন্ট রং" : "Print colors"}
            className="inline-flex w-full items-center rounded-md border border-border bg-background p-0.5"
          >
            {COLOR_OPTS.map((c) => {
              const active = value.meta.colors === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChange({ ...value, meta: { ...value.meta, colors: c.id } })}
                  className={cn(
                    "flex-1 rounded px-1 py-1 text-[11px] font-mono transition",
                    active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </Field>
      </div>


      {/* Paper picker */}
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
          {bn ? "কাগজ" : "Paper"}
        </p>
        <select
          value={paperKey}
          onChange={(e) => onPaperChange(e.target.value as PaperKey)}
          className={cn(fieldCls, "w-full md:w-72")}
        >
          {(Object.keys(PAPER_LABEL) as PaperKey[]).map((k) => (
            <option key={k} value={k}>
              {bn ? PAPER_LABEL[k].bn : PAPER_LABEL[k].en}
            </option>
          ))}
        </select>
      </div>

      {/* Stage 8 — Finishing picker */}
      <FinishingPicker
        value={value.finishings ?? []}
        onChange={(next) => onChange({ ...value, finishings: next })}
        bn={bn}
      />
    </div>
  );
}

const fieldCls =
  "rounded-md border border-border bg-background px-2 py-1.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary/40";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[10px] text-muted-foreground mb-1">{label}</span>
      {children}
    </label>
  );
}
