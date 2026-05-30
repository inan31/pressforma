// Full quotation breakdown — Solution360-style line items with toggles.
import { useMemo } from "react";
import { Send } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Scenario } from "@/lib/brain/scenarios";
import type { Rates } from "@/lib/brain/rates";
import {
  buildQuotation,
  type QuotationToggles,
  type FinishingToggle,
} from "@/lib/brain/quotation";

const finishingKeys: { key: FinishingToggle; en: string; bn: string }[] = [
  { key: "laminationGloss", en: "Lamination (Gloss)", bn: "ল্যামিনেশন (গ্লসি)" },
  { key: "laminationMatte", en: "Lamination (Matte)", bn: "ল্যামিনেশন (ম্যাট)" },
  { key: "uvFull", en: "Full UV", bn: "ফুল UV" },
  { key: "spotUv", en: "Spot UV", bn: "স্পট UV" },
  { key: "foil", en: "Foil", bn: "ফয়েল" },
  { key: "dieCut", en: "Die-Cut", bn: "ডাই-কাট" },
];

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.round(n));
}
function fmt2(n: number) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(n);
}

export default function QuotationBreakdown({
  scenario,
  qty,
  jobName,
  rates,
  toggles,
  onTogglesChange,
  bn,
}: {
  scenario: Scenario;
  qty: number;
  jobName: string;
  rates: Rates;
  toggles: QuotationToggles;
  onTogglesChange: (t: QuotationToggles) => void;
  bn: boolean;
}) {
  const quote = useMemo(
    () => buildQuotation(scenario, qty, rates, toggles, bn),
    [scenario, qty, rates, toggles, bn],
  );

  const setEnabled = (k: FinishingToggle, v: boolean) =>
    onTogglesChange({ ...toggles, enabled: { ...toggles.enabled, [k]: v } });

  const sendWhatsApp = () => {
    const lines = quote.lines
      .map((l) => `${String(l.sl).padStart(2, "0")}. ${l.label} — ৳${fmt(l.amount)}`)
      .join("\n");
    const msg = `*${jobName}* — ${qty} pcs\n*${scenario.title}*\n\n${lines}\n\n` +
      `Sub Total: ৳${fmt(quote.subtotal)}\n` +
      `Profit (${toggles.profitPct}%): ৳${fmt(quote.profitAmount)}\n` +
      `VAT (${toggles.vatPct}%): ৳${fmt(quote.vatAmount)}\n` +
      `*TOTAL: ৳${fmt(quote.total)}*\n` +
      `Per piece: ৳${fmt2(quote.perPiece)}`;
    const url = `https://wa.me/8801349241386?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank");
  };

  return (
    <div className="rounded-xl border border-border bg-surface/60 p-4 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            {bn ? "ফুল কোটেশন" : "Full Quotation"}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {bn
              ? `স্ট্রাটেজি: ${scenario.title} · ${qty} পিস`
              : `Strategy: ${scenario.title} · ${qty} pcs`}
          </p>
        </div>
        <button
          onClick={sendWhatsApp}
          className="inline-flex items-center gap-1.5 rounded-md bg-success/10 border border-success/40 text-success px-3 py-1.5 text-xs font-semibold hover:bg-success/20 transition"
        >
          <Send className="h-3.5 w-3.5" />
          WhatsApp
        </button>
      </div>

      {/* Finishing toggles */}
      <div className="rounded-lg border border-border/60 bg-background/40 p-3">
        <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-2">
          {bn ? "ফিনিশিং অপশন" : "Finishing options"}
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {finishingKeys.map((f) => (
            <label
              key={f.key}
              className="flex items-center gap-2 text-xs cursor-pointer rounded px-2 py-1.5 hover:bg-muted/40 transition"
            >
              <input
                type="checkbox"
                checked={toggles.enabled[f.key]}
                onChange={(e) => setEnabled(f.key, e.target.checked)}
              />
              <span>{bn ? f.bn : f.en}</span>
            </label>
          ))}
          <label className="flex items-center gap-2 text-xs cursor-pointer rounded px-2 py-1.5 hover:bg-muted/40 transition">
            <input
              type="checkbox"
              checked={toggles.includePackaging}
              onChange={(e) => onTogglesChange({ ...toggles, includePackaging: e.target.checked })}
            />
            <span>{bn ? "প্যাকেজিং" : "Packaging"}</span>
          </label>
          <label className="flex items-center gap-2 text-xs cursor-pointer rounded px-2 py-1.5 hover:bg-muted/40 transition">
            <input
              type="checkbox"
              checked={toggles.includeCarrying}
              onChange={(e) => onTogglesChange({ ...toggles, includeCarrying: e.target.checked })}
            />
            <span>{bn ? "ক্যারিং" : "Carrying"}</span>
          </label>
        </div>
      </div>

      {/* Line items table */}
      <div className="overflow-x-auto rounded-lg border border-border bg-background/40">
        <table className="w-full text-xs md:text-sm">
          <thead className="bg-muted/40">
            <tr className="text-left text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
              <th className="py-2 px-2 w-10">#</th>
              <th className="py-2 px-2">{bn ? "আইটেম" : "Item"}</th>
              <th className="py-2 px-2">{bn ? "পরিমাণ" : "Qty"}</th>
              <th className="py-2 px-2">{bn ? "রেট" : "Rate"}</th>
              <th className="py-2 px-2 text-right">{bn ? "টাকা" : "Amount"}</th>
            </tr>
          </thead>
          <tbody>
            {quote.lines.map((l) => (
              <tr key={l.sl} className="border-t border-border/50">
                <td className="px-2 py-1.5 font-mono text-muted-foreground">
                  {String(l.sl).padStart(2, "0")}
                </td>
                <td className="px-2 py-1.5 font-medium">{l.label}</td>
                <td className="px-2 py-1.5 text-muted-foreground">{l.qty}</td>
                <td className="px-2 py-1.5 text-muted-foreground text-[11px]">{l.rate}</td>
                <td className="px-2 py-1.5 text-right font-mono">৳{fmt(l.amount)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-border bg-muted/20">
              <td colSpan={4} className="px-2 py-2 text-right text-muted-foreground">
                {bn ? "সাব টোটাল" : "Sub Total"}
              </td>
              <td className="px-2 py-2 text-right font-mono font-semibold">
                ৳{fmt(quote.subtotal)}
              </td>
            </tr>
            <tr>
              <td colSpan={3} className="px-2 py-1.5 text-right text-muted-foreground">
                {bn ? "প্রফিট" : "Profit"}
              </td>
              <td className="px-2 py-1.5">
                <div className="flex items-center gap-1 justify-end">
                  <input
                    type="number"
                    value={toggles.profitPct}
                    onChange={(e) =>
                      onTogglesChange({ ...toggles, profitPct: +e.target.value || 0 })
                    }
                    className="w-14 rounded border border-border bg-surface px-1.5 py-0.5 text-xs text-right font-mono"
                  />
                  <span className="text-xs text-muted-foreground">%</span>
                </div>
              </td>
              <td className="px-2 py-1.5 text-right font-mono">৳{fmt(quote.profitAmount)}</td>
            </tr>
            <tr>
              <td colSpan={3} className="px-2 py-1.5 text-right text-muted-foreground">
                VAT
              </td>
              <td className="px-2 py-1.5">
                <div className="flex items-center gap-1 justify-end">
                  <input
                    type="number"
                    value={toggles.vatPct}
                    onChange={(e) =>
                      onTogglesChange({ ...toggles, vatPct: +e.target.value || 0 })
                    }
                    className="w-14 rounded border border-border bg-surface px-1.5 py-0.5 text-xs text-right font-mono"
                  />
                  <span className="text-xs text-muted-foreground">%</span>
                </div>
              </td>
              <td className="px-2 py-1.5 text-right font-mono">৳{fmt(quote.vatAmount)}</td>
            </tr>
            <tr className="border-t-2 border-primary/40 bg-primary/5">
              <td colSpan={4} className="px-2 py-2.5 text-right font-bold">
                {bn ? "মোট" : "TOTAL"}
              </td>
              <td className="px-2 py-2.5 text-right font-mono font-bold text-primary text-base">
                ৳{fmt(quote.total)}
              </td>
            </tr>
            <tr>
              <td colSpan={4} className="px-2 py-1.5 text-right text-muted-foreground text-[11px]">
                {bn ? "প্রতি পিস" : "@ Per piece"}
              </td>
              <td className="px-2 py-1.5 text-right font-mono text-[11px]">
                ৳{fmt2(quote.perPiece)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Others row */}
      <div className="rounded-lg border border-border/60 bg-background/40 p-3 grid grid-cols-[1fr_120px] gap-2">
        <div>
          <label className="block text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-1">
            {bn ? "অন্যান্য (লেবেল)" : "Others (label)"}
          </label>
          <input
            type="text"
            value={toggles.othersLabel}
            placeholder={bn ? "যেমন: ডিজাইন ফি" : "e.g. design fee"}
            onChange={(e) => onTogglesChange({ ...toggles, othersLabel: e.target.value })}
            className="w-full rounded border border-border bg-surface px-2 py-1.5 text-xs"
          />
        </div>
        <div>
          <label className="block text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-1">
            ৳
          </label>
          <input
            type="number"
            value={toggles.othersAmount}
            onChange={(e) => onTogglesChange({ ...toggles, othersAmount: +e.target.value || 0 })}
            className="w-full rounded border border-border bg-surface px-2 py-1.5 text-xs font-mono text-right"
          />
        </div>
      </div>
    </div>
  );
}
