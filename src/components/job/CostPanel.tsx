// Stage 6 + 10 — revealed cost breakdown with markup slider + WhatsApp/Copy/PDF export.
import { useState } from "react";
import { toast } from "sonner";
import { Copy, MessageCircle, Check, Receipt, FileDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatBDT, formatBDTPrecise, type JobCostResult } from "@/lib/job/cost";
import { FINISHING_LABELS, type FinishingType } from "@/lib/job/finishing";

interface Props {
  cost: JobCostResult | null;
  markupPct: number;
  onMarkupChange: (n: number) => void;
  paperLabel: string;
  variantLabel: string;
  bn?: boolean;
  onDownloadPdf?: () => void | Promise<void>;
}

const WHATSAPP_NUMBER = "8801349241386";

function buildQuoteText(cost: JobCostResult, paperLabel: string, bn: boolean): string {
  const lines: string[] = [];
  if (bn) {
    lines.push("স্যার, কোটেশন:");
    lines.push(`কাগজ: ${paperLabel}`);
    lines.push("─────────────────");
    cost.perJob.forEach((p, i) => {
      lines.push(
        `${i + 1}. ${p.name} — ${p.qty.toLocaleString("en-US")} পিস = ${formatBDT(p.withMarkup)} (${formatBDTPrecise(p.perPiece)}/পিস)`,
      );
      const fins = Object.keys(p.finishingBreakdown) as FinishingType[];
      if (fins.length > 0) {
        const list = fins.map((t) => FINISHING_LABELS[t].bn).join(", ");
        lines.push(`   • ফিনিশিং: ${list} — ${formatBDT(p.finishingTotal)}`);
      }
    });
    lines.push("─────────────────");
    lines.push(`মোট: ${formatBDT(cost.totals.grandTotal)}`);
    lines.push("");
    lines.push("— Sun Printing & Packaging");
    lines.push("+8801349241386");
  } else {
    lines.push("Quotation:");
    lines.push(`Paper: ${paperLabel}`);
    lines.push("─────────────────");
    cost.perJob.forEach((p, i) => {
      lines.push(
        `${i + 1}. ${p.name} — ${p.qty.toLocaleString("en-US")} pcs = ${formatBDT(p.withMarkup)} (${formatBDTPrecise(p.perPiece)}/pc)`,
      );
      const fins = Object.keys(p.finishingBreakdown) as FinishingType[];
      if (fins.length > 0) {
        const list = fins.map((t) => FINISHING_LABELS[t].en).join(", ");
        lines.push(`   • Finishing: ${list} — ${formatBDT(p.finishingTotal)}`);
      }
    });
    lines.push("─────────────────");
    lines.push(`Total: ${formatBDT(cost.totals.grandTotal)}`);
    lines.push("");
    lines.push("— Sun Printing & Packaging");
    lines.push("+8801349241386");
  }
  return lines.join("\n");
}

