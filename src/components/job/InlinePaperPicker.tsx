// Stage 2 — Inline, always-visible paper picker.
// Layout:
//   Header (কাগজ / বোর্ড  +  Edit link)
//   Custom W/H/Label row (always visible)
//   advancedSlot (e.g. AdvancedDrawer)
//   "suggestions sizes" label + preset chips + More…
//   Selected summary

import * as React from "react";
import { Link } from "react-router-dom";
import { Check, ChevronDown, Settings as SettingsIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import NumField from "@/components/ui/NumField";
import type { StockOption } from "@/lib/job/v2Adapter";

interface Props {
  stocks: StockOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  customMode: boolean;
  onCustomToggle: (on: boolean) => void;
  customSheet: { w: number; h: number; label: string };
  onCustomChange: (next: { w: number; h: number; label: string }) => void;
  selectedStock: StockOption | null;
  bn: boolean;
  /** Chips visible inline before "More…" (default 6). */
  quickCount?: number;
  /** Optional content rendered between custom-size row and suggestion chips (e.g. Advanced Settings). */
  advancedSlot?: React.ReactNode;
}

const inputCls =
  "w-full rounded-md border border-border bg-background px-2 py-1.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary/40";

export default function InlinePaperPicker({
  stocks,
  selectedId,
  onSelect,
  customMode,
  onCustomToggle,
  customSheet,
  onCustomChange,
  selectedStock,
  bn,
  quickCount = 6,
  advancedSlot,
}: Props) {
  const [query, setQuery] = React.useState("");
  const [moreOpen, setMoreOpen] = React.useState(false);

  // Quick chips: keep the selected one visible even if it's beyond quickCount.
  const quickChips = React.useMemo(() => {
    const top = stocks.slice(0, quickCount);
    if (selectedId && !customMode && !top.some((s) => s.id === selectedId)) {
      const sel = stocks.find((s) => s.id === selectedId);
      if (sel) return [sel, ...top.slice(0, quickCount - 1)];
    }
    return top;
  }, [stocks, quickCount, selectedId, customMode]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return stocks;
    return stocks.filter((s) => s.label.toLowerCase().includes(q));
  }, [stocks, query]);

  const papers = filtered.filter((s) => s.kind === "paper");
  const boards = filtered.filter((s) => s.kind === "board");

  const pickStock = (id: string) => {
    onCustomToggle(false);
    onSelect(id);
    setMoreOpen(false);
  };

  // Editing W/H/Label auto-switches to custom mode so user gets immediate effect.
  const editCustom = (next: { w: number; h: number; label: string }) => {
    onCustomChange(next);
    if (!customMode) onCustomToggle(true);
  };

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {bn ? "কাগজ / বোর্ড" : "Paper / Board"}
        </p>
        <Link
          to="/settings"
          className="inline-flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground"
        >
          <SettingsIcon className="h-3 w-3" />
          {bn ? "এডিট" : "Edit list"}
        </Link>
      </div>

      {/* Custom sheet — always visible */}
      <div
        className={cn(
          "rounded-md border border-dashed p-2 transition-colors",
          customMode ? "border-primary/40 bg-primary/5" : "border-border bg-surface/40",
        )}
      >
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          <label className="block">
            <span className="block text-[10px] text-muted-foreground mb-1">
              {bn ? "প্রস্থ (W, ইঞ্চি)" : "Width (W, in)"}
            </span>
            <NumField
              inputMode="decimal"
              step="0.25"
              min={1}
              value={customSheet.w}
              onChange={(v) => editCustom({ ...customSheet, w: v })}
              className={inputCls}
            />
          </label>
          <label className="block">
            <span className="block text-[10px] text-muted-foreground mb-1">
              {bn ? "উচ্চতা (H, ইঞ্চি)" : "Height (H, in)"}
            </span>
            <NumField
              inputMode="decimal"
              step="0.25"
              min={1}
              value={customSheet.h}
              onChange={(v) => editCustom({ ...customSheet, h: v })}
              className={inputCls}
            />
          </label>
          <label className="block col-span-2 md:col-span-1">
            <span className="block text-[10px] text-muted-foreground mb-1">
              {bn ? "লেবেল" : "Label"}
            </span>
            <input
              type="text"
              value={customSheet.label}
              onChange={(e) => editCustom({ ...customSheet, label: e.target.value })}
              placeholder={`Custom ${customSheet.w}×${customSheet.h}″`}
              className={inputCls}
            />
          </label>
        </div>
        <p className="text-[10px] text-muted-foreground mt-1">
          {bn
            ? "শুধু এই সেশনের জন্য — পার্মানেন্ট যোগ করতে Settings → Paper/Board।"
            : "Session-only — add permanently via Settings → Paper/Board."}
        </p>
      </div>

      {/* Advanced settings slot */}
      {advancedSlot}

      {/* Suggestions */}
      <div className="space-y-1.5">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {bn ? "সাজেস্টেড সাইজ" : "Suggestions sizes"}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {quickChips.map((s) => {
            const active = !customMode && s.id === selectedId;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => pickStock(s.id)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium transition",
                  active
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-surface text-muted-foreground hover:text-foreground hover:bg-muted/60",
                )}
                title={s.label}
              >
                {active && <Check className="h-3 w-3" />}
                <span className="truncate max-w-[180px]">{s.label}</span>
              </button>
            );
          })}

          {stocks.length > quickChips.length && (
            <Popover open={moreOpen} onOpenChange={setMoreOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded-md border border-dashed border-border bg-background px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  {bn ? "আরও…" : "More…"}
                  <ChevronDown className="h-3 w-3" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-80 p-2" align="start">
                <input
                  type="text"
                  placeholder={bn ? "অনুসন্ধান…" : "Search…"}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className={cn(inputCls, "mb-2")}
                />
                <div className="max-h-72 overflow-y-auto pr-1 space-y-2">
                  {papers.length > 0 && (
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground px-1 mb-1">
                        {bn ? "কাগজ" : "Paper"}
                      </p>
                      <ul className="space-y-0.5">
                        {papers.map((s) => (
                          <li key={s.id}>
                            <button
                              type="button"
                              onClick={() => pickStock(s.id)}
                              className={cn(
                                "w-full text-left rounded px-2 py-1.5 text-xs hover:bg-muted/60 flex items-center justify-between gap-2",
                                s.id === selectedId && !customMode && "bg-primary/10 text-primary",
                              )}
                            >
                              <span className="truncate">{s.label}</span>
                              {s.id === selectedId && !customMode && <Check className="h-3 w-3 shrink-0" />}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {boards.length > 0 && (
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground px-1 mb-1">
                        {bn ? "বোর্ড" : "Board"}
                      </p>
                      <ul className="space-y-0.5">
                        {boards.map((s) => (
                          <li key={s.id}>
                            <button
                              type="button"
                              onClick={() => pickStock(s.id)}
                              className={cn(
                                "w-full text-left rounded px-2 py-1.5 text-xs hover:bg-muted/60 flex items-center justify-between gap-2",
                                s.id === selectedId && !customMode && "bg-primary/10 text-primary",
                              )}
                            >
                              <span className="truncate">{s.label}</span>
                              {s.id === selectedId && !customMode && <Check className="h-3 w-3 shrink-0" />}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {filtered.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-4">
                      {bn ? "কিছু পাওয়া যায়নি" : "No matches"}
                    </p>
                  )}
                </div>
              </PopoverContent>
            </Popover>
          )}
        </div>
      </div>

      {/* Selected summary */}
      {selectedStock && (
        <div className="text-[11px] text-muted-foreground">
          <span className="text-foreground/80 font-semibold">
            {bn ? "নির্বাচিত:" : "Selected:"}
          </span>{" "}
          <span className="font-mono">
            {selectedStock.label} · {selectedStock.wIn}×{selectedStock.hIn}″ · ৳
            {selectedStock.pricePerSheet.toFixed(2)}/sheet
          </span>
        </div>
      )}
    </div>
  );
}
