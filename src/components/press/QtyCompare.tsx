// Comparison only: re-runs the same engine at other quantities. Never saved, never totalled.
import { useEffect, useMemo, useState } from "react";
import { sellingPrice } from "@/lib/press/selling";
import { taka } from "@/lib/press/engine";
import { useI18n } from "@/lib/i18n";
import { printQtyFor } from "@/lib/press/compareQty";

const NICE = [100, 200, 250, 300, 500, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 7500, 10000, 15000, 20000, 25000, 30000, 50000, 100000];
function nice(n: number) {
  if (n <= 0) return 0;
  return NICE.reduce((b, x) => (Math.abs(x - n) < Math.abs(b - n) ? x : b), NICE[0]);
}
export function suggestQtys(base: number): number[] {
  const out: number[] = [];
  for (const f of [0.5, 2, 3]) {
    const q = nice(base * f);
    if (q > 0 && q !== base && !out.includes(q)) out.push(q);
  }
  return out;
}
const toNum = (v: string) => {
  const n = parseFloat(v.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))));
  return Number.isFinite(n) ? Math.floor(n) : 0;
};

export default function QtyCompare({ baseQty: printQty, costAt, profit, extra }: {
  baseQty: number; costAt: (q: number) => number | { total: number; extras: number }; profit?: string; extra?: string;
}) {
  const [own, setOwn] = useState<Record<number, string>>({});
  const { lang } = useI18n();
  const bn = lang !== "en";
  const [custom, setCustom] = useState<string[] | null>(null);
  const [open, setOpen] = useState(false);
  // Locked until the shop first opens "প্রতি পিসের দাম জানতে এখানে চাপুন" above.
  const [unlocked, setUnlocked] = useState(false);
  const [pieces, setPieces] = useState(0);
  useEffect(() => {
    const on = (e: Event) => setPieces(Number((e as CustomEvent).detail) || 0);
    window.addEventListener("pf-perpiece-qty", on);
    return () => window.removeEventListener("pf-perpiece-qty", on);
  }, []);
  // Rows are real finished copies when the shop told us how many copies the print makes.
  const baseQty = pieces > 0 && printQty > 0 ? Math.round(pieces) : printQty;
  useEffect(() => {
    const on = (e: Event) => setUnlocked(!!(e as CustomEvent).detail);
    window.addEventListener("pf-perpiece", on);
    return () => window.removeEventListener("pf-perpiece", on);
  }, []);
  const qtys = custom ?? suggestQtys(baseQty).map(String);
  const rows = useMemo(() => {
    if (!open || baseQty <= 0) return [];
    const list = [...new Set([baseQty, ...qtys.map(toNum).filter((q) => q > 0)])].sort((a, b) => a - b);
    return list.map((q) => {
      const c = costAt(q === baseQty ? printQty : printQtyFor(q, printQty, pieces > 0 ? baseQty : 0));
      const all = typeof c === "number" ? c : c.total;
      const ex = typeof c === "number" ? 0 : c.extras;
      const typed = q !== baseQty && own[q] !== undefined && own[q].trim() !== "" ? (parseFloat(own[q].replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)))) || 0) : null;
      const exUsed = typed ?? ex;
      const press = all - ex;
      const total = sellingPrice(press + exUsed, profit, extra);
      return { q, total, per: q > 0 ? total / q : 0, press, ex, typed };
    });
  }, [open, baseQty, printQty, pieces, qtys.join(","), costAt, profit, extra, JSON.stringify(own)]);
  const hasExtras = rows.some((r) => r.ex > 0);
  if (printQty <= 0) return null;
  const basePer = rows.find((r) => r.q === baseQty)?.per ?? 0;
  const baseRow = rows.find((r) => r.q === baseQty);
  const basePressPer = baseRow && baseRow.q > 0 ? baseRow.press / baseRow.q : 0;
  const r2 = (n: number) => Math.round(n * 100) / 100;

  if (!unlocked) return (
    <div className="mt-4 rounded-xl border-2 border-dashed border-foreground/20 bg-muted/30 p-3 text-sm text-muted-foreground opacity-70" aria-disabled="true">
      <p className="font-bold">{bn ? "শুধু তুলনার জন্য — অন্য পরিমাণে দাম কেমন হতো" : "For comparison only — price at other quantities"}</p>
      <p className="text-xs">{bn ? "আগে উপরে প্রতি পিসের দাম জানতে চাপুন, তারপর এটা চালু হবে" : "First tap the per-piece price button above"}</p>
    </div>
  );
  return (
    <details className="mt-4 rounded-xl border-2 border-dashed border-foreground/30 bg-muted/40 p-3" onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
      <summary className="cursor-pointer text-sm font-bold">
        {bn ? "শুধু তুলনার জন্য — অন্য পরিমাণে দাম কেমন হতো" : "For comparison only — price at other quantities"}
        <span className="block text-xs font-normal text-muted-foreground">{bn ? "এটা আপনার হিসাব, মোট, সেভ বা PDF-এ যোগ হয় না" : "Not added to your total, save or PDF"}</span>
      </summary>
      {open && <div className="mt-3 space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-muted-foreground">{bn ? "তুলনার পরিমাণ:" : "Compare quantities:"}</span>
          {qtys.map((v, i) => (
            <input key={i} inputMode="numeric" value={v} className="w-20 rounded-md border-2 border-border bg-background px-2 py-1.5 text-sm tabular-nums"
              onChange={(e) => { const n = [...qtys]; n[i] = e.target.value; setCustom(n); }} />
          ))}
          {custom && <button type="button" className="underline" onClick={() => setCustom(null)}>{bn ? "আগের মতো" : "Default"}</button>}
        </div>
        {hasExtras && <div className="rounded-lg border-2 border-accent bg-accent/15 p-2 text-xs font-semibold">
          {bn ? "আপনার অর্ডারে বাইন্ডিং/ল্যামিনেশন ইত্যাদি অতিরিক্ত খরচ আছে। অন্য পরিমাণে সেটা আপনার অর্ডার দেখে আন্দাজ করে বসানো হয়েছে — আসল খরচ জানলে ঘরে বদলে দিন। “কম/বেশি” লেখা শুধু কাগজ + প্লেট + ছাপার হিসাবে।"
            : "Your order has extra costs (binding, lamination…). For other quantities they are estimated from your order — change the box if you know the real cost. “More/less” is based only on paper + plate + print."}
        </div>}
        <div className="grid gap-2">
          {rows.map((r) => {
            const mine = r.q === baseQty;
            const diff = hasExtras ? r2((r.q > 0 ? r.press / r.q : 0) - basePressPer) : r2(r.per - basePer);
            const why = hasExtras ? (bn ? "কাগজ+প্লেট+ছাপায় " : "Paper+plate+print: ") : "";
            return (
              <div key={r.q} className={`grid grid-cols-2 gap-x-3 gap-y-1 rounded-lg border-2 p-2 text-sm sm:grid-cols-4 ${mine ? "border-primary bg-primary/10" : "border-border bg-background"}`}>
                <div className="font-bold tabular-nums">{r.q} {bn ? "কপি" : "copies"}{mine && <span className="ml-1 rounded bg-primary px-1.5 text-[10px] text-primary-foreground">{bn ? "আপনার অর্ডার" : "Your order"}</span>}</div>
                <div className="text-right sm:text-left"><span className="text-xs text-muted-foreground">{bn ? "মোট " : "Total "}</span><b className="tabular-nums">{taka(r2(r.total))}</b></div>
                <div><span className="text-xs text-muted-foreground">{bn ? "প্রতি কপি " : "Per copy "}</span><b className="tabular-nums">{taka(r2(r.per))}</b></div>
                <div className="text-right text-xs sm:text-left">{mine ? "—" : diff === 0 ? (bn ? "একই" : "Same") : diff > 0
                  ? <span className="text-destructive">{why}{bn ? `প্রতি কপি ${taka(diff)} বেশি` : `${taka(diff)} more per copy`}</span>
                  : <span className="text-primary">{why}{bn ? `প্রতি কপি ${taka(-diff)} কম` : `${taka(-diff)} less per copy`}</span>}</div>
                {hasExtras && <div className="col-span-2 flex flex-wrap items-center gap-2 border-t border-border pt-1 text-xs sm:col-span-4">
                  <span>{bn ? "কাগজ+প্লেট+ছাপা " : "Paper+plate+print "}<b className="tabular-nums">{taka(r2(r.press))}</b></span>
                  <span className="text-muted-foreground">·</span>
                  <span>{bn ? "অতিরিক্ত খরচ" : "Extra cost"}</span>
                  {mine ? <b className="tabular-nums">{taka(r2(r.ex))}</b>
                    : <input inputMode="decimal" placeholder={String(r2(r.ex))} value={own[r.q] ?? ""}
                      onChange={(e) => setOwn((o) => ({ ...o, [r.q]: e.target.value }))}
                      className="w-24 rounded-md border-2 border-border bg-background px-2 py-1 text-sm tabular-nums" />}
                  {!mine && <span className={r.typed !== null ? "font-semibold text-primary" : "text-destructive"}>
                    {r.typed !== null ? (bn ? "আপনার বসানো" : "Your entry") : (bn ? "আপনার অর্ডার দেখে আন্দাজ — দরকার হলে বদলান" : "Estimated from your order — change if needed")}</span>}
                </div>}
              </div>
            );
          })}
        </div>
        <p className="text-[11px] text-muted-foreground">{bn ? "কাগজ, প্লেট, ছাপা একই নিয়মে হিসাব; 1000-এর কম ছাপাও 1000 ধরা। লাভ ও ভ্যাট % থাকলে তা সহ দাম।" : "Same paper, plate and print rules; under 1000 counts as 1000. Includes profit/VAT % if set."}</p>
      </div>}
    </details>
  );
}
