import { useEffect, useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import {
  magazinePlans, roundPages, qtyLadder, pageAdvice, machinePlan, withMarkup, REAM, type MagInput,
} from "@/lib/magazine/forma";

const KEY = "magazine-v1";
const FIELDS = [
  "pages", "pageW", "pageH", "copies", "sheetW", "sheetH", "sheetPrice", "machineW", "machineH",
  "front", "back", "plateRate", "printRate", "minImpr", "wastePct", "wasteSheets", "markupPct",
  "m2W", "m2H", "m3W", "m3H", "ladder", "forma",
] as const;
type F = (typeof FIELDS)[number];
type S = Record<F, string> & { wt: boolean };
const empty: S = {
  ...(Object.fromEntries(FIELDS.map((f) => [f, ""])) as Record<F, string>),
  minImpr: "1000", ladder: "200, 300, 500, 1000, 2000", wt: false,
};

const n = (s: string) => { const v = parseFloat(s); return Number.isFinite(v) ? v : 0; };
const money = (v: number) => `৳${v.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
const int = (v: number) => v.toLocaleString("en-US");

function Field({ label, k, s, set, w = "w-24" }: { label: string; k: F; s: S; set: (k: F, v: string) => void; w?: string }) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
      {label}
      <Input inputMode="decimal" value={s[k]} onChange={(e) => set(k, e.target.value)} className={`${w} h-9 text-sm text-foreground`} />
    </label>
  );
}

const Box = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="rounded-xl border-2 border-border p-4 space-y-3">
    <h2 className="font-semibold">{title}</h2>
    {children}
  </section>
);

export default function Magazine() {
  const [s, setS] = useState<S>(() => {
    try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return empty; }
  });
  const [pick, setPick] = useState<string | null>(null);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(s)); }, [s]);
  const set = (k: F, v: string) => setS((p) => ({ ...p, [k]: v }));

  const input = useMemo<MagInput>(() => ({
    ...(Object.fromEntries(FIELDS.map((f) => [f, n(s[f])])) as unknown as MagInput), wt: s.wt,
  }), [s]);
  const { piece, plans, max, auto } = useMemo(() => magazinePlans(input), [input]);
  const plan = plans.find((p) => p.key === pick) ?? plans[0];
  const other = useMemo(() => {
    const o = magazinePlans({ ...input, wt: !input.wt }).plans.find((p) => p.key === plan?.key);
    return o;
  }, [input, plan?.key]);
  const ladder = useMemo(() => qtyLadder(input, s.ladder.split(/[,\s]+/).map(n)), [input, s.ladder]);
  const advice = useMemo(() => pageAdvice(input), [input]);
  const machines = useMemo(() => [
    [input.machineW, input.machineH], [n(s.m2W), n(s.m2H)], [n(s.m3W), n(s.m3H)],
  ].filter(([w, h]) => w > 0 && h > 0).map(([w, h]) => machinePlan(input, w, h)), [input, s.m2W, s.m2H, s.m3W, s.m3H]);
  const rounded = roundPages(input.pages);
  const price = plan ? withMarkup(plan.total, input.markupPct) : 0;

  return (
    <div className="container max-w-5xl py-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold">ম্যাগাজিন / বই</h1>
        <p className="text-sm text-muted-foreground">পৃষ্ঠা, সাইজ, কপি আর কাগজ দিন — ফর্মা, প্লেট, ছাপা আর খরচ নিজে বের হবে। সিদ্ধান্ত আপনার।</p>
      </div>

      <section className="rounded-xl border-2 border-border p-4 space-y-4">
        <div className="flex flex-wrap gap-3">
          <Field label="মোট পৃষ্ঠা" k="pages" s={s} set={set} />
          <Field label="পৃষ্ঠা চওড়া (ইঞ্চি)" k="pageW" s={s} set={set} />
          <Field label="পৃষ্ঠা লম্বা" k="pageH" s={s} set={set} />
          <Field label="কপি" k="copies" s={s} set={set} />
        </div>
        <div className="flex flex-wrap gap-3">
          <Field label="কাগজ চওড়া" k="sheetW" s={s} set={set} />
          <Field label="কাগজ লম্বা" k="sheetH" s={s} set={set} />
          <Field label="প্রতি শিট দাম ৳" k="sheetPrice" s={s} set={set} />
          <Field label="মেশিন চওড়া" k="machineW" s={s} set={set} />
          <Field label="মেশিন লম্বা" k="machineH" s={s} set={set} />
        </div>
        <div className="flex flex-wrap gap-3">
          <Field label="সামনে রং" k="front" s={s} set={set} w="w-20" />
          <Field label="পিছনে রং" k="back" s={s} set={set} w="w-20" />
          <Field label="প্রতি প্লেট ৳" k="plateRate" s={s} set={set} />
          <Field label="ছাপা ৳ (প্রতি রং, প্রতি ১০০০)" k="printRate" s={s} set={set} w="w-32" />
          <Field label="ন্যূনতম ছাপা" k="minImpr" s={s} set={set} />
        </div>
        <div className="flex flex-wrap gap-3 items-end">
          <Field label="ওয়েস্টেজ %" k="wastePct" s={s} set={set} w="w-20" />
          <Field label="প্রতি ফর্মায় বাড়তি শিট" k="wasteSheets" s={s} set={set} w="w-28" />
          <Field label="লাভ %" k="markupPct" s={s} set={set} w="w-20" />
          <label className="flex items-center gap-2 text-sm h-9">
            <input type="checkbox" checked={s.wt} onChange={(e) => setS((p) => ({ ...p, wt: e.target.checked }))} />
            যেখানে সম্ভব ওয়ার্ক অ্যান্ড টার্ন
          </label>
        </div>
        {input.pages > 0 && rounded !== input.pages && (
          <p className="text-sm bg-accent/20 rounded-md px-3 py-2">
            পৃষ্ঠা ৪ দিয়ে ভাগ যায় না। হিসাব হবে {rounded} পৃষ্ঠা ধরে ({rounded - input.pages}টা পাতা ফাঁকা থাকবে)।
          </p>
        )}
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold">এক ফর্মায় কত পৃষ্ঠা?</span>
        {[["", "নিজে"], ["4", "৪"], ["8", "৮"], ["16", "১৬"], ["32", "৩২"]].map(([v, l]) => (
          <button key={v} onClick={() => { set("forma", v); setPick(null); }}
            className={`rounded-md border-2 px-3 py-1 text-sm ${s.forma === v ? "border-primary bg-primary/10 font-semibold" : "border-border"}`}>{l}</button>
        ))}
        {piece && auto > 0 && <span className="text-xs text-muted-foreground">এই কাগজ ও মেশিনে সর্বোচ্চ {auto} পৃষ্ঠার ফর্মা হয়</span>}
      </div>

      {piece && (
        <p className="text-sm">
          মেশিনে যাবে {piece.pieceW.toFixed(2)}×{piece.pieceH.toFixed(2)}" টুকরা (এক কাগজে {piece.parts}টা)। এক পাশে <b>{piece.upsPerPiece}</b> পৃষ্ঠা বসে →
          ধরা হচ্ছে ফর্মা <b>{max || "—"} পৃষ্ঠার</b>।
        </p>
      )}
      {piece && max === 0 && <p className="text-sm text-destructive">এই কাগজে/মেশিনে ৪ পৃষ্ঠার ফর্মাও বসে না।</p>}

      {plans.length > 0 && plan && (
        <>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {plans.map((p, idx) => (
              <button key={p.key} onClick={() => setPick(p.key)}
                className={`rounded-lg border-2 p-3 text-left transition ${p.key === plan.key ? "border-primary bg-primary/5" : "border-border"}`}>
                <div className="flex items-center justify-between font-semibold">
                  <span>{p.label}</span>
                  {idx === 0 && <span className="text-xs rounded bg-primary text-primary-foreground px-1.5">সেরা</span>}
                </div>
                <div className="text-xs text-muted-foreground mt-1">প্লেট {p.plates} • কাগজ {int(p.fullSheets)} শিট</div>
                <div className="font-bold mt-1">{money(p.total)}</div>
              </button>
            ))}
          </div>

          <div className="overflow-x-auto rounded-xl border-2 border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="p-2 text-left">ফর্মা</th><th className="p-2 text-right">প্লেট</th>
                  <th className="p-2 text-right">আসল ছাপা</th><th className="p-2 text-right">রেট ধরা (কমপক্ষে {int(input.minImpr)})</th>
                  <th className="p-2 text-right">কেনা শিট</th>
                  <th className="p-2 text-right">প্লেট ৳</th><th className="p-2 text-right">ছাপা ৳</th>
                  <th className="p-2 text-right">কাগজ ৳</th><th className="p-2 text-right">মোট</th>
                </tr>
              </thead>
              <tbody>
                {plan.lines.map((l) => (
                  <tr key={l.size} className="border-t border-border">
                    <td className="p-2">{l.size} পৃষ্ঠা × {l.count}টা <span className="text-xs text-muted-foreground">({l.mode === "wt" ? "ওয়ার্ক অ্যান্ড টার্ন" : "ব্যাক টু ব্যাক"})</span></td>
                    <td className="p-2 text-right">{l.plates}</td>
                    <td className="p-2 text-right">{int(l.realImpressions)}</td>
                    <td className="p-2 text-right">{int(l.billedImpressions)}</td>
                    <td className="p-2 text-right">{int(l.fullSheets)}</td>
                    <td className="p-2 text-right">{money(l.plateCost)}</td>
                    <td className="p-2 text-right">{money(l.printCost)}</td>
                    <td className="p-2 text-right">{money(l.paper)}</td>
                    <td className="p-2 text-right font-semibold">{money(l.total)}</td>
                  </tr>
                ))}
                <tr className="border-t-2 border-border font-bold">
                  <td className="p-2">মোট</td><td className="p-2 text-right">{plan.plates}</td>
                  <td className="p-2 text-right">{int(plan.realImpressions)}</td><td className="p-2 text-right">{int(plan.billedImpressions)}</td>
                  <td className="p-2 text-right">{int(plan.fullSheets)}</td>
                  <td className="p-2 text-right">{money(plan.plateCost)}</td><td className="p-2 text-right">{money(plan.printCost)}</td>
                  <td className="p-2 text-right">{money(plan.paper)}</td><td className="p-2 text-right">{money(plan.total)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border-2 border-border p-3"><div className="text-xs text-muted-foreground">খরচ</div><div className="text-xl font-bold">{money(plan.total)}</div><div className="text-xs">প্রতি কপি {money(Math.round(plan.total / input.copies * 100) / 100)}</div></div>
            <div className="rounded-lg border-2 border-primary p-3"><div className="text-xs text-muted-foreground">কাস্টমারকে দাম ({input.markupPct || 0}% লাভ)</div><div className="text-xl font-bold">{money(price)}</div><div className="text-xs">প্রতি কপি {money(Math.round(price / input.copies * 100) / 100)}</div></div>
            <div className="rounded-lg border-2 border-border p-3"><div className="text-xs text-muted-foreground">কাগজ</div><div className="text-xl font-bold">{int(plan.fullSheets)} শিট</div><div className="text-xs">= {plan.reams} রিম (কিনতে হবে {Math.ceil(plan.fullSheets / REAM)} রিম)</div></div>
          </div>

          <Box title="ধাপে ধাপে হিসাব">
            <ul className="text-sm space-y-1">
              <li>• {rounded} পৃষ্ঠা → {plan.label.replace(/×/g, " পৃষ্ঠার ফর্মা × ")}</li>
              {plan.lines.map((l) => (
                <li key={l.size}>• {l.size} পৃষ্ঠার ফর্মা: {l.count} × {l.platesPer} = {l.plates} প্লেট; {l.mode === "wt" ? `${int(input.copies)} ÷ ২ = ${int(l.pressPer)}` : int(l.pressPer)} × {l.count} = {int(l.pressSheets)} শিট{l.wasteSheets ? ` + ওয়েস্টেজ ${int(l.wasteSheets)}` : ""}{piece && piece.parts > 1 ? ` ÷ ${piece.parts} টুকরা` : ""} = {int(l.fullSheets)} কেনা শিট</li>
              ))}
              <li>• মোট প্লেট {plan.plates} × {money(input.plateRate)} = {money(plan.plateCost)}</li>
              <li>• ছাপা আসলে {int(plan.realImpressions)}, রেট ধরা হয়েছে {int(plan.billedImpressions)} (প্রতিবার কমপক্ষে {int(input.minImpr)}) = {money(plan.printCost)}</li>
              <li>• কাগজ {int(plan.fullSheets)} × {money(input.sheetPrice)} = {money(plan.paper)} ({plan.reams} রিম)</li>
              {input.copies < input.minImpr && <li className="text-primary">• {int(input.minImpr)} কপি পর্যন্ত ছাপার খরচ একই থাকবে — শুধু কাগজ বাড়বে।</li>}
            </ul>
          </Box>

          {other && other.total !== plan.total && (
            <Box title="ব্যাক টু ব্যাক বনাম ওয়ার্ক অ্যান্ড টার্ন">
              {(() => {
                const b2b = input.wt ? other : plan; const wt = input.wt ? plan : other;
                const save = b2b.total - wt.total;
                return (
                  <table className="w-full text-sm">
                    <thead className="text-muted-foreground"><tr><th className="text-left p-1"></th><th className="text-right p-1">প্লেট</th><th className="text-right p-1">কেনা শিট</th><th className="text-right p-1">মোট</th></tr></thead>
                    <tbody>
                      <tr><td className="p-1">ব্যাক টু ব্যাক</td><td className="text-right p-1">{b2b.plates}</td><td className="text-right p-1">{int(b2b.fullSheets)}</td><td className="text-right p-1">{money(b2b.total)}</td></tr>
                      <tr><td className="p-1">ওয়ার্ক অ্যান্ড টার্ন</td><td className="text-right p-1">{wt.plates}</td><td className="text-right p-1">{int(wt.fullSheets)}</td><td className="text-right p-1">{money(wt.total)}</td></tr>
                      <tr><td colSpan={4} className="p-1 font-semibold">{save > 0 ? `ওয়ার্ক অ্যান্ড টার্নে ${money(save)} বাঁচে` : `ব্যাক টু ব্যাকে ${money(-save)} কম`}</td></tr>
                    </tbody>
                  </table>
                );
              })()}
            </Box>
          )}

          {advice && (
            <Box title="পৃষ্ঠার পরামর্শ">
              <p className="text-sm">{advice.pages} পৃষ্ঠা পুরো {advice.max} পৃষ্ঠার ফর্মায় মেলে না — এখন {money(advice.cur.total)}।</p>
              <ul className="text-sm space-y-1">
                {advice.low && <li>• {advice.lowP} পৃষ্ঠা করলে: {advice.low.plates} প্লেট, {money(advice.low.total)} ({money(advice.cur.total - advice.low.total)} কম)</li>}
                {advice.high && <li>• {advice.highP} পৃষ্ঠা করলে: {advice.high.plates} প্লেট, {money(advice.high.total)} ({advice.high.total >= advice.cur.total ? `${money(advice.high.total - advice.cur.total)} বেশি` : `${money(advice.cur.total - advice.high.total)} কম`}, {advice.highP - advice.pages} পৃষ্ঠা বেশি)</li>}
              </ul>
            </Box>
          )}

          <Box title="কপি বাড়ালে দাম কত">
            <Field label="কপিগুলো (কমা দিয়ে)" k="ladder" s={s} set={set} w="w-72" />
            <table className="w-full text-sm">
              <thead className="text-muted-foreground"><tr><th className="text-left p-1">কপি</th><th className="text-right p-1">খরচ</th><th className="text-right p-1">প্রতি কপি</th><th className="text-right p-1">দাম (লাভসহ)</th></tr></thead>
              <tbody>
                {ladder.map((r) => (
                  <tr key={r.qty} className="border-t border-border"><td className="p-1">{int(r.qty)}</td><td className="text-right p-1">{money(r.total)}</td><td className="text-right p-1">{money(r.perCopy)}</td><td className="text-right p-1">{money(r.price)}</td></tr>
                ))}
              </tbody>
            </table>
          </Box>
        </>
      )}

      <Box title="অন্য মেশিনে তুলনা (নিজের মেশিনের সাইজ দিন)">
        <div className="flex flex-wrap gap-3">
          <Field label="মেশিন ২ চওড়া" k="m2W" s={s} set={set} />
          <Field label="মেশিন ২ লম্বা" k="m2H" s={s} set={set} />
          <Field label="মেশিন ৩ চওড়া" k="m3W" s={s} set={set} />
          <Field label="মেশিন ৩ লম্বা" k="m3H" s={s} set={set} />
        </div>
        {machines.length > 0 && (
          <table className="w-full text-sm">
            <thead className="text-muted-foreground"><tr><th className="text-left p-1">মেশিন</th><th className="text-right p-1">এক পাশে পৃষ্ঠা</th><th className="text-left p-1 pl-3">ফর্মা</th><th className="text-right p-1">প্লেট</th><th className="text-right p-1">কেনা শিট</th><th className="text-right p-1">মোট</th></tr></thead>
            <tbody>
              {machines.map((m, idx) => {
                const best = Math.min(...machines.map((x) => x.plan?.total ?? Infinity));
                return (
                  <tr key={idx} className="border-t border-border">
                    <td className="p-1">{m.w}×{m.h}</td><td className="text-right p-1">{m.piece?.upsPerPiece ?? "—"}</td>
                    <td className="p-1 pl-3">{m.plan?.label ?? "বসে না"}</td><td className="text-right p-1">{m.plan?.plates ?? "—"}</td>
                    <td className="text-right p-1">{m.plan ? int(m.plan.fullSheets) : "—"}</td>
                    <td className="text-right p-1 font-semibold">{m.plan ? money(m.plan.total) : "—"}{m.plan && m.plan.total === best && machines.length > 1 ? " ✓" : ""}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Box>
    </div>
  );
}
