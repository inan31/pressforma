/** Presentation-only big summary box: per-part detail, per-machine plates, money totals. Never computes cost. */
import type { ProductionStat, SummaryPrice } from "./ProductionSummary";

export type SummaryPart = { title: string; lines: string[] };
export type SummaryMachine = { name: string; parts: number; plates: number; sheets?: number; plateCost?: number; printCost?: number };

const t = (n: number) => `৳${Math.round(n).toLocaleString("en-US")}`;
const i = (n: number) => Math.round(n).toLocaleString("en-US");
const tk = (v: number) => `৳${(Math.round(v * 100) / 100).toLocaleString("en-US")}`;

export default function DetailedSummary({ title, parts, machines, totals, note, partWord = "ফর্মা", steps, stats, prices, total, perPiece, perLabel = "প্রতি কপি" }: {
  title: string; parts: SummaryPart[]; machines: SummaryMachine[]; totals: { label: string; value: string; strong?: boolean }[]; note?: string; partWord?: string;
  steps?: string[]; stats?: ProductionStat[]; prices?: SummaryPrice[]; total?: number; perPiece?: number; perLabel?: string;
}) {
  void machines; void partWord;
  const shownPrices = (prices ?? []).filter((p) => Math.abs(p.amount) > 0.001);
  return (
    <section className="space-y-6 rounded-2xl border-2 border-primary/50 bg-card p-4 sm:p-6">
      <h2 className="text-lg font-extrabold text-primary sm:text-xl">{title}</h2>

      {steps && steps.length > 0 && (
        <ol className="space-y-1 rounded-md bg-muted/40 p-3 text-sm">
          {steps.map((s, k) => <li key={k} className="flex gap-2"><b className="tabular-nums text-primary">{k + 1}.</b><span>{s}</span></li>)}
        </ol>
      )}

      {stats && stats.length > 0 && (
        <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 lg:grid-cols-3">
          {stats.map((s) => (
            <div key={s.label} className="min-h-[88px] min-w-0 rounded-lg border border-border bg-background p-3">
              <div className="text-[11px] leading-tight text-muted-foreground">{s.label}</div>
              <div className="mt-0.5 break-words text-base font-bold tabular-nums">{s.value}</div>
              {s.sub && <div className="mt-0.5 break-words text-[11px] text-muted-foreground">{s.sub}</div>}
            </div>
          ))}
        </div>
      )}

      <div className="space-y-3">
        <h3 className="font-bold">ভাগে ভাগে বিস্তারিত</h3>
        {parts.map((p, k) => (
          <details key={k} open={k < 3} className="rounded-xl border border-border bg-muted/30 p-3">
            <summary className="cursor-pointer font-semibold text-primary">{k + 1}. {p.title}</summary>
            <ul className="mt-1 space-y-1 text-sm">{p.lines.map((l, j) => <li key={j}>• {l}</li>)}</ul>
          </details>
        ))}
      </div>

      {note && <p className="rounded-md bg-accent/15 px-3 py-2 text-sm">{note}</p>}

      {shownPrices.length > 0 ? (
        <div className="rounded-xl border-2 border-border">
          <div className="border-b border-border px-3 py-1.5 text-sm font-bold">সব দাম এক জায়গায়</div>
          <div className="divide-y divide-border text-sm">
            {shownPrices.map((p, k) => <div key={k} className="flex justify-between gap-3 px-3 py-2"><span>{p.label}</span><b className="tabular-nums">{tk(p.amount)}</b></div>)}
            {total != null && (
              <div className="flex justify-between gap-3 bg-primary/10 px-3 py-2 text-lg font-extrabold">
                <span>মোট</span>
                <span className="tabular-nums">{tk(total)}</span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="divide-y divide-border rounded-xl border-2 border-border">
          {totals.map((x, k) => (
            <div key={k} className={`flex items-center justify-between px-3 py-2 ${x.strong ? "bg-primary/10 text-lg font-extrabold" : "text-sm"}`}><span>{x.label}</span><span className="tabular-nums">{x.value}</span></div>
          ))}
        </div>
      )}
    </section>
  );
}

export { t as summaryTaka, i as summaryInt };
