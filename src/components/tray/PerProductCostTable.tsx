// Per-product cost breakdown table for Press Tray.
// Shows how the shared combo cost is fairly split across each product,
// with an expandable "why?" explanation and a one-click quote exporter.

import * as React from "react";
import { ChevronDown, Copy, MessageCircle, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AllocationResult, ProductCostBreakdown } from "@/lib/tray/allocate";

const tk = (n: number) => `৳${Math.round(n).toLocaleString("en-US")}`;
const pct = (n: number) => `${(n * 100).toFixed(0)}%`;

function buildQuoteText(alloc: AllocationResult, bn: boolean): string {
  const lines: string[] = [];
  if (bn) {
    lines.push("স্যার, কোটেশন:");
    alloc.perProduct.forEach((p, i) => {
      lines.push(
        `${i + 1}. ${p.name} — ${p.qtyProduced.toLocaleString()} পিস = ${tk(p.total)} (${tk(p.perPiece)}/পিস)`
      );
    });
    lines.push("─────────────────");
    lines.push(`মোট: ${tk(alloc.grandTotal)}`);
    lines.push("");
    lines.push("— Sun Printing & Packaging");
    lines.push("📞 +8801349241386");
  } else {
    lines.push("Quotation:");
    alloc.perProduct.forEach((p, i) => {
      lines.push(
        `${i + 1}. ${p.name} — ${p.qtyProduced.toLocaleString()} pcs = ${tk(p.total)} (${tk(p.perPiece)}/pc)`
      );
    });
    lines.push("─────────────────");
    lines.push(`Total: ${tk(alloc.grandTotal)}`);
    lines.push("");
    lines.push("— Sun Printing & Packaging");
    lines.push("+8801349241386");
  }
  return lines.join("\n");
}

export default function PerProductCostTable({
  allocation,
  bn,
}: {
  allocation: AllocationResult;
  bn: boolean;
}) {
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildQuoteText(allocation, bn));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  const handleWhatsApp = () => {
    const txt = encodeURIComponent(buildQuoteText(allocation, bn));
    window.open(`https://wa.me/?text=${txt}`, "_blank");
  };

  return (
    <div className="rounded-xl border-2 border-primary/30 bg-primary/5 overflow-hidden">
      <div className="px-3 py-2 bg-primary/10 border-b border-primary/20">
        <h3 className="text-xs font-semibold text-primary uppercase tracking-wider">
          {bn ? "প্রতি প্রোডাক্টে কত পড়ছে" : "Per-product cost"}
        </h3>
        <p className="text-[10px] text-muted-foreground mt-0.5">
          {bn
            ? "শেয়ার্ড খরচ ন্যায্যভাবে ভাগ করা হয়েছে — বিস্তারিত দেখতে ক্লিক করুন"
            : "Shared costs fairly split — click a row for breakdown"}
        </p>
      </div>

      <div className="divide-y divide-border">
        {allocation.perProduct.map((p) => {
          const open = expandedId === p.jobId;
          return (
            <div key={p.jobId}>
              <button
                onClick={() => setExpandedId(open ? null : p.jobId)}
                className="w-full px-3 py-2.5 text-left hover:bg-background/50 transition"
                style={{ borderLeft: `3px solid ${p.color}` }}
              >
                <div className="flex items-center gap-2">
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 text-muted-foreground shrink-0 transition-transform",
                      open && "rotate-180"
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-sm font-semibold truncate">{p.name}</span>
                      <span className="text-[10px] text-muted-foreground font-mono shrink-0">
                        {p.qtyProduced.toLocaleString()} {bn ? "পিস" : "pc"}
                      </span>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-sm font-bold tabular-nums">{tk(p.total)}</div>
                    <div className="text-[10px] text-muted-foreground tabular-nums">
                      {tk(p.perPiece)}/{bn ? "পিস" : "pc"}
                    </div>
                  </div>
                </div>
              </button>

              {open && <Breakdown p={p} bn={bn} />}
            </div>
          );
        })}
      </div>

      {/* Grand total */}
      <div className="px-3 py-2.5 bg-primary/10 border-t-2 border-primary/30">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold">
            {bn ? "মোট (সব মিলিয়ে)" : "Grand total"}
          </span>
          <span className="text-lg font-display font-bold text-primary tabular-nums">
            {tk(allocation.grandTotal)}
          </span>
        </div>
        <div className="text-[10px] text-muted-foreground mt-0.5 flex flex-wrap gap-x-2">
          <span>{bn ? "খরচ" : "Cost"}: {tk(allocation.costSubtotal)}</span>
          <span>+</span>
          <span>{bn ? "লাভ" : "Profit"}: {tk(allocation.profitTotal)}</span>
        </div>
      </div>

      {/* Quote export */}
      <div className="px-3 py-2 bg-surface/40 border-t border-border flex gap-2">
        <button
          onClick={handleCopy}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs font-medium hover:border-primary hover:text-primary transition"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? (bn ? "কপি হয়েছে" : "Copied") : (bn ? "কোটেশন কপি" : "Copy quote")}
        </button>
        <button
          onClick={handleWhatsApp}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md bg-[#25D366] text-white px-2.5 py-1.5 text-xs font-semibold hover:bg-[#22c55e] transition"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          WhatsApp
        </button>
      </div>
    </div>
  );
}

