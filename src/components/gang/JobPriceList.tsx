// One clear "price of each job" list, shared by hand-arranged and auto gang. Presentation only.
const tk = (n: number) => `৳${Math.round(n).toLocaleString("en-US")}`;
const tk2 = (n: number) => `৳${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

export type JobPriceRow = {
  id: string; name: string; color: string; pieces: number;
  pct: number; sharedBase: number; shared: number;
  ownLines: { label: string; amount: number; note?: string }[];
  total: number; perPiece: number;
  sell?: number; sellPerPiece?: number; markup?: number;
  unfit?: boolean;
};

export default function JobPriceList({ rows }: { rows: JobPriceRow[] }) {
  if (!rows.length) return null;
  return (
    <div className="rounded-2xl border-[3px] border-primary/60 bg-card">
      <div className="border-b-2 border-primary/30 bg-primary/10 px-4 py-3">
        <h3 className="text-lg font-bold">প্রতিটা কাজের দাম</h3>
        <p className="text-xs text-muted-foreground">রঙের বাক্স শিটের ছবির রঙের সাথে মিলিয়ে দেখুন। শিটের খরচ ভাগ হয় শিটে যে কাজ যত জায়গা নেয় সেই হিসাবে।</p>
      </div>
      <div className="divide-y-2 divide-border">
        {rows.map((r) => (
          <div key={r.id} className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="mt-1 inline-block h-6 w-6 shrink-0 rounded-md border-2 border-foreground/20" style={{ background: r.color }} />
                <div>
                  <div className="text-base font-bold">{r.name} <span className="font-normal text-muted-foreground">— {r.pieces.toLocaleString("en-US")} পিস</span></div>
                  {r.unfit
                    ? <div className="text-sm font-semibold text-destructive">এই কাজ কোনো মেশিনের শিটে বসেনি — মাপ বা কাগজ ঠিক করুন</div>
                    : <div className="text-xs text-muted-foreground">শিটে জায়গা: <b className="text-foreground">{r.pct.toFixed(0)}%</b></div>}
                </div>
              </div>
              {!r.unfit && (
                <div className="text-right">
                  <div className="text-xs text-muted-foreground">এই কাজের মোট</div>
                  <div className="text-2xl font-extrabold tabular-nums">{tk(r.total)}</div>
                  <div className="text-sm font-semibold text-primary">প্রতি পিস {tk2(r.perPiece)}</div>
                </div>
              )}
            </div>
            {!r.unfit && (
              <div className="mt-3 space-y-1 rounded-lg bg-muted/40 p-3 text-sm">
                <div className="flex flex-wrap justify-between gap-2">
                  <span>কাগজ + প্লেট + ছাপার ভাগ <span className="text-muted-foreground">({tk(r.sharedBase)}-এর {r.pct.toFixed(0)}%)</span></span>
                  <span className="font-semibold tabular-nums">{tk(r.shared)}</span>
                </div>
                {r.ownLines.map((l, k) => (
                  <div key={k} className="flex flex-wrap justify-between gap-2">
                    <span>{l.label || "নিজের খরচ"} <span className="text-muted-foreground">(এই কাজের নিজের খরচ{l.note ? `, ${l.note}` : ""})</span></span>
                    <span className="font-semibold tabular-nums">{tk(l.amount)}</span>
                  </div>
                ))}
                <div className="flex justify-between border-t border-border pt-1 font-bold">
                  <span>মোট খরচ</span><span className="tabular-nums">{tk(r.total)}</span>
                </div>
                {r.sell !== undefined && (r.markup ?? 0) > 0 && (
                  <div className="flex justify-between font-bold text-primary">
                    <span>বিক্রি দাম ({r.markup}% লাভসহ)</span>
                    <span className="tabular-nums">{tk(r.sell)} · প্রতি পিস {tk2(r.sellPerPiece ?? 0)}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="overflow-x-auto border-t-2 border-border p-4">
        <div className="mb-1 text-sm font-semibold">এক নজরে</div>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border text-left text-xs text-muted-foreground"><th className="py-1">কাজ</th><th>পিস</th><th className="text-right">মোট</th><th className="text-right">প্রতি পিস</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-border/60">
                <td className="py-1.5"><span className="mr-2 inline-block h-3 w-3 rounded-sm align-middle" style={{ background: r.color }} />{r.name}</td>
                <td className="tabular-nums">{r.pieces.toLocaleString("en-US")}</td>
                <td className="text-right font-semibold tabular-nums">{r.unfit ? "—" : tk(r.total)}</td>
                <td className="text-right tabular-nums">{r.unfit ? "—" : tk2(r.perPiece)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
