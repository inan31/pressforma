import { useEffect, useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { magazinePlans, roundPages, type MagInput } from "@/lib/magazine/forma";

const KEY = "magazine-v1";
const FIELDS = ["pages", "pageW", "pageH", "copies", "sheetW", "sheetH", "sheetPrice", "machineW", "machineH", "front", "back", "plateRate", "printRate", "minImpr"] as const;
type F = (typeof FIELDS)[number];
type S = Record<F, string>;
const empty: S = Object.fromEntries(FIELDS.map((f) => [f, f === "minImpr" ? "1000" : ""])) as S;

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

export default function Magazine() {
  const [s, setS] = useState<S>(() => {
    try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return empty; }
  });
  const [pick, setPick] = useState<string | null>(null);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(s)); }, [s]);
  const set = (k: F, v: string) => setS((p) => ({ ...p, [k]: v }));

  const input = useMemo(() => Object.fromEntries(FIELDS.map((f) => [f, n(s[f])])) as MagInput, [s]);
  const { piece, plans, max } = useMemo(() => magazinePlans(input), [input]);
  const plan = plans.find((p) => p.key === pick) ?? plans[0];
  const rounded = roundPages(input.pages);

  return (
    <div className="container max-w-5xl py-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold">ম্যাগাজিন / বই</h1>
        <p className="text-sm text-muted-foreground">পৃষ্ঠা, সাইজ, কপি আর কাগজ দিন — ফর্মা, প্লেট, ইম্প্রেশন আর খরচ নিজে বের হবে।</p>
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
          <Field label="ন্যূনতম ইম্প্রেশন" k="minImpr" s={s} set={set} />
        </div>
        {input.pages > 0 && rounded !== input.pages && (
          <p className="text-sm text-accent-foreground bg-accent/20 rounded-md px-3 py-2">
            পৃষ্ঠা ৪ দিয়ে ভাগ যায় না। হিসাব হবে {rounded} পৃষ্ঠা ধরে ({rounded - input.pages}টা পাতা ফাঁকা থাকবে)।
          </p>
        )}
      </section>

      {piece && (
        <p className="text-sm">
          মেশিনে যাবে {piece.pieceW.toFixed(2)}×{piece.pieceH.toFixed(2)}" টুকরা (এক কাগজে {piece.parts}টা)। এক পাশে <b>{piece.upsPerPiece}</b> পৃষ্ঠা বসে →
          সবচেয়ে বড় ফর্মা <b>{max || "—"} পৃষ্ঠার</b>।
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
                  <th className="p-2 text-right">ইম্প্রেশন</th><th className="p-2 text-right">কাগজ (শিট)</th>
                  <th className="p-2 text-right">প্লেট ৳</th><th className="p-2 text-right">ছাপা ৳</th>
                  <th className="p-2 text-right">কাগজ ৳</th><th className="p-2 text-right">মোট</th>
                </tr>
              </thead>
              <tbody>
                {plan.lines.map((l) => (
                  <tr key={l.size} className="border-t border-border">
                    <td className="p-2">{l.size} পৃষ্ঠা × {l.count}টা</td>
                    <td className="p-2 text-right">{l.plates}</td>
                    <td className="p-2 text-right">{int(l.impressions)}</td>
                    <td className="p-2 text-right">{int(l.fullSheets)}</td>
                    <td className="p-2 text-right">{money(l.plateCost)}</td>
                    <td className="p-2 text-right">{money(l.printCost)}</td>
                    <td className="p-2 text-right">{money(l.paper)}</td>
                    <td className="p-2 text-right font-semibold">{money(l.total)}</td>
                  </tr>
                ))}
                <tr className="border-t-2 border-border font-bold">
                  <td className="p-2">মোট</td><td className="p-2 text-right">{plan.plates}</td>
                  <td className="p-2 text-right">{int(plan.impressions)}</td><td className="p-2 text-right">{int(plan.fullSheets)}</td>
                  <td colSpan={3}></td><td className="p-2 text-right">{money(plan.total)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-sm">প্রতি কপি: <b>{money(Math.round((plan.total / input.copies) * 100) / 100)}</b> (ভেতরের পাতা; কভার ও বাইন্ডিং পরের ধাপে)</p>
          <p className="text-xs text-muted-foreground">ব্যাক টু ব্যাক: প্রতি ফর্মায় সামনে {input.front}টা + পিছনে {input.back}টা প্লেট। প্রতি দিকে কমপক্ষে {int(input.minImpr)} ইম্প্রেশন ধরা হয়েছে।</p>
        </>
      )}
    </div>
  );
}
