import { cn } from "@/lib/utils";

export type ProductionStat = {
  label: string;
  value: string | number;
  sub?: string;
};

type Props = {
  title?: string;
  instruction?: string;
  stats: ProductionStat[];
  summary?: string;
  className?: string;
};

/** Shared shop-floor summary used by Job, Magazine and Gang. */
export default function ProductionSummary({ title = "শিট, কাটিং ও ছাপার সারাংশ", instruction, stats, summary, className }: Props) {
  return (
    <section className={cn("rounded-lg border-2 border-border bg-card p-3 space-y-3", className)}>
      <div>
        <h3 className="text-sm font-bold">{title}</h3>
        {instruction && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{instruction}</p>}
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