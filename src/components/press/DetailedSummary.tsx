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
  const plates = machines.reduce((a, m) => a + m.plates, 0);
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
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="min-w-0 rounded-lg border border-border bg-background p-2.5">
              <div className="text-[11px] leading-tight text-muted-foreground">{s.label}</div>
              <div className="mt-0.5 break-words text-base font-bold tabular-nums">{s.value}</div>
              {s.sub && <div className="mt-0.5 break-words text-[11px] text-muted-foreground">{s.sub}</div>}
            </div>
          ))}
        </div>
      )}

      <div className="space-y-2">
        <h3 className="font-bold">কোন মেশিনে কী ছাপা হবে</h3>
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left"><tr>
              <th className="p-2">মেশিন</th><th className="p-2 text-right">{partWord}</th><th className="p-2 text-right">প্লেট</th><th className="p-2 text-right">মেশিনে শিট</th><th className="p-2 text-right">প্লেট ৳</th><th className="p-2 text-right">ছাপা ৳</th>
            </tr></thead>
            <tbody>
              {machines.map((m, k) => (
                <tr key={k} className="border-t border-border">
                  <td className="p-2 font-semibold">{m.name}</td><td className="p-2 text-right">{i(m.parts)}</td><td className="p-2 text-right font-bold">{i(m.plates)}</td>
                  <td className="p-2 text-right">{m.sheets != null ? i(m.sheets) : "—"}</td><td className="p-2 text-right">{m.plateCost != null ? t(m.plateCost) : "—"}</td><td className="p-2 text-right">{m.printCost != null ? t(m.printCost) : "—"}</td>
                </tr>
              ))}
              <tr className="border-t-2 border-border font-bold"><td className="p-2">মোট</td><td className="p-2 text-right">{i(machines.reduce((a, m) => a + m.parts, 0))}</td><td className="p-2 text-right">{i(plates)}</td><td /><td /><td /></tr>
            </tbody>
          </table>
        </div>
        <p className="text-sm">{machines.map((m) => `${m.name}-এ ${i(m.plates)}টা`).join(" + ")} = মোট <b>{i(plates)}টা প্লেট</b></p>
      </div>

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
                <span>মোট{perPiece != null && <span className="ml-2 text-xs font-medium text-muted-foreground">{perLabel} {tk(perPiece)}</span>}</span>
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
