import { useI18n } from "@/lib/i18n";
import { Printer, Copy, MessageCircle, Check } from "lucide-react";
import * as React from "react";
import type { PlanJob } from "@/lib/plan/types";
import type { Recommendation } from "@/lib/plan/engine";
import { PAPER_LABEL } from "@/lib/brain/rates";

function buildSummary(job: PlanJob, r: Recommendation, sellingTotal: number, profitPct: number): string {
  const paperEn = PAPER_LABEL[job.paper].en;
  const perPiece = (sellingTotal / Math.max(1, job.qty)).toFixed(2);
  const lines = [
    `Sun Printing & Packaging`,
    `━━━━━━━━━━━━━━━━━━━━━`,
    `► Job: ${job.name} (${job.qty} pcs)`,
    `► Size: ${job.pieceW}×${job.pieceH} mm · ${job.colors} · ${job.sides}`,
    `► Paper: ${paperEn}`,
    `► Plan: ${r.title}`,
    `► Sheets: ${r.fullSheetsNeeded} · Plates: ${r.plates} · Ups: ${r.ups}`,
    ``,
    `► Print cost: ৳${Math.round(r.printCost).toLocaleString()}`,
  ];
  if (r.finishing.total > 0) {
    lines.push(`► Finishing: ৳${Math.round(r.finishing.total).toLocaleString()}`);
  }
  lines.push(
    `► Total cost: ৳${Math.round(r.totalCost).toLocaleString()}`,
    `► Selling (${profitPct}% profit): ৳${Math.round(sellingTotal).toLocaleString()}`,
    `► Per piece: ৳${perPiece} / piece`,
    ``,
    `📞 +8801349241386`,
  );
  return lines.join("\n");
}

export default function JobCardActions({
  job, recommended, sellingTotal, profitPct,
}: {
  job: PlanJob;
  recommended: Recommendation;
  sellingTotal: number;
  profitPct: number;
}) {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const [copied, setCopied] = React.useState(false);

  const summary = buildSummary(job, recommended, sellingTotal, profitPct);

  const onPrint = () => window.print();
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };
  const onWhatsapp = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(summary)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const btn = "inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition";

  return (
    <div className="flex flex-wrap items-center gap-1.5" data-no-print>
      <button type="button" onClick={onPrint} className={btn} aria-label="Print">
        <Printer className="h-3.5 w-3.5" />
        {bn ? "ছাপান" : "Print"}
      </button>
      <button type="button" onClick={onCopy} className={btn} aria-label="Copy">
        {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
        {copied ? (bn ? "কপি হয়েছে" : "Copied") : (bn ? "কপি" : "Copy")}
      </button>
      <button type="button" onClick={onWhatsapp} className={btn} aria-label="WhatsApp">
        <MessageCircle className="h-3.5 w-3.5 text-success" />
        WhatsApp
      </button>
    </div>
  );
}
