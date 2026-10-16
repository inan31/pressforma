/** Presentation-only big summary box: per-part detail, per-machine plates, money totals. Never computes cost. */
export type SummaryPart = { title: string; lines: string[] };
export type SummaryMachine = { name: string; parts: number; plates: number; sheets?: number; plateCost?: number; printCost?: number };

const t = (n: number) => `৳${Math.round(n).toLocaleString("en-US")}`;
const i = (n: number) => Math.round(n).toLocaleString("en-US");

export default function DetailedSummary({ title, parts, machines, totals, note, partWord = "ফর্মা" }: {
  title: string; parts: SummaryPart[]; machines: SummaryMachine[]; totals: { label: string; value: string; strong?: boolean }[]; note?: string; partWord?: string;
}) {
  const plates = machines.reduce((a, m) => a + m.plates, 0);
  return (
    <section className="space-y-6 rounded-2xl border-2 border-primary/50 bg-card p-4 sm:p-6">
      <h2 className="text-lg font-extrabold text-primary sm:text-xl">{title}</h2>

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
          <div key={k} className="rounded-xl border border-border bg-muted/30 p-3">
            <p className="mb-1 font-semibold text-primary">{k + 1}. {p.title}</p>
            <ul className="space-y-1 text-sm">{p.lines.map((l, j) => <li key={j}>• {l}</li>)}</ul>
          </div>
        ))}
      </div>

      {note && <p className="rounded-md bg-accent/15 px-3 py-2 text-sm">{note}</p>}

      <div className="divide-y divide-border rounded-xl border-2 border-border">
        {totals.map((x, k) => (
          <div key={k} className={`flex items-center justify-between px-3 py-2 ${x.strong ? "bg-primary/10 text-lg font-extrabold" : "text-sm"}`}><span>{x.label}</span><span className="tabular-nums">{x.value}</span></div>
        ))}
      </div>
    </section>
  );
}

export { t as summaryTaka, i as summaryInt };
