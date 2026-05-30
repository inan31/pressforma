import { useI18n } from "@/lib/i18n";
import { usePricingOverride, calcSelling, type Rounding } from "@/lib/plan/pricing";
import { TrendingUp } from "lucide-react";

export default function PricingStrip({ cost, qty, jobId }: { cost: number; qty: number; jobId: string }) {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const { pricing, setPricing } = usePricingOverride(jobId);
  const { sellingTotal, profitAmount } = calcSelling(cost, pricing);
  const perPiece = qty > 0 ? sellingTotal / qty : 0;

  const roundOpts: { v: Rounding; label: string }[] = [
    { v: 0, label: bn ? "নয়" : "Off" },
    { v: 10, label: "৳10" },
    { v: 100, label: "৳100" },
  ];

  return (
    <div className="rounded-xl border-2 border-accent/40 bg-accent/5 p-4 space-y-3">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent">
        <TrendingUp className="h-4 w-4" />
        {bn ? "বিক্রি ও লাভ" : "Selling & profit"}
      </div>

      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{bn ? "কস্ট" : "Cost"}</p>
          <p className="font-bold">৳{Math.round(cost).toLocaleString()}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{bn ? "লাভ" : "Profit"}</p>
          <p className="font-bold text-success">৳{Math.round(profitAmount).toLocaleString()}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{bn ? "লাভ %" : "Profit %"}</span>
          <input
            type="number"
            min={0}
            max={500}
            step={1}
            value={pricing.profitPct}
            onChange={(e) => setPricing({ profitPct: Number(e.target.value) || 0 })}
            className="mt-0.5 w-full rounded-md border border-border bg-background px-2 py-1.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-accent/30"
          />
        </label>
        <label className="block">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{bn ? "ভ্যাট %" : "VAT %"}</span>
          <input
            type="number"
            min={0}
            max={100}
            step={0.5}
            value={pricing.vatPct}
            onChange={(e) => setPricing({ vatPct: Number(e.target.value) || 0 })}
            className="mt-0.5 w-full rounded-md border border-border bg-background px-2 py-1.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-accent/30"
          />
        </label>
      </div>

      <div>
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">{bn ? "রাউন্ড" : "Round to"}</p>
        <div className="flex gap-1">
          {roundOpts.map((o) => (
            <button
              key={o.v}
              type="button"
              onClick={() => setPricing({ round: o.v })}
              className={`flex-1 rounded-md border px-2 py-1 text-xs font-semibold transition ${
                pricing.round === o.v
                  ? "border-accent bg-accent/15 text-accent"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-border pt-3 space-y-1">
        <div className="flex items-baseline justify-between">
          <span className="text-xs text-muted-foreground">{bn ? "বিক্রি (মোট)" : "Selling (total)"}</span>
          <span className="text-2xl font-bold text-accent">৳{Math.round(sellingTotal).toLocaleString()}</span>
        </div>
        <div className="flex items-baseline justify-between">
          <span className="text-xs text-muted-foreground">{bn ? "প্রতি পিস" : "Per piece"}</span>
          <span className="text-sm font-semibold">৳{perPiece.toFixed(2)} / piece</span>
        </div>
      </div>
    </div>
  );
}
