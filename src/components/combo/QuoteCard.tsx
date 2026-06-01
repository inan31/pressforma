// QuoteCard — per-customer quotation card for one job in the combo plan.
// Shows area share, cost breakdown, suggested selling price and share actions.

import { useState } from "react";
import { Copy, Share2, Check } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import type { ComboJobResult, ComboResult } from "@/lib/combo";
import { cn } from "@/lib/utils";

const tk = (n: number) =>
  `৳${Math.round(n).toLocaleString("en-US")}`;
const tkFine = (n: number) =>
  `৳${n.toFixed(n < 10 ? 2 : 0)}`;

interface QuoteCardProps {
  pj: ComboJobResult;
  result: ComboResult;
  bn: boolean;
}

export function QuoteCard({ pj, result, bn }: QuoteCardProps) {
  const [markup, setMarkup] = useState(30);
  const [copied, setCopied] = useState(false);

  const totalPieces = pj.upsPerSheet * result.totalSheets;
  const unitCost = pj.unitCost;
  const sellingUnit = unitCost * (1 + markup / 100);
  const totalSelling = sellingUnit * pj.job.qty;

  const buildText = () => {
    const lines = [
      bn ? `🖨️ ${pj.job.name} — কোটেশন` : `🖨️ ${pj.job.name} — Quote`,
      `${bn ? "সাইজ" : "Size"}: ${pj.job.pieceW}×${pj.job.pieceH}″`,
      `${bn ? "পরিমাণ" : "Quantity"}: ${pj.job.qty} pcs`,
      `${bn ? "প্রতি পিস" : "Per piece"}: ${tkFine(sellingUnit)}`,
      `${bn ? "মোট" : "Total"}: ${tk(totalSelling)}`,
      "",
      `${bn ? "যোগাযোগ" : "Contact"}: +8801349241386`,
    ];
    return lines.join("\n");
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildText());
      setCopied(true);
      toast.success(bn ? "কপি হয়েছে" : "Copied");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error(bn ? "কপি ব্যর্থ" : "Copy failed");
    }
  };

  const handleWhatsApp = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(buildText())}`;
    window.open(url, "_blank", "noopener");
  };

  return (
    <div
      className="rounded-xl border-2 border-border bg-background p-3.5 space-y-3"
      style={{ borderLeftColor: pj.job.color, borderLeftWidth: 5 }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h4 className="font-display text-sm font-bold truncate">{pj.job.name}</h4>
          <p className="text-[10px] text-muted-foreground font-mono">
            {pj.job.pieceW}×{pj.job.pieceH}″ · {pj.job.qty} pcs
          </p>
        </div>
        <span className="rounded-full bg-primary/10 text-primary text-[10px] font-bold px-2 py-0.5">
          {pj.areaPct.toFixed(0)}% {bn ? "এরিয়া" : "area"}
        </span>
      </div>

      {/* Cost share grid */}
      <div className="grid grid-cols-3 gap-1.5 text-center">
        <Cell
          label={bn ? "প্লেট অংশ" : "Plate"}
          value={tk(pj.allocatedCost * 0.25)}
        />
        <Cell
          label={bn ? "কাগজ" : "Paper"}
          value={tk(pj.allocatedCost * 0.55)}
        />
        <Cell
          label={bn ? "প্রিন্ট" : "Print"}
          value={tk(pj.allocatedCost * 0.20)}
        />
      </div>

      {/* Cost lines */}
      <div className="rounded-lg bg-muted/30 p-2.5 space-y-1.5">
        <Row
          label={bn ? "মোট cost share" : "Total cost share"}
          value={tk(pj.allocatedCost)}
        />
        <Row
          label={bn ? "প্রতি পিস cost" : "Per-piece cost"}
          value={tkFine(unitCost)}
          accent
        />
      </div>

      {/* Markup slider */}
      <div>
        <div className="flex items-center justify-between text-[11px] mb-1">
          <span className="text-muted-foreground">
            {bn ? `মার্কআপ ${markup}%` : `Markup ${markup}%`}
          </span>
          <span className="font-mono font-bold text-success">
            {tkFine(sellingUnit)} / pc
          </span>
        </div>
        <Slider
          value={[markup]}
          onValueChange={(v) => setMarkup(v[0])}
          min={0}
          max={100}
          step={5}
        />
      </div>

      {/* Suggested selling */}
      <div className="rounded-lg border border-success/40 bg-success/5 p-2.5 flex items-baseline justify-between">
        <span className="text-[11px] text-muted-foreground uppercase tracking-wider">
          {bn ? "সাজেস্টেড দাম" : "Suggested price"}
        </span>
        <span className="font-display text-base font-bold text-success">
          {tk(totalSelling)}
        </span>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={handleCopy}
          className={cn(
            "flex-1 inline-flex items-center justify-center gap-1.5 rounded-md border border-border bg-surface px-2 py-1.5 text-xs font-medium hover:bg-muted transition",
            copied && "border-success/40 text-success bg-success/5"
          )}
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {bn ? "কপি" : "Copy"}
        </button>
        <button
          onClick={handleWhatsApp}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md bg-success/90 hover:bg-success px-2 py-1.5 text-xs font-semibold text-success-foreground transition"
        >
          <Share2 className="h-3.5 w-3.5" />
          WhatsApp
        </button>
      </div>
    </div>
  );
}

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-muted/40 px-1.5 py-1.5">
      <div className="text-[9px] text-muted-foreground uppercase tracking-wider">
        {label}
      </div>
      <div className="text-[11px] font-bold font-mono tabular-nums">{value}</div>
    </div>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <span
        className={cn(
          "text-xs font-bold tabular-nums",
          accent && "text-primary text-sm"
        )}
      >
        {value}
      </span>
    </div>
  );
}
