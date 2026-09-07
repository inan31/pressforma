// Stage 5 — Save (draft/final) / WhatsApp / PDF action group for /quotation page.
import { Download, MessageCircle, FileCheck2, FileClock } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  onSaveDraft: () => void;
  onSaveFinal: () => void;
  onWhatsApp: () => void;
  onDownloadPdf: () => void;
  isUpdate: boolean;
  bn: boolean;
  disabled?: boolean;
}

export default function QuotationActions({
  onSaveDraft,
  onSaveFinal,
  onWhatsApp,
  onDownloadPdf,
  isUpdate,
  bn,
  disabled,
}: Props) {
  const base =
    "inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition";
  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={onSaveDraft}
        disabled={disabled}
        className={cn(
          base,
          "border border-border bg-background hover:bg-muted",
          disabled && "opacity-50 cursor-not-allowed",
        )}
      >
        <FileClock className="h-4 w-4" />
        {bn ? "সেভ কোটেশন (ড্রাফট)" : "Save Quotation (Draft)"}
      </button>
      <button
        type="button"
        onClick={onSaveFinal}
        disabled={disabled}
        className={cn(
          base,
          "border border-emerald-600/40 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-600/20",
          disabled && "opacity-50 cursor-not-allowed",
        )}
      >
        <FileCheck2 className="h-4 w-4" />
        {bn ? "সেভ কোটেশন (ফাইনাল)" : "Save Quotation (Final)"}
      </button>
      {isUpdate && (
        <p className="text-center text-[10px] text-muted-foreground">
          {bn ? "সেভ করা কোটেশনটিই আপডেট হবে" : "Updates the saved quotation"}
        </p>
      )}
      <button
        type="button"
        onClick={onWhatsApp}
        disabled={disabled}
        className={cn(
          base,
          "bg-emerald-600 text-white hover:bg-emerald-700",
          disabled && "opacity-50 cursor-not-allowed",
        )}
      >
        <MessageCircle className="h-4 w-4" />
        {bn ? "WhatsApp শেয়ার" : "WhatsApp Share"}
      </button>
      <button
        type="button"
        onClick={onDownloadPdf}
        disabled={disabled}
        className={cn(
          base,
          "bg-primary text-primary-foreground hover:bg-primary/90",
          disabled && "opacity-50 cursor-not-allowed",
        )}
      >
        <Download className="h-4 w-4" />
        {bn ? "PDF ডাউনলোড" : "Download PDF"}
      </button>
    </div>
  );
}
