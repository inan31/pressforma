// Diary / notebook setup: compares every enabled machine (like Magazine) and lets the
// shop pick the best. Inner same-print leaves → ordinary Job print segment (work & turn);
// unique first pages → Magazine forma costing, placed as a cost segment with its lines.
import { useEffect, useMemo, useState } from "react";
import { BookOpen, Check } from "lucide-react";
import FormaSheet from "@/components/magazine/FormaSheet";
import { useMachines } from "@/lib/magazine/machines";
import { loadPapers } from "@/lib/settings/presets";
import { newId, newSegment, num, type SegmentState } from "@/lib/press/segment";
import { compareDiary, innerSegment, uniqueRounded, type DiaryInput, type MachineCard } from "@/lib/diary/compare";

type Props = { bn: boolean; onBuild: (segments: SegmentState[]) => void };

const KEY = "job-diary-setup-v1";
type Form = {
  prodW: string; prodH: string; unit: "pages" | "leaves"; total: string; copies: string; unique: string;
  innerFront: string; innerBack: string; uniFront: string; uniBack: string;
  sheetW: string; sheetH: string; sheetPrice: string; picked: string;
};
const EMPTY: Form = { prodW: "", prodH: "", unit: "pages", total: "", copies: "", unique: "0", innerFront: "1", innerBack: "1", uniFront: "4", uniBack: "4", sheetW: "23", sheetH: "36", sheetPrice: "", picked: "" };
const load = (): Form => { try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return EMPTY; } };
const money = (v: number) => `৳${Math.round(v).toLocaleString("en-US")}`;
const clean = (v: string) => v.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/[^\d.]/g, "");

