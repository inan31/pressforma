// One clear "price of each job" list, shared by hand-arranged and auto gang. Presentation only.
import { ProductLegendCard } from "@/components/press/StepUI";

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
    <section className="overflow-hidden rounded-lg border-[3px] border-primary/60 bg-card">
      <div className="border-b-2 border-primary/30 bg-primary/10 px-4 py-3">
        <h3 className="text-lg font-bold">প্রতিটা কাজের দাম</h3>
        <p className="text-xs text-muted-foreground">রঙের বাক্স শিটের ছবির রঙের সাথে মিলিয়ে দেখুন। শিটের খরচ ভাগ হয় শিটে যে কাজ যত জায়গা নেয় সেই হিসাবে।</p>
      </div>
      <div className="space-y-7 p-4 pt-2 sm:p-5 sm:pt-3">
        {rows.map((r, index) => (
          <ProductLegendCard key={r.id} index={index} name={r.name} color={r.color} className="shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                  <div className="text-base font-bold">{r.name} <span className="font-normal text-muted-foreground">— {r.pieces.toLocaleString("en-US")} পিস</span></div>
                  {r.unfit
                    ? <div className="text-sm font-semibold text-destructive">এই কাজ কোনো মেশিনের শিটে বসেনি — মাপ বা কাগজ ঠিক করুন</div>
                    : <div className="text-xs text-muted-foreground">শিটে জায়গা: <b className="text-foreground">{r.pct.toFixed(0)}%</b></div>}
              </div>
              {!r.unfit && (
                <div className="w-full rounded-md border-2 border-primary/30 bg-primary/10 px-4 py-3 sm:w-auto sm:min-w-48 sm:text-right">
                  <div className="text-sm font-semibold text-muted-foreground">এই কাজের মোট</div>
                  <div className="text-3xl font-extrabold tabular-nums text-primary">{tk(r.total)}</div>
                  <div className="text-base font-bold">প্রতি পিস {tk2(r.perPiece)}</div>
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
          </ProductLegendCard>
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
    </section>
  );
}
