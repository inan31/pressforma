// Diary / notebook part editor — lives inside "এই অর্ডারের হিসাবগুলো" like any other part.
// The software compares every enabled machine and keeps the cheapest picked; tap another to change.
import { useMemo } from "react";
import { BookMarked, Check } from "lucide-react";
import FormaSheet from "@/components/magazine/FormaSheet";
import { useMachines } from "@/lib/magazine/machines";
import { loadPapers } from "@/lib/settings/presets";
import type { SegmentState } from "@/lib/press/segment";
import { compareDiary, diaryFacts, diaryReady, emptyDiary, pickedCard, type DiaryState, type PartResult } from "@/lib/diary/compute";

type Props = { s: SegmentState; bn: boolean; upd: (p: Partial<SegmentState>) => void; onCopies?: (c: string) => void };

const money = (v: number) => `৳${Math.round(v).toLocaleString("en-US")}`;
const clean = (v: string) => v.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/[^\d.]/g, "");
const methodL = (m: string, bn: boolean) =>
  m === "loose" ? (bn ? "খোলা পাতা, work-and-turn" : "loose leaves, work & turn")
  : m === "forma" ? (bn ? "ফর্মা" : "forma") : bn ? "লিফলেটের মতো আলাদা পাতা" : "leaflet style";

