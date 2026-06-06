// Stage 3 — Step 4: Machine & Cost.
// Machine auto-pick from v2 + manual override + CostPanel + Save actions.

import { Save, Check, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import CostPanel from "@/components/job/CostPanel";
import type { JobCostResult } from "@/lib/job/cost";
import type { Machine } from "@/lib/settings/v2/types";
import type { MachineCandidate } from "@/lib/job/v2Adapter";

interface Props {
  candidates: MachineCandidate[];
  selectedMachineId: Machine["id"];
  onSelectMachine: (id: Machine["id"]) => void;
  cost: JobCostResult | null;
  profitPct: number;
  onProfitChange: (n: number) => void;
  paperLabel: string;
  variantLabel: string;
  onDownloadPdf: () => void | Promise<void>;
  onSaveQuote: () => void;
  onSaveAsNew?: () => void;
  onSendToQuotation?: () => void;
  isEditing: boolean;
  hasUsableJob: boolean;
  bn: boolean;
}

export default function StepCost({
  candidates,
  selectedMachineId,
  onSelectMachine,
  cost,
  profitPct,
  onProfitChange,
  paperLabel,
  variantLabel,
  onDownloadPdf,
  onSaveQuote,
  onSaveAsNew,
  onSendToQuotation,
  isEditing,
  hasUsableJob,
  bn,
}: Props) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-sm font-bold leading-tight">
          {bn ? "মেশিন ও কস্ট" : "Machine & Cost"}
        </h2>
        <p className="text-[11px] text-muted-foreground">
          {bn ? "শিট সাইজ অনুযায়ী মেশিন স্বয়ংক্রিয় বাছাই" : "Machine auto-picked from sheet size"}
        </p>
      </div>

      {/* Machine grid */}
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

      {!hasUsableJob ? (
        <div className="rounded-lg border border-dashed border-border bg-muted/20 px-4 py-10 text-center text-xs text-muted-foreground">
          {bn ? "আগে জব ও লেআউট তৈরি করুন।" : "Add a job and layout first."}
        </div>
      ) : !cost ? (
        <div className="rounded-lg border border-amber-400/40 bg-amber-50/60 dark:bg-amber-950/20 px-4 py-3 text-xs text-amber-700 dark:text-amber-300">
          {bn ? "মেশিন বাছাই বা সাইজ মেলালে কস্ট দেখাবে।" : "Pick a fitting machine to see cost."}
        </div>
      ) : (
        <div className="space-y-3">
          <CostPanel
            cost={cost}
            markupPct={profitPct}
            onMarkupChange={onProfitChange}
            paperLabel={paperLabel}
            variantLabel={variantLabel}
            bn={bn}
            onDownloadPdf={onDownloadPdf}
          />
          <div className="flex justify-end gap-2 flex-wrap">
            {onSendToQuotation && (
              <button
                type="button"
                onClick={onSendToQuotation}
                className="inline-flex items-center gap-1.5 rounded-md border border-primary/40 bg-primary/5 px-3 py-2 text-xs font-semibold text-primary hover:bg-primary/10 transition"
              >
                <FileText className="h-3.5 w-3.5" />
                {bn ? "কোটেশনে পাঠাও" : "Send to Quotation"}
              </button>
            )}
            {isEditing && onSaveAsNew && (
              <button
                type="button"
                onClick={onSaveAsNew}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold hover:bg-muted transition"
              >
                <Save className="h-3.5 w-3.5" />
                {bn ? "নতুন হিসেবে সেভ" : "Save as new"}
              </button>
            )}
            <button
              type="button"
              onClick={onSaveQuote}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition"
            >
              <Save className="h-3.5 w-3.5" />
              {isEditing ? (bn ? "আপডেট" : "Update Quote") : bn ? "কোটেশন সেভ" : "Save Quote"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
