// Stage 1 — Step 3: Machine selection (extracted from StepCost).
// Stage 5 — Auto/Picked badges + "back to auto-pick" link + disabled cards.
// Stage 6 — Collapsed inline summary when only one machine exists,
//           shadcn Tooltip on disabled cards so touch users see the reason.

import { Check, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { Machine } from "@/lib/settings/v2/types";
import type { MachineCandidate } from "@/lib/job/v2Adapter";

interface Props {
  candidates: MachineCandidate[];
  selectedMachineId: Machine["id"];
  autoMachineId?: Machine["id"] | null;
  overrideId?: Machine["id"] | null;
  onSelectMachine: (id: Machine["id"]) => void;
  onClearOverride?: () => void;
  hasUsableJob: boolean;
  bn: boolean;
}

export default function StepMachine({
  candidates,
  selectedMachineId,
  autoMachineId,
  overrideId,
  onSelectMachine,
  onClearOverride,
  hasUsableJob,
  bn,
}: Props) {
  const onlyOne = candidates.length === 1;
  const sole = onlyOne ? candidates[0] : null;

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-sm font-bold leading-tight">
            {bn ? "মেশিন" : "Machine"}
          </h2>
          <p className="text-[11px] text-muted-foreground">
            {bn
              ? "শিট সাইজ অনুযায়ী মেশিন স্বয়ংক্রিয় বাছাই — পরিবর্তন করতে পারেন"
              : "Machine auto-picked from sheet size — you can override"}
          </p>
        </div>
        {overrideId && onClearOverride && (
          <button
            type="button"
            onClick={onClearOverride}
            className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition"
          >
            <RotateCcw className="h-3 w-3" />
            {bn ? "অটো‑পিকে ফিরে যান" : "Back to auto-pick"}
          </button>
        )}
      </div>

      {!hasUsableJob ? (
        <div className="rounded-lg border border-dashed border-border bg-muted/20 px-4 py-10 text-center text-xs text-muted-foreground">
          {bn ? "আগে জব ও লেআউট তৈরি করুন।" : "Add a job and layout first."}
        </div>
      ) : onlyOne && sole ? (
        // Stage 6 — single-machine collapsed summary (no grid).
        <div
          className={cn(
            "rounded-lg border bg-surface/60 p-3 flex items-center gap-3 flex-wrap",
            sole.fits ? "border-border" : "border-destructive/40 bg-destructive/5",
          )}
        >
          <div className="flex flex-col">
            <span className="text-xs font-semibold">
              {bn ? sole.machine.nameBn : sole.machine.nameEn}
            </span>
            <span className="text-[10px] font-mono text-muted-foreground">
              {sole.machine.maxWIn}×{sole.machine.maxHIn}″ · ৳{sole.machine.platePrice}/plate
            </span>
          </div>
          {sole.fits ? (
            <span className="ml-auto rounded-full bg-sky-500 text-white text-[10px] font-bold px-2 py-0.5">
              {bn ? "একমাত্র উপলব্ধ" : "Only machine"}
            </span>
          ) : (
            <span className="ml-auto text-[10px] text-destructive font-semibold">
              {bn ? "শীট ফিট না" : "Sheet too big"}
            </span>
          )}
        </div>
      ) : (
        <TooltipProvider delayDuration={200}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {candidates.map(({ machine, fits, recommended }) => {
              const active = selectedMachineId === machine.id;
              const isAuto = autoMachineId === machine.id;
              const isOverride = overrideId === machine.id;
              const card = (
                <button
                  type="button"
                  onClick={() => fits && onSelectMachine(machine.id)}
                  disabled={!fits}
                  className={cn(
                    "relative flex flex-col gap-1 rounded-lg border p-2 text-left transition-all w-full h-full",
                    active && "border-primary bg-primary/5 shadow-sm ring-1 ring-primary/30",
                    !active && fits && "border-border bg-surface/60 hover:border-primary/40",
                    !fits && "border-dashed border-border/60 bg-muted/30 opacity-50 cursor-not-allowed",
                  )}
                  aria-pressed={active}
                >
                  <div className="absolute top-1 right-1 flex items-center gap-1">
                    {isOverride && (
                      <span className="rounded-full bg-primary text-primary-foreground text-[8px] font-bold px-1.5 py-0.5 leading-none">
                        {bn ? "নির্বাচিত" : "Picked"}
                      </span>
                    )}
                    {isAuto && !isOverride && (
                      <span className="rounded-full bg-sky-500 text-white text-[8px] font-bold px-1.5 py-0.5 leading-none">
                        {bn ? "অটো" : "Auto"}
                      </span>
                    )}
                    {recommended && fits && !isAuto && !isOverride && (
                      <span className="rounded-full bg-emerald-500 text-white text-[8px] font-bold px-1.5 py-0.5 leading-none flex items-center gap-0.5">
                        <Check className="h-2.5 w-2.5" />
                        {bn ? "প্রস্তাবিত" : "Best"}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-semibold truncate pr-12">
                    {bn ? machine.nameBn : machine.nameEn}
                  </span>
                  <span className="text-[9px] font-mono text-muted-foreground">
                    {machine.maxWIn}×{machine.maxHIn}″
                  </span>
                  <span className="text-[9px] font-mono text-muted-foreground">
                    ৳{machine.platePrice}/plate
                  </span>
                  {!fits && (
                    <span className="text-[9px] text-destructive">
                      {bn ? "শীট ফিট না" : "Sheet too big"}
                    </span>
                  )}
                </button>
              );
              if (!fits) {
                return (
                  <Tooltip key={machine.id}>
                    <TooltipTrigger asChild>
                      <span className="block h-full">{card}</span>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="text-[11px]">
                      {bn ? "এই শীটের জন্য মেশিন বড়/ছোট" : "Does not fit current sheet"}
                    </TooltipContent>
                  </Tooltip>
                );
              }
              return <div key={machine.id}>{card}</div>;
            })}
          </div>
        </TooltipProvider>
      )}
    </div>
  );
}
