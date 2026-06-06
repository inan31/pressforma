// Stage 3 — Step 3: Layout (variants + diagram + stats).
// Stage 6 — header shows a transient "Layout reset" chip whenever the
// selectedVariantId snaps back to the engine default (e.g. after paper change).

import { useEffect, useRef, useState } from "react";
import { ComboDiagram } from "@/components/combo/ComboDiagram";
import LayoutStats from "@/components/job/LayoutStats";
import VariantGrid from "@/components/job/VariantGrid";
import FillMorePanel, { type FillSuggestion } from "@/components/job/FillMorePanel";
import type { JobVariant } from "@/lib/job/variants";
import type { SuggestResult } from "@/lib/job/singleSuggest";
import type { ComboJobResult } from "@/lib/combo";

interface Props {
  variants: JobVariant[];
  selectedVariantId: string;
  onSelectVariant: (id: string) => void;
  activeVariant: JobVariant | null;
  gripperIn: number;
  ups: number;
  rawUps?: number;
  utilization: number;
  sheetsNeeded: number;
  suggest: SuggestResult | null;
  hasJobs: boolean;
  bn: boolean;
  /** Optional qty-capped perJob used purely for visual rendering. */
  displayPerJob?: ComboJobResult[];
  fills?: FillSuggestion[];
  hasAnyEmptySlot?: boolean;
  onAddFill?: (presetId: string) => void;
}

export default function StepLayout({
  variants,
  selectedVariantId,
  onSelectVariant,
  activeVariant,
  gripperIn,
  ups,
  rawUps,
  utilization,
  sheetsNeeded,
  suggest,
  hasJobs,
  bn,
  displayPerJob,
  fills = [],
  hasAnyEmptySlot = false,
  onAddFill,
}: Props) {
  const result = activeVariant?.result ?? null;

  // Stage 6 — local 2-second "reset" chip when variant id snaps back to
  // the engine's default ("as-is"). Avoids toast spam during rapid paper
  // switching while still letting the user know a reset just happened.
  const [showReset, setShowReset] = useState(false);
  const prevIdRef = useRef<string>(selectedVariantId);
  useEffect(() => {
    if (prevIdRef.current !== selectedVariantId && selectedVariantId === "as-is") {
      setShowReset(true);
      const t = setTimeout(() => setShowReset(false), 2000);
      prevIdRef.current = selectedVariantId;
      return () => clearTimeout(t);
    }
    prevIdRef.current = selectedVariantId;
  }, [selectedVariantId]);

  return (
    <div className="space-y-4">
      {showReset && (
        <div className="flex justify-end">
          <span
            role="status"
            aria-live="polite"
            className="inline-flex items-center rounded-full bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-[10px] font-semibold px-2 py-0.5 animate-in fade-in"
          >
            {bn ? "লেআউট রিসেট হয়েছে" : "Layout reset"}
          </span>
        </div>
      )}


      {!result || !hasJobs ? (
        <div className="rounded-lg border border-dashed border-border bg-background/40 px-4 py-10 text-center text-xs text-muted-foreground">
          {bn ? "জব ও কাগজ দিলে লেআউট দেখা যাবে।" : "Add a job and paper to see the layout."}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-[1fr,280px] gap-4">
            <div className="rounded-lg border border-border bg-background overflow-hidden">
              <ComboDiagram
                sheetW={result.chosenStock.w}
                sheetH={result.chosenStock.h}
                gripper={gripperIn}
                perJob={displayPerJob ?? result.perJob}
                bn={bn}
              />
            </div>
            <div className="space-y-3">
              <LayoutStats
                ups={ups}
                rawUps={rawUps}
                utilization={utilization}
                sheetsNeeded={sheetsNeeded}
                suggest={suggest}
                bn={bn}
              />
              {onAddFill && (
                <FillMorePanel
                  fills={fills}
                  hasAnyEmptySlot={hasAnyEmptySlot}
                  onAdd={onAddFill}
                  bn={bn}
                />
              )}
            </div>
          </div>



          {variants.length > 1 && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-2">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-primary/15 text-primary text-[10px] font-bold">◆</span>
                <h3 className="text-xs font-semibold">
                  {bn ? "বিকল্প লেআউট তুলনা" : "Compare layout options"}
                </h3>
                <span className="text-[10px] text-muted-foreground">
                  {bn ? "যেটা বেশি ভালো লাগে সেটা বাছুন" : "Pick the one that looks better"}
                </span>
              </div>
              <VariantGrid
                variants={variants}
                selectedId={selectedVariantId}
                onSelect={onSelectVariant}
                gripper={gripperIn}
                bn={bn}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
