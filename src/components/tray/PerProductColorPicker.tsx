// Compact per-job colors + finishing override popover.
// Used in PressTray job chips so each product can have its own
// color count and finishing add-ons.

import * as React from "react";
import { Palette, Sparkles } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Colors, Sides } from "@/lib/brain/scenarios";

// Inlined from former @/lib/plan/types (deleted in Stage 4). Local-only.
export type Finishing = {
  lamination?: "none" | "matte" | "gloss";
  spotUV?: boolean;
  foil?: boolean;
  binding?: "none" | "stitched" | "perfect" | "spiral" | "cashmemo-book";
  perBook?: number;
};
import { cn } from "@/lib/utils";
import NumField from "@/components/ui/NumField";

const COLOR_OPTIONS: { value: Colors; label: string }[] = [
  { value: "1/0", label: "1/0" },
  { value: "2/0", label: "2/0" },
  { value: "4/0", label: "4/0" },
  { value: "4/4", label: "4/4" },
];

export type PerProductMeta = {
  colors: Colors;
  sides: Sides;
  finishing?: Finishing;
};

export default function PerProductColorPicker({
  meta,
  onChange,
  bn,
}: {
  meta: PerProductMeta;
  onChange: (next: PerProductMeta) => void;
  bn: boolean;
}) {
  const f = meta.finishing ?? {};
  const finishingActive =
    (f.lamination && f.lamination !== "none") ||
    f.spotUV || f.foil ||
    (f.binding && f.binding !== "none");

  return (
    <div className="flex items-center gap-1">
      {/* Colors */}
      <Popover>
        <PopoverTrigger asChild>
          <button
            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-1.5 py-0.5 text-[10px] font-mono font-semibold hover:border-primary hover:text-primary transition"
            title={bn ? "রং" : "Colors"}
          >
            <Palette className="h-2.5 w-2.5" />
            {meta.colors}
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-44 p-2" align="end">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
            {bn ? "রং (Front/Back)" : "Colors (Front/Back)"}
          </p>
          <div className="grid grid-cols-2 gap-1">
            {COLOR_OPTIONS.map((c) => {
              const sides: Sides = c.value === "4/4" ? "both" : "single";
              const active = meta.colors === c.value;
              return (
                <button
                  key={c.value}
                  onClick={() => onChange({ ...meta, colors: c.value, sides })}
                  className={cn(
                    "rounded border px-2 py-1 text-xs font-mono transition",
                    active
                      ? "border-primary bg-primary/10 text-primary font-bold"
                      : "border-border hover:border-primary/50"
                  )}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </PopoverContent>
      </Popover>

      {/* Finishing */}
      <Popover>
        <PopoverTrigger asChild>
          <button
            className={cn(
              "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold transition",
              finishingActive
                ? "border-accent bg-accent/10 text-accent"
                : "border-border bg-background hover:border-primary hover:text-primary"
            )}
            title={bn ? "ফিনিশিং" : "Finishing"}
          >
            <Sparkles className="h-2.5 w-2.5" />
            {finishingActive ? (bn ? "ফিন" : "fin") : "+"}
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-60 p-3 space-y-2.5" align="end">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
            {bn ? "ফিনিশিং" : "Finishing"}
          </p>

          {/* Lamination */}
          <div>
            <label className="text-[11px] text-muted-foreground">
              {bn ? "লেমিনেশন" : "Lamination"}
            </label>
            <div className="mt-1 grid grid-cols-3 gap-1">
              {(["none", "matte", "gloss"] as const).map((opt) => (
                <button
                  key={opt}
                  onClick={() => onChange({ ...meta, finishing: { ...f, lamination: opt } })}
                  className={cn(
                    "rounded border px-1.5 py-1 text-[11px] transition",
                    (f.lamination ?? "none") === opt
                      ? "border-primary bg-primary/10 text-primary font-semibold"
                      : "border-border hover:border-primary/50"
                  )}
                >
                  {opt === "none" ? (bn ? "নাই" : "none") : opt}
                </button>
              ))}
            </div>
          </div>

          {/* Spot UV / Foil */}
          <div className="flex gap-2">
            <label className="flex items-center gap-1.5 text-[11px] cursor-pointer flex-1">
              <input
                type="checkbox"
                checked={!!f.spotUV}
                onChange={(e) => onChange({ ...meta, finishing: { ...f, spotUV: e.target.checked } })}
                className="h-3.5 w-3.5"
              />
              {bn ? "স্পট UV" : "Spot UV"}
            </label>
            <label className="flex items-center gap-1.5 text-[11px] cursor-pointer flex-1">
              <input
                type="checkbox"
                checked={!!f.foil}
                onChange={(e) => onChange({ ...meta, finishing: { ...f, foil: e.target.checked } })}
                className="h-3.5 w-3.5"
              />
              {bn ? "ফয়েল" : "Foil"}
            </label>
          </div>

          {/* Binding */}
          <div>
            <label className="text-[11px] text-muted-foreground">
              {bn ? "বাঁধাই" : "Binding"}
            </label>
            <select
              value={f.binding ?? "none"}
              onChange={(e) => onChange({
                ...meta,
                finishing: { ...f, binding: e.target.value as NonNullable<Finishing["binding"]> }
              })}
              className="mt-1 w-full rounded border border-border bg-background px-2 py-1 text-[11px]"
            >
              <option value="none">{bn ? "নাই" : "None"}</option>
              <option value="stitched">{bn ? "সেলাই" : "Stitched"}</option>
              <option value="perfect">{bn ? "পারফেক্ট" : "Perfect"}</option>
              <option value="spiral">{bn ? "স্পাইরাল" : "Spiral"}</option>
              <option value="cashmemo-book">{bn ? "ক্যাশমেমো বই" : "Cash-memo book"}</option>
            </select>
            {f.binding && f.binding !== "none" && f.binding !== "stitched" && (
              <NumField  placeholder={bn ? "পাতা/বই" : "pages/book"}
                value={f.perBook ?? ""}
                onChange={(e) => onChange({
                  ...meta,
                  finishing: { ...f, perBook: Number(e.target.value) || undefined }
                })}
                className="mt-1 w-full rounded border border-border bg-background px-2 py-1 text-[11px]"
              />
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
