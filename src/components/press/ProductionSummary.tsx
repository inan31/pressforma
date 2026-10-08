import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

export type ProductionStat = {
  label: string;
  value: string | number;
  sub?: string;
};

type Props = {
  title?: string;
  instruction?: string;
  /** Plain line shown under the instruction, e.g. the paper-cut waste note. */
  note?: string;
  stats: ProductionStat[];
  summary?: string;
  className?: string;
};

/** Shared shop-floor summary used by Job, Magazine and Gang. */
export default function ProductionSummary({ title, instruction, note, stats, summary, className }: Props) {
  const bn = useI18n().lang === "bn";
  const hasBn = (t?: string) => !!t && /[\u0980-\u09FF]/.test(t);
  const shown = title && (bn || !hasBn(title)) ? title : bn ? "শিট, কাটিং ও ছাপার সারাংশ" : "Sheet, cutting & print summary";
  return (
    <section className={cn("rounded-lg border-2 border-border bg-card p-3 space-y-3", className)}>
      <div>
        <h3 className="text-sm font-bold">{shown}</h3>
        {instruction && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{instruction}</p>}
        {note && <p className="mt-1 text-xs leading-relaxed font-medium text-muted-foreground">{note}</p>}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="min-w-0 rounded-lg border border-border bg-background p-2.5">
            <div className="text-[11px] leading-tight text-muted-foreground">{stat.label}</div>
            <div className="mt-0.5 break-words text-base font-bold tabular-nums">{stat.value}</div>
            {stat.sub && <div className="mt-0.5 break-words text-[11px] text-muted-foreground">{stat.sub}</div>}
          </div>
        ))}
      </div>
      {summary && <p className="rounded-md bg-primary/10 px-3 py-2 text-sm font-semibold">{summary}</p>}
    </section>
  );
}