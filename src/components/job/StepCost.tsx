// Stage 1 — Step 4: Cost only.
// Machine selection moved to StepMachine. This step renders the final cost
// panel, profit input, and save / PDF / send-to-quotation actions.

import { Save, FileText } from "lucide-react";
import CostPanel from "@/components/job/CostPanel";
import type { JobCostResult } from "@/lib/job/cost";

interface Props {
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
    <div className="space-y-4 pb-20 md:pb-0">
      <div>
        <h2 className="text-sm font-bold leading-tight">
          {bn ? "কস্ট" : "Cost"}
        </h2>
        <p className="text-[11px] text-muted-foreground">
          {bn ? "চূড়ান্ত হিসাব — সেভ বা PDF করুন" : "Final calculation — save or export PDF"}
        </p>
      </div>

      {!hasUsableJob ? (
        <div className="rounded-lg border border-dashed border-border bg-muted/20 px-4 py-10 text-center text-xs text-muted-foreground">
          {bn
            ? "কস্ট দেখতে আগে অর্ডার, কাগজ ও লেআউট ঠিক করুন।"
            : "Complete Order, Paper and Layout to see cost."}
        </div>
      ) : !cost ? (
        <div className="rounded-lg border border-amber-400/40 bg-amber-50/60 dark:bg-amber-950/20 px-4 py-3 text-xs text-amber-700 dark:text-amber-300">
          {bn
            ? "কোনো মেশিন এই শীট নিতে পারছে না — Step 3-এ ফিরে অন্য মেশিন বা ছোট শীট বাছুন।"
            : "No machine fits the current sheet — go back to Step 3 and pick another, or choose a smaller sheet."}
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
