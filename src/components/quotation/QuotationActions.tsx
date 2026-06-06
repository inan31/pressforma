// Stage 5 — Save / WhatsApp / PDF action group for /quotation page.
import { Download, MessageCircle, Save } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  onSave: () => void;
  onWhatsApp: () => void;
  onDownloadPdf: () => void;
  isUpdate: boolean;
  bn: boolean;
  disabled?: boolean;
}

export default function QuotationActions({
  onSave,
  onWhatsApp,
  onDownloadPdf,
  isUpdate,
  bn,
  disabled,
}: Props) {
  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={onSave}
        disabled={disabled}
        className={cn(
          "inline-flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-semibold hover:bg-muted transition",
          disabled && "opacity-50 cursor-not-allowed",
        )}
      >
        <Save className="h-4 w-4" />
        {isUpdate
          ? bn
            ? "আপডেট সেভ"
            : "Update Saved"
          : bn
          ? "সেভ করুন"
          : "Save Quotation"}
      </button>
      <button
        type="button"
        onClick={onWhatsApp}
        disabled={disabled}
        className={cn(
          "inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition",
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
          "inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition",
          disabled && "opacity-50 cursor-not-allowed",
        )}
      >
        <Download className="h-4 w-4" />
        {bn ? "PDF ডাউনলোড" : "Download PDF"}
      </button>
    </div>
  );
}
