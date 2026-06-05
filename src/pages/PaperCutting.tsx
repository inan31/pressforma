import { useMemo, useState } from "react";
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
import { loadRates } from "@/lib/brain/rates";
import CutResultCard from "@/components/cutting/CutResultCard";

type Mode = "auto" | "halving" | "grid" | "custom";

const QUICK_SHEETS: Array<{ label: string; w: number; h: number }> = [
  { label: "23 × 36 (DD)", w: 23, h: 36 },
  { label: "25 × 37", w: 25, h: 37 },
  { label: "25 × 35.5", w: 25, h: 35.5 },
  { label: "22 × 28 (Art)", w: 22, h: 28 },
  { label: "20 × 30 (DC)", w: 20, h: 30 },
  { label: "18 × 23 (Demai)", w: 18, h: 23 },
  { label: "31.5 × 41.5 (Duplex)", w: 31.5, h: 41.5 },
  { label: "44 × 28 (Swedish)", w: 44, h: 28 },
];

const inputCls =
  "w-full rounded-md border border-border bg-surface px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition";

export default function PaperCutting() {
  const { lang } = useI18n();
  const bn = lang === "bn";

  const [w, setW] = useState(23);
  const [h, setH] = useState(36);
  const [mode, setMode] = useState<Mode>("auto");
  const [targetN, setTargetN] = useState(4);
  const [customCols, setCustomCols] = useState(2);
  const [customRows, setCustomRows] = useState(2);

  const tiers = useMemo(() => loadRates().customTiers, []);

  const plans: CutPlan[] = useMemo(() => {
    if (w <= 0 || h <= 0) return [];
    switch (mode) {
      case "auto":
        return enumerateAuto(w, h);
      case "halving":
        return enumerateHalvings(w, h, 4);
      case "grid":
        return enumerateGrids(w, h, Math.max(1, targetN));
      case "custom":
        return [customGrid(w, h, Math.max(1, customCols), Math.max(1, customRows))];
    }
  }, [w, h, mode, targetN, customCols, customRows]);

  const reset = () => {
    setW(23); setH(36); setMode("auto"); setTargetN(4);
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

      {/* Input panel */}
      <div className="rounded-xl border border-border bg-surface/60 p-4 md:p-5 space-y-4">
        {/* Sheet size */}
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
            {bn ? "শিটের সাইজ (ইঞ্চি)" : "Sheet size (inches)"}
          </div>
          <div className="grid grid-cols-2 gap-3 max-w-sm">
            <label className="block">
              <span className="text-[11px] text-muted-foreground">W</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.25"
                value={w}
                onChange={(e) => setW(parseFloat(e.target.value) || 0)}
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className="text-[11px] text-muted-foreground">H</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.25"
                value={h}
                onChange={(e) => setH(parseFloat(e.target.value) || 0)}
                className={inputCls}
              />
            </label>
          </div>
          <div className="flex flex-wrap gap-1.5 mt-2.5">
            {QUICK_SHEETS.map((s) => (
              <button
                key={s.label}
                onClick={() => { setW(s.w); setH(s.h); }}
                className={cn(
                  "rounded-md border px-2.5 py-1 text-[11px] font-medium transition",
                  w === s.w && h === s.h
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-surface hover:bg-muted text-muted-foreground",
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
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
              <input
                type="number"
                min={2}
                max={64}
                value={targetN}
                onChange={(e) => setTargetN(parseInt(e.target.value) || 1)}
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
              <input
                type="number"
                min={1}
                max={20}
                value={customCols}
                onChange={(e) => setCustomCols(parseInt(e.target.value) || 1)}
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className="text-[11px] text-muted-foreground">{bn ? "সারি" : "Rows"}</span>
              <input
                type="number"
                min={1}
                max={20}
                value={customRows}
                onChange={(e) => setCustomRows(parseInt(e.target.value) || 1)}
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
              <CutResultCard key={p.key} plan={p} tiers={tiers} lang={lang} />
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