export default function DiaryPart({ s, bn, upd, onCopies }: Props) {
  const d: DiaryState = { ...emptyDiary(), ...(s.diary ?? {}) };
  const set = (patch: Partial<DiaryState>) => {
    const nd = { ...d, ...patch };
    upd({ diary: nd, qty: nd.copies });
    if (patch.copies !== undefined) onCopies?.(patch.copies);
  };
  const machines = useMachines();
  const papers = useMemo(loadPapers, []);
  const f = diaryFacts(d);
  const ready = diaryReady(d);
  const cards = useMemo(() => compareDiary(d, machines), [JSON.stringify(d), machines]);
  const okCards = cards.filter((c) => c.ok);
  const best = okCards[0];
  const chosen = pickedCard(d, cards);
  const missingRates = machines.filter((m) => m.enabled && (!parseFloat(m.plateRate) || !parseFloat(m.printRate)));

  const inp = "w-full rounded-md border-2 border-border bg-background px-2.5 py-2 text-base outline-none focus:border-primary";
  const lbl = "mb-1 block text-sm font-semibold";
  const field = (k: keyof DiaryState, label: string, ph = "") => (
    <label className="block">
      <span className={lbl}>{label}</span>
      <input className={inp} inputMode="decimal" value={d[k] as string} placeholder={ph} onChange={(e) => set({ [k]: clean(e.target.value) } as Partial<DiaryState>)} />
    </label>
  );
  const chip = (on: boolean) => `rounded-lg border-2 px-3 py-2 text-left text-sm ${on ? "border-primary bg-primary/10 font-bold" : "border-border bg-background"}`;
  const step = (no: number, t: string) => (
    <h3 className="mb-3 flex items-center gap-2 text-base font-bold">
      <span className="grid h-7 w-7 place-items-center rounded-full bg-primary text-xs font-extrabold text-primary-foreground">{no}</span>{t}
    </h3>
  );
  const partLine = (p: PartResult, name: string) => p && (
    <li>
      <b>{name}</b> — {p.machine.name}, {methodL(p.method, bn)}: {p.lines.map((l) => l.label).join(" + ")} ·{" "}
      {bn ? `প্লেট ${p.lines.reduce((a, l) => a + l.plates, 0)}, ${p.lines.reduce((a, l) => a + l.fullSheets, 0)} শিট` : `${p.lines.reduce((a, l) => a + l.plates, 0)} plates, ${p.lines.reduce((a, l) => a + l.fullSheets, 0)} sheets`} — {money(p.total)}
    </li>
  );

  return (
    <section className="mb-6 overflow-hidden rounded-2xl border-[3px] border-primary/50 bg-card shadow-[0_2px_6px_hsl(var(--foreground)/0.08)]">
      <div className="border-b-2 border-primary/30 bg-primary/10 px-4 py-3">
        <h2 className="flex items-center gap-2 text-lg font-bold"><BookMarked className="h-5 w-5 text-primary" />{bn ? "ডাইরির হিসাব" : "Diary calculation"}</h2>
        <p className="text-sm text-muted-foreground">{bn ? "তথ্য দিন — সফটওয়্যার নিজে সব মেশিনে তুলনা করে সবচেয়ে সস্তাটা বেছে রাখবে।" : "Enter details — the cheapest machine is picked for you."}</p>
      </div>

      <div className="space-y-6 p-4">
        {/* 1 */}
        <div>
          {step(1, bn ? "ডাইরির তথ্য" : "Diary details")}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {field("pageW", bn ? "পাতার চওড়া (ইঞ্চি)" : "Page width (in)", "5.5")}
            {field("pageH", bn ? "পাতার লম্বা (ইঞ্চি)" : "Page height (in)", "8.5")}
            <label className="block">
              <span className={lbl}>
                {bn ? "মোট" : "Total"}{" "}
                <span className="inline-flex overflow-hidden rounded border-2 border-border align-middle text-xs">
                  {(["pages", "leaves"] as const).map((u) => (
                    <button key={u} type="button" onClick={() => set({ unit: u })} className={`px-2 py-0.5 ${d.unit === u ? "bg-primary text-primary-foreground" : "bg-background"}`}>
                      {u === "pages" ? (bn ? "পৃষ্ঠা" : "pages") : bn ? "পাতা" : "leaves"}
                    </button>
                  ))}
                </span>
              </span>
              <input className={inp} inputMode="decimal" value={d.total} placeholder={d.unit === "pages" ? "64" : "25"} onChange={(e) => set({ total: clean(e.target.value) })} />
              <span className="mt-1 block text-xs text-muted-foreground">{d.unit === "pages" ? (bn ? "আলাদা পৃষ্ঠাসহ পুরো ডাইরি" : "Whole diary incl. unique") : bn ? "শুধু একই ছাপার পাতা (1 পাতা = 2 পৃষ্ঠা)" : "Same-print leaves only"}</span>
            </label>
            {field("copies", bn ? "কপি (কত ডাইরি)" : "Copies", "250")}
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {field("innerFront", bn ? "ভেতরের পাতা — সামনে রং" : "Inner front colours", "1")}
            {field("innerBack", bn ? "ভেতরের পাতা — পেছনে রং" : "Inner back colours", "1")}
            <label className="block">
              <span className={lbl}>{bn ? "প্রচলিত কাগজ" : "Paper preset"}</span>
              <select className={inp} value="" onChange={(e) => {
                const p = papers.find((x) => x.id === e.target.value); if (!p) return;
                const price = parseFloat(p.price) || 0;
                set({ sheetW: String(p.w), sheetH: String(p.h), ...(price ? { sheetPrice: String(p.unit === "ream" ? Math.round((price / 500) * 100) / 100 : price) } : {}) });
              }}>
                <option value="">{bn ? "বাছুন…" : "Pick…"}</option>
                {papers.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.w}×{p.h})</option>)}
              </select>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {field("sheetW", bn ? "কাগজ চওড়া" : "Sheet W", "23")}
              {field("sheetH", bn ? "লম্বা" : "Sheet H", "36")}
              {field("sheetPrice", bn ? "শিট ৳" : "৳/sheet", "")}
            </div>
          </div>
        </div>

        {/* 2 */}
        <div>
          {step(2, bn ? "বাঁধাই কেমন?" : "Binding")}
          <div className="grid gap-2 sm:grid-cols-2">
            <button type="button" className={chip(d.binding === "loose")} onClick={() => set({ binding: "loose" })}>
              <span className="block">{bn ? "খোলা পাতা — স্পাইরাল / ওয়্যারো / প্যাড-গাম" : "Loose leaves — spiral / wiro / pad"}</span>
              <span className="block text-xs font-normal text-muted-foreground">{bn ? "প্রতিটা পাতা আলাদা কেটে সাজানো হয়" : "Each leaf cut and stacked"}</span>
            </button>
            <button type="button" className={chip(d.binding === "forma")} onClick={() => set({ binding: "forma" })}>
              <span className="block">{bn ? "ফর্মা ভাঁজ — সেলাই / পারফেক্ট / গ্লু" : "Folded formas — sewn / perfect"}</span>
              <span className="block text-xs font-normal text-muted-foreground">{bn ? "পাতা ফর্মায় ভাঁজ করে সাজানো হয়; একই ছাপার ফর্মায় প্লেট একবারই লাগে" : "Identical formas reuse one plate set"}</span>
            </button>
          </div>
        </div>

        {/* 3 */}
        <div>
          {step(3, bn ? "শুরুর আলাদা পৃষ্ঠা" : "Different first pages")}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block">
              <span className={lbl}>{bn ? "কয় পৃষ্ঠা আলাদা? (যেকোনো সংখ্যা)" : "How many pages? (any)"}</span>
              <input className={inp} inputMode="numeric" value={d.unique} placeholder="0" onChange={(e) => set({ unique: clean(e.target.value) })} />
              <span className="mt-1 flex flex-wrap gap-1">
                {[0, 2, 3, 4, 8, 16].map((p) => (
                  <button key={p} type="button" onClick={() => set({ unique: String(p) })}
                    className={`rounded border-2 px-2 py-0.5 text-xs font-semibold ${Number(d.unique) === p ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"}`}>
                    {p === 0 ? (bn ? "নেই" : "None") : p}
                  </button>
                ))}
              </span>
            </label>
            {f.uniquePages > 0 && (
              <>
                {field("uniFront", bn ? "আলাদা পৃষ্ঠা — সামনে রং" : "Unique front colours", "4")}
                {field("uniBack", bn ? "আলাদা পৃষ্ঠা — পেছনে রং" : "Unique back colours", "4")}
                {d.binding === "loose" && (
                  <label className="block">
                    <span className={lbl}>{bn ? "কীভাবে ছাপা হবে" : "How to print"}</span>
                    <select className={inp} value={d.uniMethod} onChange={(e) => set({ uniMethod: e.target.value as DiaryState["uniMethod"] })}>
                      <option value="">{bn ? "যেটা সস্তা (অটো)" : "Cheapest (auto)"}</option>
                      <option value="forma">{bn ? "ফর্মায় বসিয়ে" : "In forma"}</option>
                      <option value="leaflet">{bn ? "লিফলেটের মতো প্রতিটা পাতা আলাদা" : "Each leaf separately"}</option>
                    </select>
                  </label>
                )}
              </>
            )}
          </div>

          {(f.totalPages > 0 || f.uniquePages > 0) && (
            <div className="mt-3 rounded-lg border-2 border-primary/30 bg-primary/5 p-3 text-sm leading-relaxed">
              {bn ? (
                <>
                  <b>একই ছাপা:</b> {f.innerPages} পৃষ্ঠা = {f.innerLeaves} পাতা
                  {f.copies > 0 && d.binding === "loose" && f.innerLeaves > 0 && <> → মোট {f.innerLeaves * f.copies} পাতা ছাপা (দুই পাস)</>}
                  {f.uniquePages > 0 && <> · <b>আলাদা:</b> {f.uniquePages} পৃষ্ঠা = {f.uniqueLeaves} পাতা</>}
                  {d.binding === "forma" && <> · <b>বইয়ে মোট:</b> {f.totalPages} পৃষ্ঠা</>}
                  {f.blankPages > 0 && <span className="block text-xs text-destructive">{f.blankPages} পৃষ্ঠা খালি থাকবে (পাতার পিঠ বা ফর্মা পূরণ করতে)।</span>}
                </>
              ) : (
                <>Same print: {f.innerPages} pages = {f.innerLeaves} leaves · Unique: {f.uniquePages} pages{f.blankPages > 0 && ` · ${f.blankPages} blank`}</>
              )}
            </div>
          )}
        </div>

        {/* 4 */}
        {ready && (
          <div>
            {step(4, bn ? "মেশিন — সফটওয়্যার সস্তাটা বেছে রেখেছে" : "Machine — cheapest picked")}
            {missingRates.length > 0 && (
              <p className="mb-2 rounded-md border-2 border-destructive/40 bg-destructive/10 p-2 text-xs">
                {bn ? `${missingRates.map((m) => m.name).join(", ")} — প্লেট বা ছাপার রেট নেই। সেটিংসে বসান, না হলে দাম কম দেখাবে।` : `Missing rates: ${missingRates.map((m) => m.name).join(", ")}`}
              </p>
            )}
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              {cards.map((c) => {
                const on = chosen?.key === c.key;
                return (
                  <button key={c.key} type="button" disabled={!c.ok} onClick={() => set({ picked: c.key })}
                    className={`rounded-xl border-[3px] p-3 text-left transition ${!c.ok ? "border-border bg-muted/40 opacity-60" : on ? "border-primary bg-primary/10" : "border-border bg-background hover:border-primary/60"}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">{c.mixed ? (bn ? "মিশ্র: " : "Mixed: ") : ""}{c.label}</span>
                      {on && <Check className="h-5 w-5 text-primary" />}
                    </div>
                    {c === best && <span className="mt-1 inline-block rounded bg-accent px-2 py-0.5 text-xs font-bold text-accent-foreground">{bn ? "সবচেয়ে সস্তা" : "Cheapest"}</span>}
                    {c.ok ? (
                      <>
                        <div className="mt-2 text-2xl font-extrabold tabular-nums">{money(c.total)}</div>
                        <div className="text-xs text-muted-foreground">{bn ? "প্রতি ডাইরি" : "per diary"} {money(c.total / Math.max(1, f.copies))}</div>
                        {best && c !== best && <div className="text-xs font-semibold text-destructive">{money(c.total - best.total)} {bn ? "বেশি" : "more"}</div>}
                      </>
                    ) : (
                      <p className="mt-2 text-xs">{bn ? "এই মাপ এই মেশিনে বা কাগজে বসে না" : "Doesn't fit"}</p>
                    )}
                  </button>
                );
              })}
            </div>
            {!okCards.length && <p className="mt-2 text-sm text-destructive">{bn ? "কোনো মেশিনে বসছে না — কাগজ বা পাতার মাপ দেখুন।" : "Nothing fits — check sizes."}</p>}
          </div>
        )}

        {/* 5 */}
        {chosen && (
          <div className="rounded-xl border-2 border-primary/40 bg-primary/5 p-4">
            {step(5, bn ? `প্রেসের জন্য নির্দেশ — ${chosen.label}` : `Press guide — ${chosen.label}`)}
            <ul className="space-y-1.5 text-sm">
              {partLine(chosen.inner, bn ? "ভেতরের পাতা" : "Inner pages")}
              {partLine(chosen.unique, bn ? "আলাদা পৃষ্ঠা" : "Unique pages")}
            </ul>
            {chosen.alt && chosen.unique && (
              <p className="mt-2 text-xs text-muted-foreground">
                {bn ? `অন্য উপায়ে আলাদা পৃষ্ঠা (${methodL(chosen.alt.method, bn)}): ${money(chosen.alt.total)} — ` : `Other way (${methodL(chosen.alt.method, bn)}): ${money(chosen.alt.total)} — `}
                {chosen.alt.total > chosen.unique.total ? (bn ? `${money(chosen.alt.total - chosen.unique.total)} বেশি` : "more") : bn ? `${money(chosen.unique.total - chosen.alt.total)} কম` : "less"}
              </p>
            )}
            <div className="mt-3 flex items-end justify-between border-t-2 border-primary/20 pt-3">
              <span className="text-sm text-muted-foreground">{bn ? `প্রতি ডাইরি ${money(chosen.total / Math.max(1, f.copies))}` : `Per diary ${money(chosen.total / Math.max(1, f.copies))}`}</span>
              <span className="text-2xl font-extrabold text-primary tabular-nums">{money(chosen.total)}</span>
            </div>
            {[chosen.unique, chosen.inner].some((p) => p?.lines.some((l) => l.forma)) && (
              <div className="mt-3 flex flex-wrap gap-3">
                {[chosen.unique, chosen.inner].flatMap((p) => p?.lines.filter((l) => l.forma) ?? []).map((l, i) => (
                  <div key={i} className="rounded-lg border-2 border-border bg-background p-2">
                    <p className="mb-1 text-xs font-semibold">{l.part === "inner" ? (bn ? "ভেতরের" : "Inner") : bn ? "আলাদা" : "Unique"} — {bn ? `${l.forma!.size} পৃষ্ঠার ফর্মা ×${l.forma!.count}` : `${l.forma!.size}-page forma ×${l.forma!.count}`}</p>
                    <FormaSheet size={l.forma!.size} block={l.forma!.block} piece={l.forma!.piece} small />
                  </div>
                ))}
              </div>
            )}
            <p className="mt-3 text-xs text-muted-foreground">{bn ? "কভার লাগলে উপরে \"ছাপার অংশ\", স্পাইরাল/বাঁধাই লাগলে \"বাড়তি খরচ\" যোগ করুন — সব মোটে যোগ হবে।" : "Add a print part for the cover and extra costs for binding."}</p>
          </div>
        )}
      </div>
    </section>
  );
}
