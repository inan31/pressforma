// Stage 3 — Step 3: Layout (variants + diagram + stats).

import { ComboDiagram } from "@/components/combo/ComboDiagram";
import LayoutStats from "@/components/job/LayoutStats";
import VariantGrid from "@/components/job/VariantGrid";
import type { JobVariant } from "@/lib/job/variants";
import type { SuggestResult } from "@/lib/job/singleSuggest";

interface Props {
  variants: JobVariant[];
  selectedVariantId: string;
  onSelectVariant: (id: string) => void;
  activeVariant: JobVariant | null;
  gripperIn: number;
  ups: number;
  utilization: number;
  sheetsNeeded: number;
  suggest: SuggestResult | null;
  hasJobs: boolean;
  bn: boolean;
}

export default function StepLayout({
  variants,
  selectedVariantId,
  onSelectVariant,
  activeVariant,
  gripperIn,
  ups,
  utilization,
  sheetsNeeded,
  suggest,
  hasJobs,
  bn,
}: Props) {
  const result = activeVariant?.result ?? null;
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-sm font-bold leading-tight">
          {bn ? "লেআউট" : "Layout"}
        </h2>
        <p className="text-[11px] text-muted-foreground">
          {bn
            ? "শিটে কয়টা ups, ভেঙে কেমন বসছে — দেখুন ও বাছুন"
            : "How many ups, how it nests — review and pick"}
        </p>
      </div>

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
                perJob={result.perJob}
                bn={bn}
              />
            </div>
            <LayoutStats
              ups={ups}
              utilization={utilization}
              sheetsNeeded={sheetsNeeded}
              suggest={suggest}
              bn={bn}
            />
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
