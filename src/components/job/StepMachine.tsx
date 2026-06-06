// Stage 1 — Step 3: Machine selection (extracted from StepCost).
// Shows the candidate machines grid with auto-pick recommendation; cost is
// computed in the next step.

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Machine } from "@/lib/settings/v2/types";
import type { MachineCandidate } from "@/lib/job/v2Adapter";

interface Props {
  candidates: MachineCandidate[];
  selectedMachineId: Machine["id"];
  onSelectMachine: (id: Machine["id"]) => void;
  hasUsableJob: boolean;
  bn: boolean;
}

export default function StepMachine({
  candidates,
  selectedMachineId,
  onSelectMachine,
  hasUsableJob,
  bn,
}: Props) {
  return (
    <div className="space-y-4">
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

      {!hasUsableJob ? (
        <div className="rounded-lg border border-dashed border-border bg-muted/20 px-4 py-10 text-center text-xs text-muted-foreground">
          {bn ? "আগে জব ও লেআউট তৈরি করুন।" : "Add a job and layout first."}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {candidates.map(({ machine, fits, recommended }) => {
            const active = selectedMachineId === machine.id;
            return (
              <button
                key={machine.id}
                type="button"
                onClick={() => fits && onSelectMachine(machine.id)}
                disabled={!fits}
                className={cn(
                  "relative flex flex-col gap-1 rounded-lg border p-2 text-left transition-all",
                  active && "border-primary bg-primary/5 shadow-sm ring-1 ring-primary/30",
                  !active && fits && "border-border bg-surface/60 hover:border-primary/40",
                  !fits && "border-dashed border-border/60 bg-muted/30 opacity-50 cursor-not-allowed",
                )}
                aria-pressed={active}
              >
                {recommended && fits && (
                  <span className="absolute top-1 right-1 rounded-full bg-emerald-500 text-white text-[8px] font-bold px-1.5 py-0.5 leading-none flex items-center gap-0.5">
                    <Check className="h-2.5 w-2.5" />
                    {bn ? "প্রস্তাবিত" : "Best"}
                  </span>
                )}
                <span className="text-[11px] font-semibold truncate">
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
          })}
        </div>
      )}
    </div>
  );
}
