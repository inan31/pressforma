import { useMemo, useState } from "react";
import UnitToggle from "@/components/UnitToggle";
import { useUnit } from "@/lib/useUnit";
import { UNIT_LABEL } from "@/lib/units";
import { Scissors, RefreshCw } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  enumerateAuto,
  enumerateHalvings,
  enumerateGrids,
  customGrid,
  type CutPlan,
} from "@/lib/cutting/splitter";
import { useMachines } from "@/lib/magazine/machines";
import CutResultCard from "@/components/cutting/CutResultCard";
import NumField from "@/components/ui/NumField";
import PresetSelect from "@/components/press/PresetSelect";
import { usePresetLists } from "@/lib/settings/presets";

type Mode = "auto" | "halving" | "grid" | "custom";

const inputCls =
  "w-full rounded-md border border-border bg-surface px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition";

export default function PaperCutting() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const { unit } = useUnit();

  const [w, setW] = useState("23");
  const [h, setH] = useState("36");
  const [mode, setMode] = useState<Mode>("auto");
  const [targetN, setTargetN] = useState(4);
  const [customCols, setCustomCols] = useState(2);
  const [customRows, setCustomRows] = useState(2);

  const machines = useMachines().filter((m) => m.enabled);
  const { papers } = usePresetLists();

  const plans: CutPlan[] = useMemo(() => {
    const sheetW = Number(w.replace(/[০-৯]/g, (digit) => String("০১২৩৪৫৬৭৮৯".indexOf(digit))));
    const sheetH = Number(h.replace(/[০-৯]/g, (digit) => String("০১২৩৪৫৬৭৮৯".indexOf(digit))));
    if (!w.trim() || !h.trim() || !Number.isFinite(sheetW) || !Number.isFinite(sheetH) || sheetW <= 0 || sheetH <= 0) return [];
    switch (mode) {
      case "auto":
        return enumerateAuto(sheetW, sheetH);
      case "halving":
        return enumerateHalvings(sheetW, sheetH, 4);
      case "grid":
        return enumerateGrids(sheetW, sheetH, Math.max(1, targetN));
      case "custom":
        return [customGrid(sheetW, sheetH, Math.max(1, customCols), Math.max(1, customRows))];
    }
  }, [w, h, mode, targetN, customCols, customRows]);

  const reset = () => {
    setW("23"); setH("36"); setMode("auto"); setTargetN(4);
    setCustomCols(2); setCustomRows(2);
  };

  return (
    <div className="container py-6 md:py-10 space-y-6">
      {/* Header */}
      <header className="flex items-start gap-3">
        <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-primary text-primary-foreground shadow-[0_0_24px_hsl(var(--primary)/0.35)] shrink-0">
          <Scissors className="h-5 w-5" strokeWidth={2.5} />
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
            {bn ? "কাগজ কাটিং" : "Paper Cutting"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {bn
              ? "যেকোনো শিট দিন — অ্যালগরিদম সব practical কাটার উপায় ছবি সহ দেখাবে।"
              : "Enter any sheet — the algorithm will show every practical cut option with diagrams."}
          </p>
        </div>
        <button
          onClick={reset}
          className="hidden md:inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium hover:bg-muted transition"
        >
          <RefreshCw className="h-3.5 w-3.5" /> {bn ? "রিসেট" : "Reset"}
        </button>
      </header>
      <UnitToggle />

      {/* Input panel */}
      <div className="rounded-xl border-2 border-foreground/30 bg-surface/60 p-4 md:p-5 space-y-4">
        {/* Sheet size */}
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
            {bn ? "শিটের সাইজ" : "Sheet size"} ({UNIT_LABEL[unit]})
          </div>
          <PresetSelect
            label={bn ? "প্রচলিত মাপ" : "Full Sheet Size"}
            options={papers.map((p) => ({ id: p.id, label: p.name, w: p.w, h: p.h }))}
            w={w} h={h}
            onPick={(p) => { setW(String(p.w)); setH(String(p.h)); }}
            onW={setW} onH={setH}
            wide
          />
        </div>

        {/* Mode */}
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
            {bn ? "মোড" : "Mode"}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {([
              ["auto", bn ? "অটো (সব দেখাও)" : "Auto (show all)"],
              ["halving", bn ? "অর্ধেক করে কাটো" : "Halving"],
              ["grid", bn ? "সমান N ভাগ" : "Equal N-way"],
              ["custom", bn ? "কাস্টম গ্রিড" : "Custom grid"],
            ] as const).map(([m, label]) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={cn(
                  "rounded-md border px-3 py-1.5 text-xs font-medium transition",
                  mode === m
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-surface hover:bg-muted text-muted-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Sub-controls */}
        {mode === "grid" && (
          <div className="max-w-xs">
            <label className="block">
              <span className="text-[11px] text-muted-foreground">{bn ? "কত টুকরা?" : "Pieces?"}</span>
              <NumField  min={2}
                max={64}
                value={targetN}
                onChange={(v) => setTargetN(v || 1)}
                className={inputCls}
              />
            </label>
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {[2, 3, 4, 5, 6, 8, 9, 12, 16].map((n) => (
                <button
                  key={n}
                  onClick={() => setTargetN(n)}
                  className={cn(
                    "rounded-md border px-2 py-0.5 text-[11px] font-mono transition",
                    targetN === n
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border hover:bg-muted",
                  )}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === "custom" && (
          <div className="grid grid-cols-2 gap-3 max-w-xs">
            <label className="block">
              <span className="text-[11px] text-muted-foreground">{bn ? "কলাম" : "Cols"}</span>
              <NumField  min={1}
                max={20}
                value={customCols}
                onChange={(v) => setCustomCols(v || 1)}
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className="text-[11px] text-muted-foreground">{bn ? "সারি" : "Rows"}</span>
              <NumField  min={1}
                max={20}
                value={customRows}
                onChange={(v) => setCustomRows(v || 1)}
                className={inputCls}
              />
            </label>
          </div>
        )}
      </div>

      {/* Results */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-lg font-bold tracking-tight">
            {bn ? "ফলাফল" : "Results"}
            <span className="ml-2 text-sm font-mono text-muted-foreground">({plans.length})</span>
          </h2>
        </div>
        {plans.length === 0 ? (
          <p className="text-sm text-muted-foreground italic">
            {bn ? "কোনো বৈধ কাটার উপায় নেই।" : "No valid cut plans."}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {plans.map((p) => (
              <CutResultCard key={p.key} plan={p} machines={machines} lang={lang} />
            ))}
          </div>
        )}
      </div>

      <div className="md:hidden flex justify-center">
        <button
          onClick={reset}
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-4 py-2 text-xs font-medium hover:bg-muted transition"
        >
          <RefreshCw className="h-3.5 w-3.5" /> {bn ? "রিসেট" : "Reset"}
        </button>
      </div>
    </div>
  );
}
