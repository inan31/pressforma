// Phase 4 — Auto-arrange suggestion preview modal.
// Shows the current sheet layout next to a packer-suggested layout with
// utilization %, sheets needed, and ups-per-product. User can Apply or
// Cancel. Apply commits via the editor's normal undo-able commit.

import * as React from "react";
import { X, Check, Sparkles } from "lucide-react";
import type { SheetState } from "@/lib/sheet-editor/types";
import { placementSize } from "@/lib/sheet-editor/types";
import type { ArrangeSuggestion } from "@/lib/sheet-editor/autoArrange";

interface Props {
  open: boolean;
  onClose: () => void;
  current: SheetState;
  suggestion: ArrangeSuggestion | null;
  sheetW: number;
  sheetH: number;
  gripper: number;
  currentUtilPct: number;
  currentSheets: number;
  onApply: (next: SheetState) => void;
  bn: boolean;
}

function MiniSheet({
  state,
  sheetW,
  sheetH,
  gripper,
  width = 320,
}: {
  state: SheetState;
  sheetW: number;
  sheetH: number;
  gripper: number;
  width?: number;
}) {
  const ratio = sheetH / sheetW;
  const height = width * ratio;
  const px = width / sheetW;
  return (
    <svg width={width} height={height} className="block bg-white border border-border rounded">
      <rect x={0} y={0} width={width} height={height} fill="#ffffff" />
      {gripper > 0 && (
        <rect x={0} y={0} width={width} height={gripper * px} fill="#fed7aa" opacity={0.5} />
      )}
      {state.placements.map((pl) => {
        const prod = state.products.find((p) => p.id === pl.productId);
        if (!prod) return null;
        const sz = placementSize(prod, pl.rotation, 0);
        return (
          <rect
            key={pl.id}
            x={pl.x * px}
            y={pl.y * px}
            width={sz.w * px}
            height={sz.h * px}
            fill={prod.color}
            fillOpacity={0.65}
            stroke="#1f2937"
            strokeWidth={0.5}
          />
        );
      })}
    </svg>
  );
}

export default function SuggestionPreview({
  open, onClose, current, suggestion, sheetW, sheetH, gripper,
  currentUtilPct, currentSheets, onApply, bn,
}: Props) {
  if (!open) return null;

  const suggestedState: SheetState | null = suggestion
    ? { products: current.products, placements: suggestion.placements }
    : null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 grid place-items-center p-4" onClick={onClose}>
      <div
        className="bg-background border border-border rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-500" />
            <h3 className="font-semibold text-sm">
              {bn ? "অটো-সাজেশন: সেরা সাজানো" : "Auto-suggestion: optimal layout"}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="grid h-7 w-7 place-items-center rounded text-muted-foreground hover:bg-muted"
          ><X className="h-4 w-4" /></button>
        </div>

        {!suggestion ? (
          <div className="p-6 text-center text-sm text-muted-foreground">
            {bn
              ? "সাজেশন তৈরি সম্ভব হয়নি। প্রতিটি পণ্যের ‘দরকার’ সংখ্যা > 0 আছে কিনা দেখুন।"
              : "Could not generate a suggestion. Make sure each product has a quantity > 0."}
          </div>
        ) : (
          <div className="p-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {bn ? "এখন" : "Current"}
                </h4>
                <MiniSheet state={current} sheetW={sheetW} sheetH={sheetH} gripper={gripper} />
                <div className="text-[11px] font-mono text-muted-foreground space-y-0.5">
                  <div>{bn ? "ব্যবহার" : "Utilization"}: <span className="font-semibold text-foreground">{currentUtilPct}%</span></div>
                  <div>{bn ? "শিট লাগবে" : "Sheets needed"}: <span className="font-semibold text-foreground">{currentSheets || "—"}</span></div>
                  <div>{bn ? "পিস" : "Pieces"}: <span className="font-semibold text-foreground">{current.placements.length}</span></div>
                </div>
              </div>
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-emerald-600">
                  {bn ? "সাজেশন" : "Suggested"}
                </h4>
                {suggestedState && (
                  <MiniSheet state={suggestedState} sheetW={sheetW} sheetH={sheetH} gripper={gripper} />
                )}
                <div className="text-[11px] font-mono space-y-0.5">
                  <div className="text-muted-foreground">{bn ? "ব্যবহার" : "Utilization"}: <span className={`font-semibold ${suggestion.utilizationPct >= currentUtilPct ? "text-emerald-600" : "text-amber-600"}`}>{suggestion.utilizationPct}%</span></div>
                  <div className="text-muted-foreground">{bn ? "শিট লাগবে" : "Sheets needed"}: <span className={`font-semibold ${suggestion.totalSheets <= (currentSheets || Infinity) ? "text-emerald-600" : "text-amber-600"}`}>{suggestion.totalSheets || "—"}</span></div>
                  <div className="text-muted-foreground">{bn ? "পিস" : "Pieces"}: <span className="font-semibold text-foreground">{suggestion.placements.length}</span></div>
                </div>
              </div>
            </div>

            <div className="rounded border border-border bg-muted/30 p-2">
              <h5 className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                {bn ? "পণ্যপ্রতি আপ" : "Ups per product"}
              </h5>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-1 text-[11px]">
                {current.products.map((p) => {
                  const newUps = suggestion.upsBy[p.id] ?? 0;
                  const oldUps = current.placements.filter((pl) => pl.productId === p.id).length;
                  return (
                    <div key={p.id} className="flex items-center gap-1.5 truncate">
                      <span className="h-2 w-2 rounded-sm shrink-0" style={{ background: p.color }} />
                      <span className="truncate">{p.name}</span>
                      <span className="font-mono text-muted-foreground ml-auto">
                        {oldUps}→<span className={newUps >= oldUps ? "text-emerald-600 font-semibold" : "text-amber-600 font-semibold"}>{newUps}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                onClick={onClose}
                className="px-3 py-1.5 text-xs rounded border border-border hover:bg-muted"
              >{bn ? "বাতিল" : "Cancel"}</button>
              <button
                onClick={() => {
                  if (!suggestedState) return;
                  onApply(suggestedState);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <Check className="h-3.5 w-3.5" />
                {bn ? "এটাই প্রয়োগ করো" : "Apply suggestion"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