export default function CostPanel({
  cost,
  markupPct,
  onMarkupChange,
  paperLabel,
  variantLabel,
  bn,
  onDownloadPdf,
}: Props) {
  const [copied, setCopied] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);

  if (!cost) return null;

  const quoteText = buildQuoteText(cost, paperLabel, !!bn);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(quoteText);
      setCopied(true);
      toast.success(bn ? "কপি হয়েছে" : "Copied to clipboard");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error(bn ? "কপি করা যায়নি" : "Copy failed");
    }
  };

  const handleWhatsApp = () => {
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(quoteText)}`;
    window.open(url, "_blank", "noopener");
  };

  return (
    <section className="rounded-xl border-2 border-primary/30 bg-gradient-to-br from-primary/5 via-background to-accent/5 p-4 space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">
            <Receipt className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold leading-tight">
              {bn ? "মূল্য হিসাব" : "Price Breakdown"}
            </h2>
            <p className="text-[10px] text-muted-foreground">
              {bn ? "লেআউট" : "Layout"}: <span className="font-mono">{variantLabel}</span>
            </p>
          </div>
        </div>

        {/* Markup slider */}
        <div className="flex items-center gap-2 flex-1 md:flex-none md:min-w-[280px]">
          <label htmlFor="cost-markup-slider" className="text-[10px] text-muted-foreground whitespace-nowrap">
            {bn ? "লাভ" : "Markup"}
          </label>
          <input
            id="cost-markup-slider"
            type="range"
            min={0}
            max={100}
            step={1}
            value={markupPct}
            onChange={(e) => onMarkupChange(Number(e.target.value))}
            aria-valuetext={`${markupPct}%`}
            aria-label={bn ? "মার্কআপ শতাংশ" : "Markup percentage"}
            className="flex-1 accent-primary cursor-pointer"
          />
          <span className="text-xs font-bold font-mono tabular-nums w-12 text-right text-primary">
            {markupPct}%
          </span>
        </div>
      </div>

      {/* Per-job table */}
      <div className="rounded-lg border border-border bg-background overflow-x-auto">
        <table className="w-full text-xs">
          <caption className="sr-only">
            {bn ? "জব-অনুযায়ী মূল্য ভাঙ্গন" : "Per-job cost breakdown with quantity, ups, finishing, total and per-piece price"}
          </caption>
          <thead className="bg-muted/40">
            <tr className="text-[10px] uppercase tracking-wider text-muted-foreground">
              <th className="text-left px-2 py-1.5">{bn ? "জব" : "Job"}</th>
              <th className="text-right px-2 py-1.5">{bn ? "পিস" : "Qty"}</th>
              <th className="text-right px-2 py-1.5">Ups</th>
              <th className="text-right px-2 py-1.5">{bn ? "ফিনিশিং" : "Finishing"}</th>
              <th className="text-right px-2 py-1.5">{bn ? "মোট" : "Total"}</th>
              <th className="text-right px-2 py-1.5">{bn ? "পিস প্রতি" : "Per piece"}</th>
            </tr>
          </thead>
          <tbody>
            {cost.perJob.map((p) => {
              const fins = Object.keys(p.finishingBreakdown) as FinishingType[];
              return (
                <tr key={p.jobId} className="border-t border-border/60 align-top">
                  <td className="px-2 py-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="inline-block h-3 w-3 rounded-sm shrink-0"
                        style={{ background: p.color }}
                      />
                      <span className="truncate font-medium">{p.name}</span>
                    </div>
                  </td>
                  <td className="text-right px-2 py-1.5 font-mono tabular-nums">
                    {p.qty.toLocaleString("en-US")}
                  </td>
                  <td className="text-right px-2 py-1.5 font-mono tabular-nums text-muted-foreground">
                    {p.upsPerSheet}
                  </td>
                  <td className="text-right px-2 py-1.5">
                    {fins.length === 0 ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      <div className="flex flex-col items-end gap-0.5">
                        <span className="font-mono tabular-nums text-accent font-semibold">
                          {formatBDT(p.finishingTotal)}
                        </span>
                        <span className="text-[9px] text-muted-foreground truncate max-w-[140px]">
                          {fins.map((t) => (bn ? FINISHING_LABELS[t].bn : FINISHING_LABELS[t].en)).join(", ")}
                        </span>
                      </div>
                    )}
                  </td>
                  <td className="text-right px-2 py-1.5 font-mono tabular-nums font-semibold">
                    {formatBDT(p.withMarkup)}
                  </td>
                  <td className="text-right px-2 py-1.5 font-mono tabular-nums text-primary font-semibold">
                    {formatBDTPrecise(p.perPiece)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Totals breakdown */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-2 text-[11px]">
        <Stat label={bn ? "কাগজ" : "Paper"} value={formatBDT(cost.totals.paper)} />
        <Stat label={bn ? "প্লেট" : "Plate"} value={formatBDT(cost.totals.plate)} />
        <Stat label={bn ? "ইমপ্রেশন" : "Impression"} value={formatBDT(cost.totals.impression)} />
        <Stat label={bn ? "ফিনিশিং" : "Finishing"} value={formatBDT(cost.totals.finishing)} />
        <Stat
          label={bn ? "সাবটোটাল" : "Subtotal"}
          value={formatBDT(cost.totals.subtotal)}
          muted
        />
        <Stat
          label={bn ? `+লাভ (${markupPct}%)` : `+Markup (${markupPct}%)`}
          value={formatBDT(cost.totals.markupAmount)}
          muted
        />
      </div>

      {/* Grand total + actions */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pt-2 border-t-2 border-dashed border-primary/30">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
            {bn ? "চূড়ান্ত মূল্য" : "Grand Total"}
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-primary leading-tight">
            {formatBDT(cost.totals.grandTotal)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCopy}
            aria-label={bn ? "কোটেশন কপি করুন" : "Copy quote text"}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 min-h-11 md:min-h-0 md:py-2 text-xs font-semibold",
              "hover:bg-muted transition-colors",
            )}
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? (bn ? "কপি হয়েছে" : "Copied") : bn ? "কোটেশন কপি" : "Copy Quote"}
          </button>
          {onDownloadPdf && (
            <button
              type="button"
              onClick={async () => {
                if (pdfBusy) return;
                setPdfBusy(true);
                try { await onDownloadPdf(); } finally { setPdfBusy(false); }
              }}
              disabled={pdfBusy}
              aria-label={bn ? "PDF কোটেশন ডাউনলোড করুন" : "Download PDF quote"}
              className="inline-flex items-center gap-1.5 rounded-md border-2 border-primary/40 bg-primary/5 hover:bg-primary/10 text-primary px-3 min-h-11 md:min-h-0 md:py-2 text-xs font-semibold transition-colors disabled:opacity-60"
            >
              <FileDown className="h-3.5 w-3.5" />
              {pdfBusy ? (bn ? "তৈরি হচ্ছে..." : "Generating...") : bn ? "PDF ডাউনলোড" : "Download PDF"}
            </button>
          )}
          <button
            type="button"
            onClick={handleWhatsApp}
            aria-label={bn ? "হোয়াটসঅ্যাপে পাঠান" : "Send via WhatsApp"}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 hover:bg-emerald-600 px-3 min-h-11 md:min-h-0 md:py-2 text-xs font-semibold text-white transition-colors"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            {bn ? "হোয়াটসঅ্যাপ" : "WhatsApp"}
          </button>
        </div>
      </div>
    </section>
  );
}

function Stat({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-md border border-border px-2 py-1.5",
        muted ? "bg-muted/30" : "bg-background",
      )}
    >
      <div className="text-[9px] uppercase tracking-wider text-muted-foreground truncate">
        {label}
      </div>
      <div className="text-xs font-mono tabular-nums font-semibold">{value}</div>
    </div>
  );
}