function Breakdown({ p, bn }: { p: ProductCostBreakdown; bn: boolean }) {
  return (
    <div className="px-3 pb-3 pt-1 bg-background/40 border-t border-border/50 space-y-2">
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
        <Line
          label={bn ? "কাগজ" : "Paper"}
          hint={bn ? `${pct(p.areaSharePct)} জায়গা` : `${pct(p.areaSharePct)} area`}
          value={p.paperShare}
        />
        <Line
          label={bn ? "প্লেট" : "Plate"}
          hint={bn ? `${p.platesShareNum}/${p.platesShareDen} প্লেট` : `${p.platesShareNum}/${p.platesShareDen} plates`}
          value={p.plateShare}
        />
        <Line
          label={bn ? "ইম্প্রেশন" : "Impression"}
          hint={bn ? `${pct(p.upsSharePct)} ups` : `${pct(p.upsSharePct)} ups`}
          value={p.impressionShare}
        />
        <Line
          label={bn ? "কাটিং" : "Cutting"}
          hint={bn ? `${pct(p.areaSharePct)} জায়গা` : `${pct(p.areaSharePct)} area`}
          value={p.cuttingShare}
        />
        {p.finishingCost > 0 && (
          <Line
            label={bn ? "ফিনিশিং" : "Finishing"}
            hint={bn ? "শুধু এই প্রোডাক্টের" : "own only"}
            value={p.finishingCost}
            full
          />
        )}
        <Line
          label={bn ? "প্যাকেজিং" : "Packaging"}
          hint={bn ? `${Math.ceil(p.qtyProduced / 100)} × ১০০` : `${Math.ceil(p.qtyProduced / 100)} × 100`}
          value={p.packagingCost}
          full
        />
      </div>

      <div className="border-t border-border pt-1.5 space-y-0.5 text-[11px]">
        <div className="flex justify-between text-muted-foreground">
          <span>{bn ? "সাবটোটাল" : "Subtotal"}</span>
          <span className="tabular-nums">{tk(p.subtotal)}</span>
        </div>
        <div className="flex justify-between text-muted-foreground">
          <span>{bn ? `+ লাভ (${p.profitPct}%)` : `+ Profit (${p.profitPct}%)`}</span>
          <span className="tabular-nums">{tk(p.profit)}</span>
        </div>
        <div className="flex justify-between font-bold pt-0.5 border-t border-border/50">
          <span>{bn ? "মোট" : "Total"}</span>
          <span className="tabular-nums">{tk(p.total)}</span>
        </div>
      </div>

      <p className="text-[10px] text-muted-foreground italic leading-snug bg-muted/40 rounded px-2 py-1.5">
        {bn
          ? `কেন এই ভাগ? এই প্রোডাক্ট শিটের ${pct(p.areaSharePct)} জায়গা নিয়েছে এবং ${p.platesShareNum} টি প্লেট ব্যবহার করছে (মোট ${p.platesShareDen} টির মধ্যে)।`
          : `Why this split? This product takes ${pct(p.areaSharePct)} of the sheet area and uses ${p.platesShareNum} of ${p.platesShareDen} shared plates.`}
      </p>
    </div>
  );
}

function Line({
  label, hint, value, full,
}: { label: string; hint: string; value: number; full?: boolean }) {
  return (
    <div className={cn("flex items-baseline justify-between gap-1", full && "col-span-2")}>
      <span className="text-muted-foreground truncate">
        {label} <span className="text-[10px] opacity-70">({hint})</span>
      </span>
      <span className="font-mono tabular-nums shrink-0">{tk(value)}</span>
    </div>
  );
}