export default function DiarySetup({ bn, onBuild }: Props) {
  const [f, setF] = useState<Form>(load);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(f)); }, [f]);
  const set = (k: keyof Form, v: string) => setF((p) => ({ ...p, [k]: v }));
  const machines = useMachines();
  const papers = useMemo(loadPapers, []);

  const copies = num(f.copies);
  const uniqueRaw = Math.max(0, Math.floor(num(f.unique)));
  const uniqueEven = uniqueRaw % 2 ? uniqueRaw + 1 : uniqueRaw;
  const uniqueForma = uniqueRounded(uniqueEven);
  const totalPages = f.unit === "pages" ? Math.floor(num(f.total)) : Math.floor(num(f.total)) * 2;
  const innerPages = Math.max(0, totalPages - (f.unit === "pages" ? uniqueEven : 0));
  const innerLeaves = Math.ceil(innerPages / 2);
  const uniqueLeaves = uniqueEven / 2;

  const input: DiaryInput = {
    pageW: num(f.prodW), pageH: num(f.prodH), copies, innerLeaves, uniquePages: uniqueEven,
    innerFront: num(f.innerFront), innerBack: num(f.innerBack), uniFront: num(f.uniFront), uniBack: num(f.uniBack),
    sheetW: num(f.sheetW), sheetH: num(f.sheetH), sheetPrice: num(f.sheetPrice),
  };
  const ready = input.pageW > 0 && input.pageH > 0 && copies > 0 && (innerLeaves > 0 || uniqueEven > 0) && input.sheetW > 0 && input.sheetH > 0;
  const cards = useMemo(() => (ready ? compareDiary(input, machines) : []), [ready, JSON.stringify(input), machines]);
  const okCards = cards.filter((c) => c.ok);
  const best = okCards[0];
  const chosen: MachineCard | undefined = okCards.find((c) => c.key === f.picked) ?? best;
  const missingRates = machines.filter((m) => m.enabled && (!num(m.plateRate) || !num(m.printRate)));

  const build = () => {
    if (!chosen) return;
    const segs: SegmentState[] = [];
    if (chosen.inner) {
      const s = innerSegment(input, chosen.inner.machine, bn ? `ভেতরের পাতা — ${innerLeaves} পাতা (${chosen.inner.machine.name})` : `Inner leaves — ${innerLeaves} (${chosen.inner.machine.name})`);
      s.pickedKey = chosen.inner.seg.pickedKey;
      segs.push(s);
    }
    if (chosen.unique) {
      const c = newSegment(bn ? `আলাদা পৃষ্ঠা — ${uniqueEven} পৃষ্ঠা, ফর্মা (${chosen.unique.machine.name})` : `Unique ${uniqueEven} pages forma (${chosen.unique.machine.name})`, undefined, "cost");
      c.qty = String(copies);
      c.extras = chosen.unique.lines.flatMap((l) => [
        { id: newId(), label: bn ? `${l.size} পৃষ্ঠার ফর্মা ×${l.count} — প্লেট ${l.plates}টা` : `${l.size}-page forma ×${l.count} — ${l.plates} plates`, amount: String(l.plateCost) },
        { id: newId(), label: bn ? `${l.size} পৃষ্ঠার ফর্মা ×${l.count} — ছাপা` : `${l.size}-page forma ×${l.count} — printing`, amount: String(l.printCost) },
        { id: newId(), label: bn ? `${l.size} পৃষ্ঠার ফর্মা ×${l.count} — কাগজ ${l.fullSheets} শিট` : `${l.size}-page forma ×${l.count} — paper ${l.fullSheets} sheets`, amount: String(l.paper) },
      ]);
      segs.push(c);
    }
    onBuild(segs);
  };

  const inp = "w-full rounded-md border-2 border-border bg-background px-2.5 py-2 text-base outline-none focus:border-primary";
  const lbl = "mb-1 block text-sm font-semibold";
  const hint = "mt-1 block text-xs text-muted-foreground";
  const field = (k: keyof Form, label: string, ph = "", extra?: React.ReactNode) => (
    <label className="block">
      <span className={lbl}>{label}</span>
      <input className={inp} inputMode="decimal" value={f[k]} placeholder={ph} onChange={(e) => set(k, clean(e.target.value))} />
      {extra}
    </label>
  );

  return (
    <section className="mb-8 overflow-hidden rounded-2xl border-[3px] border-primary/50 bg-card shadow-[0_2px_6px_hsl(var(--foreground)/0.08)]">
      <div className="border-b-2 border-primary/30 bg-primary/10 px-4 py-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
          <BookOpen className="h-5 w-5 text-primary" />
          {bn ? "ডাইরির হিসাব তৈরি করুন" : "Set up the diary"}
        </h2>
        <p className="text-sm text-muted-foreground">
          {bn ? "তথ্য দিন — সফটওয়্যার সব মেশিনে তুলনা করে সবচেয়ে সস্তাটা দেখাবে, আপনি বেছে নিচে বসাবেন।" : "Enter details — every machine is compared, pick one and place it below."}
        </p>
      </div>

      {/* 1. Diary info */}
      <div className="space-y-4 p-4">
        <p className="text-sm font-bold text-primary">{bn ? "১. ডাইরির তথ্য" : "1. Diary details"}</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {field("prodW", bn ? "পাতার চওড়া (ইঞ্চি)" : "Page width (in)", "5.5")}
          {field("prodH", bn ? "পাতার লম্বা (ইঞ্চি)" : "Page height (in)", "8.5")}
          <label className="block">
            <span className={lbl}>
              {bn ? "মোট" : "Total"}{" "}
              <span className="inline-flex overflow-hidden rounded border-2 border-border align-middle text-xs">
                {(["pages", "leaves"] as const).map((u) => (
                  <button key={u} type="button" onClick={() => set("unit", u)}
                    className={`px-2 py-0.5 ${f.unit === u ? "bg-primary text-primary-foreground" : "bg-background"}`}>
                    {u === "pages" ? (bn ? "পৃষ্ঠা" : "pages") : bn ? "পাতা" : "leaves"}
                  </button>
                ))}
              </span>
            </span>
            <input className={inp} inputMode="decimal" value={f.total} placeholder={f.unit === "pages" ? "64" : "25"} onChange={(e) => set("total", clean(e.target.value))} />
            <span className={hint}>{f.unit === "pages" ? (bn ? "আলাদা পৃষ্ঠাসহ পুরো ডাইরির পৃষ্ঠা" : "All pages incl. unique") : bn ? "শুধু একই ছাপার পাতা (1 পাতা = 2 পৃষ্ঠা)" : "Same-print leaves only"}</span>
          </label>
          {field("copies", bn ? "কপি (কত ডাইরি)" : "Copies", "250")}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block">
            <span className={lbl}>{bn ? "আলাদা পৃষ্ঠা (শুরুতে)" : "Unique first pages"}</span>
            <input className={inp} inputMode="numeric" value={f.unique} placeholder="0" onChange={(e) => set("unique", clean(e.target.value))} />
            <span className="mt-1 flex flex-wrap gap-1">
              {[0, 4, 8, 12, 16].map((p) => (
                <button key={p} type="button" onClick={() => set("unique", String(p))}
                  className={`rounded border-2 px-2 py-0.5 text-xs font-semibold ${num(f.unique) === p ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"}`}>
                  {p === 0 ? (bn ? "নেই" : "None") : p}
                </button>
              ))}
            </span>
          </label>
          {field("innerFront", bn ? "ভেতরের পাতা — সামনে রং" : "Inner front colours", "1")}
          {field("innerBack", bn ? "ভেতরের পাতা — পেছনে রং" : "Inner back colours", "1")}
          {uniqueEven > 0 ? (
            <div className="grid grid-cols-2 gap-2">
              {field("uniFront", bn ? "আলাদা — সামনে" : "Unique front", "4")}
              {field("uniBack", bn ? "আলাদা — পেছনে" : "Unique back", "4")}
            </div>
          ) : <div />}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block">
            <span className={lbl}>{bn ? "প্রচলিত কাগজ" : "Paper preset"}</span>
            <select className={inp} value="" onChange={(e) => {
              const p = papers.find((x) => x.id === e.target.value); if (!p) return;
              const price = num(p.price);
              setF((o) => ({ ...o, sheetW: String(p.w), sheetH: String(p.h), sheetPrice: price ? String(p.unit === "ream" ? Math.round((price / 500) * 100) / 100 : price) : o.sheetPrice }));
            }}>
              <option value="">{bn ? "বাছুন…" : "Pick…"}</option>
              {papers.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.w}×{p.h})</option>)}
            </select>
          </label>
          {field("sheetW", bn ? "কাগজ চওড়া" : "Sheet W", "23")}
          {field("sheetH", bn ? "কাগজ লম্বা" : "Sheet H", "36")}
          {field("sheetPrice", bn ? "প্রতি শিট দাম ৳" : "Price per sheet ৳", "")}
        </div>

        {(totalPages > 0 || uniqueEven > 0) && (
          <div className="rounded-lg border-2 border-primary/30 bg-primary/5 p-3 text-sm">
            {bn ? (
              <>
                <b>একই ছাপা:</b> {innerPages} পৃষ্ঠা = {innerLeaves} পাতা{copies > 0 && <> → ছাপা হবে {innerLeaves * copies} পাতা (দুই পাস)</>}
                {uniqueEven > 0 && <> · <b>আলাদা:</b> {uniqueEven} পৃষ্ঠা = {uniqueLeaves} পাতা</>}
                {uniqueRaw % 2 === 1 && <span className="block text-xs text-destructive">{uniqueRaw} পৃষ্ঠা বিজোড় — {uniqueEven} পৃষ্ঠা ধরে হিসাব, শেষ পিঠ খালি।</span>}
                {uniqueEven > 0 && uniqueForma !== uniqueEven && <span className="block text-xs text-muted-foreground">ফর্মা 4 পৃষ্ঠা করে বসে — {uniqueEven} পৃষ্ঠা {uniqueForma} পৃষ্ঠার ফর্মায় ছাপা হবে।</span>}
              </>
            ) : (
              <>Same print: {innerPages} pages = {innerLeaves} leaves · Unique: {uniqueEven} pages</>
            )}
          </div>
        )}
      </div>

      {/* 2. Machine compare */}
      {ready && (
        <div className="space-y-3 border-t-2 border-primary/20 p-4">
          <p className="text-sm font-bold text-primary">{bn ? "২. মেশিন তুলনা — একটায় চাপ দিয়ে বাছুন" : "2. Machine comparison — tap to pick"}</p>
          {missingRates.length > 0 && (
            <p className="rounded-md border-2 border-destructive/40 bg-destructive/10 p-2 text-xs">
              {bn ? `${missingRates.map((m) => m.name).join(", ")} — প্লেট বা ছাপার রেট নেই, সেটিংসে বসান; না হলে দাম কম দেখাবে।` : `Missing rates: ${missingRates.map((m) => m.name).join(", ")}`}
            </p>
          )}
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {cards.map((c) => {
              const on = chosen?.key === c.key;
              return (
                <button key={c.key} type="button" disabled={!c.ok} onClick={() => set("picked", c.key)}
                  className={`relative rounded-xl border-[3px] p-3 text-left transition ${!c.ok ? "border-border bg-muted/40 opacity-60" : on ? "border-primary bg-primary/10" : "border-border bg-background hover:border-primary/60"}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">{c.mixed ? (bn ? "মিশ্র: " : "Mixed: ") : ""}{c.label}</span>
                    {on && <Check className="h-5 w-5 text-primary" />}
                  </div>
                  {c === best && <span className="mt-1 inline-block rounded bg-accent px-2 py-0.5 text-xs font-bold text-accent-foreground">{bn ? "সবচেয়ে সস্তা" : "Cheapest"}</span>}
                  {c.ok ? (
                    <>
                      <div className="mt-2 text-2xl font-extrabold">{money(c.total)}</div>
                      <div className="text-xs text-muted-foreground">{bn ? "প্রতি ডাইরি" : "per diary"} {money(c.total / copies)}</div>
                      {best && c !== best && <div className="text-xs font-semibold text-destructive">{money(c.total - best.total)} {bn ? "বেশি" : "more"}</div>}
                      <ul className="mt-2 space-y-1 text-xs">
                        {c.inner && <li>{bn ? "ভেতরের পাতা" : "Inner"} ({c.inner.machine.name}): {bn ? `শিটে ${c.inner.perSheet}টা, ${c.inner.sheets} শিট, প্লেট ${c.inner.plates}` : `${c.inner.perSheet}/sheet, ${c.inner.sheets} sheets, ${c.inner.plates} plates`} — {money(c.inner.total)}</li>}
                        {c.unique && <li>{bn ? "আলাদা পৃষ্ঠা" : "Unique"} ({c.unique.machine.name}): {c.unique.lines.map((l) => `${l.size}×${l.count}`).join(" + ")}, {bn ? `${c.unique.sheets} শিট, প্লেট ${c.unique.plates}` : `${c.unique.sheets} sheets, ${c.unique.plates} plates`} — {money(c.unique.total)}</li>}
                      </ul>
                    </>
                  ) : (
                    <p className="mt-2 text-xs">{bn ? "এই মাপের পাতা এই মেশিনে বা কাগজে হয় না" : "Doesn't fit this machine/paper"}</p>
                  )}
                </button>
              );
            })}
          </div>
          {!okCards.length && <p className="text-sm text-destructive">{bn ? "কোনো মেশিনে বসছে না — কাগজ বা পাতার মাপ দেখুন।" : "Nothing fits — check sizes."}</p>}
        </div>
      )}

      {/* 3. Details + place */}
      {chosen && (
        <div className="space-y-3 border-t-2 border-dashed border-foreground/20 bg-muted/40 p-4">
          <p className="text-sm font-bold text-primary">{bn ? `৩. বাছাই: ${chosen.label} — ${money(chosen.total)}` : `3. Picked: ${chosen.label}`}</p>
          {chosen.unique && (
            <div className="flex flex-wrap gap-4">
              {chosen.unique.lines.map((l, idx) => (
                <div key={idx} className="rounded-lg border-2 border-border bg-background p-2">
                  <p className="mb-1 text-xs font-semibold">{bn ? `${l.size} পৃষ্ঠার ফর্মা ×${l.count}` : `${l.size}-page forma ×${l.count}`}</p>
                  <FormaSheet size={l.size} block={l.block} piece={l.piece} small />
                </div>
              ))}
            </div>
          )}
          <button type="button" onClick={build}
            className="rounded-lg bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90">
            {bn ? "নিচে ছাপার অংশ হিসেবে বসান" : "Place as print parts below"}
          </button>
          <p className="text-xs text-muted-foreground">{bn ? "বসানোর পর নিচে কাগজ, দাম, বাড়তি খরচ (স্পাইরাল, কাটিং) বদলানো যাবে; সেভ ও PDF আগের মতো।" : "After placing, edit below; save and PDF work as usual."}</p>
        </div>
      )}
    </section>
  );
}
