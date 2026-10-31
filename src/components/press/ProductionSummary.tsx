import type React from "react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

export type ProductionStat = {
  label: string;
  value: string | number;
  sub?: string;
};

export type SummaryPrice = { label: string; amount: number };

type Props = {
  title?: string;
  instruction?: string;
  /** Plain line shown under the instruction, e.g. the paper-cut waste note. */
  note?: string;
  /** Step-by-step plain lines: paper → cutting → machine → print style. */
  steps?: string[];
  stats: ProductionStat[];
  /** All prices in one place (presentation only). */
  prices?: SummaryPrice[];
  total?: number;
  perPiece?: number;
  summary?: string;
  className?: string;
  /** Optional pictures shown after the numbers (presentation only). */
  children?: React.ReactNode;
  /** Show price rows even when they are ৳0 (e.g. plate). */
  keepZero?: boolean;
  /** Per-job share rows shown before the total (presentation only). */
  split?: SummaryPrice[];
};

const tk = (v: number) => `৳${(Math.round(v * 100) / 100).toLocaleString("en-US")}`;

/** Shared shop-floor summary used by Job, Magazine and Gang. */
export default function ProductionSummary({ title, instruction, note, steps, stats, prices, total, perPiece, summary, className, children, keepZero, split }: Props) {
  const bn = useI18n().lang === "bn";
  const hasBn = (t?: string) => !!t && /[\u0980-\u09FF]/.test(t);
  const shown = title && (bn || !hasBn(title)) ? title : bn ? "শিট, কাটিং ও ছাপার সারাংশ" : "Sheet, cutting & print summary";
  const shownPrices = (prices ?? []).filter((p) => keepZero || p.amount !== 0);
  return (
    <section className={cn("rounded-lg border-2 border-border bg-card p-3 space-y-3", className)}>
      <div>
        <h3 className="text-sm font-bold">{shown}</h3>
        {instruction && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{instruction}</p>}
        {note && <p className="mt-1 text-xs leading-relaxed font-medium text-muted-foreground">{note}</p>}
      </div>
      {steps && steps.length > 0 && (
        <ol className="space-y-1 rounded-md bg-muted/40 p-2.5 text-sm">
          {steps.map((s, i) => (
            <li key={i} className="flex gap-2"><b className="tabular-nums text-primary">{i + 1}.</b><span>{s}</span></li>
          ))}
        </ol>
      )}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="min-w-0 rounded-lg border border-border bg-background p-2.5">
            <div className="text-[11px] leading-tight text-muted-foreground">{stat.label}</div>
            <div className="mt-0.5 break-words text-base font-bold tabular-nums">{stat.value}</div>
            {stat.sub && <div className="mt-0.5 break-words text-[11px] text-muted-foreground">{stat.sub}</div>}
          </div>
        ))}
      </div>
      {children}
      {shownPrices.length > 0 && (
        <div className="rounded-lg border border-border bg-background">
          <div className="border-b border-border px-3 py-1.5 text-xs font-bold">{bn ? "সব দাম এক জায়গায়" : "All prices"}</div>
          <div className="divide-y divide-border text-sm">
            {shownPrices.map((p, i) => (
              <div key={i} className="flex justify-between gap-3 px-3 py-1.5"><span className="min-w-0">{p.label}</span><b className="tabular-nums">{tk(p.amount)}</b></div>
            ))}
            {split && split.length > 0 && (
              <div className="bg-muted/40 px-3 py-1.5">
                <div className="text-xs font-semibold text-muted-foreground">{bn ? "প্রতিটা কাজের খরচের ভাগ" : "Each job's share"}</div>
                {split.map((p, i) => (
                  <div key={i} className="flex justify-between gap-3 py-0.5"><span className="min-w-0">{p.label}</span><b className="tabular-nums">{tk(p.amount)}</b></div>
                ))}
              </div>
            )}
            {total != null && (
              <div className="flex justify-between gap-3 bg-primary/10 px-3 py-2 font-bold">
                <span>{bn ? "মোট" : "Total"}</span>
                <span className="tabular-nums">{tk(total)}</span>
              </div>
            )}
          </div>
        </div>
      )}
      {summary && <p className="rounded-md bg-primary/10 px-3 py-2 text-sm font-semibold">{summary}</p>}
    </section>
  );
}

/** "(834 + 834) = 1,668" when both sides run; plain number otherwise. */
export function passText(sheets: number, passes: number): string {
  const f = (n: number) => n.toLocaleString("en-US");
  if (passes > sheets && sheets > 0 && passes % sheets === 0) {
    const k = passes / sheets;
    return `(${Array(k).fill(f(sheets)).join(" + ")}) = ${f(passes)}`;
  }
  return f(passes);
}
