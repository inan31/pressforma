// One clear "price of each job" list, shared by hand-arranged and auto gang. Presentation only.
import { ProductLegendCard } from "@/components/press/StepUI";
import PerPieceAsk from "@/components/press/PerPieceAsk";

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

export type PriceSummary = { sharedLines?: number; profitPct?: string; extraPct?: string };
const pctNum = (v?: string) => { const n = parseFloat(v ?? ""); return Number.isFinite(n) ? Math.max(0, n) : 0; };

export default function JobPriceList({ rows, summary }: { rows: JobPriceRow[]; summary?: PriceSummary }) {
  if (!rows.length) return null;
  return (
    <section className="overflow-hidden rounded-xl border-[3px] border-primary bg-card shadow-md">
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
                  <PerPieceAsk total={r.total} compact />
                </div>
              )}
            </div>
            {!r.unfit && (
              <div className="mt-3 space-y-1 rounded-lg border-2 border-primary/30 bg-primary/5 p-3 text-sm">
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
              </div>
            )}
          </ProductLegendCard>
        ))}
        {summary && (() => {
          const ok = rows.filter((r) => !r.unfit);
          const cost = ok.reduce((a, r) => a + r.total, 0);
          const pp = pctNum(summary.profitPct), ep = pctNum(summary.extraPct);
          const profit = cost * pp / 100; const vat = (cost + profit) * ep / 100;
          return (
            <div className="rounded-xl border-[3px] border-primary/70 bg-primary/5 p-4 text-sm">
              <h4 className="mb-2 text-base font-bold">সব দাম এক জায়গায়</h4>
              <div className="space-y-1">
                {ok.map((r) => (
                  <div key={r.id} className="flex flex-wrap justify-between gap-2"><span><b>{r.name}</b> <span className="text-muted-foreground">({r.pieces.toLocaleString("en-US")} পিস)</span></span><span className="font-semibold tabular-nums">{tk(r.total)}</span></div>
                ))}
                {(summary.sharedLines ?? 0) > 0.005 && <div className="text-xs text-muted-foreground">সব কাজের জন্য খরচ {tk(summary.sharedLines!)} — উপরের প্রতিটা কাজের দামে ভাগ করে ধরা আছে</div>}
                <div className="flex justify-between border-t-2 border-border pt-2 font-bold"><span>মোট খরচ</span><span className="tabular-nums">{tk(cost)}</span></div>
                {pp > 0 && <div className="flex justify-between"><span>লাভ ({pp}%)</span><span className="tabular-nums">+ {tk(profit)}</span></div>}
                {ep > 0 && <div className="flex justify-between"><span>ভ্যাট / বাড়তি ({ep}%)</span><span className="tabular-nums">+ {tk(vat)}</span></div>}
                <div className="mt-2 flex items-center justify-between rounded-lg bg-primary px-4 py-3 text-primary-foreground"><span className="font-bold">সব মিলিয়ে মোট দাম</span><span className="text-2xl font-extrabold tabular-nums">{tk(cost + profit + vat)}</span></div>
              </div>
            </div>
          );
        })()}
      </div>
    </section>
  );
}
