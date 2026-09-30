// Magazine / book — segment based like Job.
// Inner pages use shop forma rules; cover & binding reuse Job segments.
import { useEffect, useMemo, useState } from "react";
import { Plus, X, Copy, Download, Save, FolderOpen, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import JobSegment from "@/components/press/JobSegment";
import SimpleSegment from "@/components/press/SimpleSegment";
import SheetPlan from "@/components/press/SheetPlan";
import { taka, type CostResult } from "@/lib/press/engine";
import { buildJobPDF, type JobPdfSegment } from "@/lib/press/jobPdf";
import { computeSegment, newSegment, newId, num, type SegmentState, type SegmentKind } from "@/lib/press/segment";
import { magazinePlans, machinePlan, roundPages, REAM, type MagInput, type MagPlan } from "@/lib/magazine/forma";
import { listMag, saveMag, deleteMag, type MagSave } from "@/lib/magazine/saves";

const KEY = "magazine-v2";
const IF = ["pages", "pageW", "pageH", "sheetW", "sheetH", "sheetPrice", "machineW", "machineH",
  "front", "back", "plateRate", "printRate", "minImpr", "wastePct", "forma"] as const;
type IK = (typeof IF)[number];
type Inner = { id: string; type: "inner"; name: string; wt: boolean } & Record<IK, string>;
type Seg = Inner | { id: string; type: "job"; seg: SegmentState };

const SIZES: [string, number, number][] = [["A4", 8.27, 11.69], ["A5", 5.83, 8.27], ["A6", 4.13, 5.83], ["5.5×8.5", 5.5, 8.5]];

const newInner = (base?: Inner): Inner => ({
  id: newId(), type: "inner", name: "", wt: false,
  ...(Object.fromEntries(IF.map((k) => [k, base?.[k] ?? ""])) as Record<IK, string>),
  pages: "", forma: "", minImpr: base?.minImpr || "1000",
});

const int = (v: number) => v.toLocaleString("en-US");

function innerCalc(s: Inner, copies: number) {
  const i: MagInput = {
    ...(Object.fromEntries(IF.map((k) => [k, num(s[k])])) as unknown as MagInput),
    copies, wt: s.wt, forma: num(s.forma) || undefined,
  };
  const r = magazinePlans(i);
  const plan: MagPlan | undefined = r.plans.find((p) => p.key === String(r.max)) ?? r.plans[0];
  return { i, ...r, plan };
}

function innerCost(s: Inner, copies: number): CostResult {
  const { plan } = innerCalc({ ...s, wt: false, wastePct: "", minImpr: "1000" }, copies);
  const g = plan?.total ?? 0;
  const steps = (plan?.lines ?? []).map((l, k) => ({
    key: `f${k}`, labelBn: `${l.size} পৃষ্ঠার ফর্মা × ${l.count}`, labelEn: `${l.size}-page forma × ${l.count}`,
    formula: `plate ${l.plates} · sheet ${l.pressSheets}`, value: l.total, isMoney: true,
  })) as CostResult["steps"];
  return {
    totalSheets: plan?.fullSheets ?? 0, cutPieces: plan?.pressSheets ?? 0, paper: plan?.paper ?? 0,
    plate: plan?.plateCost ?? 0, printing: plan?.printCost ?? 0, chargeTotals: [], chargesTotal: 0, cutting: 0,
    extraTotals: [], extrasTotal: 0, grandTotal: g, perPiece: copies > 0 ? Math.round((g / copies) * 1000) / 1000 : 0, steps,
  };
}

function F({ label, v, on, w = "w-20" }: { label: string; v: string; on: (v: string) => void; w?: string }) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
      {label}
      <Input inputMode="decimal" value={v} onChange={(e) => on(e.target.value)} className={`${w} h-9 text-sm text-foreground`} />
    </label>
  );
}

const MACHINES: [string, number, number][] = [["GTO 13×19", 13, 19], ["ডিমাই 18×23", 18, 23], ["ডাবল ডিমাই 23×36", 23, 36]];

function InnerSegment({ s, copies, upd }: { s: Inner; copies: number; upd: (p: Partial<Inner>) => void }) {
  const calc = useMemo(() => innerCalc({ ...s, wt: false, wastePct: "", minImpr: "1000" }, copies), [s, copies]);
  const { i, piece, max, auto, plan } = calc;
  const compare = useMemo(() => MACHINES
    .filter(([, w, h]) => !(w === num(s.machineW) && h === num(s.machineH)))
    .map(([label, w, h]) => ({ label, ...machinePlan(i, w, h) }))
    .filter((m) => m.plan), [i, s.machineW, s.machineH]);
  const f = (k: IK, label: string, w?: string) => <F label={label} v={s[k]} on={(v) => upd({ [k]: v } as Partial<Inner>)} w={w} />;
  const pages = roundPages(num(s.pages));
  const perSide = piece?.upsPerPiece ?? 0;
  const front = num(s.front), back = num(s.back);
  const hasSize = num(s.sheetW) > 0 && num(s.sheetH) > 0 && num(s.machineW) > 0 && num(s.machineH) > 0 && num(s.pageW) > 0 && num(s.pageH) > 0;
  return (
    <div className="space-y-4">
      <section className="rounded-xl border-2 border-border p-4 space-y-3">
        <h3 className="font-semibold">১. কাগজ, পৃষ্ঠা আর মেশিন</h3>
        <div className="flex flex-wrap gap-3">
          {f("sheetW", "ফুল শিট চওড়া")}{f("sheetH", "ফুল শিট লম্বা")}{f("sheetPrice", "শিটের দাম")}
        </div>
        <div className="flex flex-wrap items-end gap-3">
          {f("pages", "মোট পৃষ্ঠা")}{f("pageW", "পৃষ্ঠা চওড়া")}{f("pageH", "পৃষ্ঠা লম্বা")}
          <div className="flex flex-wrap gap-1.5 pb-1">
            {SIZES.map(([n, w, h]) => (
              <button key={n} onClick={() => upd({ pageW: String(w), pageH: String(h) })}
                className="rounded-md border border-border px-2 py-1 text-xs hover:bg-muted">{n}</button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          {f("machineW", "মেশিন চওড়া")}{f("machineH", "মেশিন লম্বা")}
        </div>
        {copies <= 0 && <p className="text-xs text-destructive">উপরে বইয়ের কপি দিন।</p>}
      </section>

      {!hasSize ? (
        <p className="text-sm text-muted-foreground">ফুল শিট, পৃষ্ঠার মাপ আর মেশিনের মাপ দিলেই নিচে হিসাব আসবে।</p>
      ) : !piece || perSide < 2 ? (
        <p className="text-sm text-destructive">এই কাগজ কেটে মেশিনে এই মাপের পৃষ্ঠা বসছে না। মাপগুলো দেখুন।</p>
      ) : (
        <>
          <section className="rounded-xl border-2 border-border p-4 space-y-3">
            <h3 className="font-semibold">২. কাগজ কাটা আর ফর্মা</h3>
            <SheetPlan sheetW={num(s.sheetW)} sheetH={num(s.sheetH)} cutsX={piece.cutsX} cutsY={piece.cutsY}
              pieceW={piece.pieceW} pieceH={piece.pieceH} cols={piece.cols} rows={piece.rows}
              prodW={piece.pieceW / Math.max(1, piece.cols)} prodH={piece.pieceH / Math.max(1, piece.rows)}
              rotated={false} gripper={0} margin={0} gap={0} machineW={num(s.machineW)} machineH={num(s.machineH)}
              upsPerPiece={perSide} wastePct={piece.wastePct} bn />
            <div className="space-y-1 text-sm">
              <p>• ফুল শিট {num(s.sheetW)}×{num(s.sheetH)} → {piece.parts > 1 ? `${piece.parts} টুকরা করে` : "না কেটে পুরোটা"} মেশিনে যাবে ({+piece.pieceW.toFixed(2)}×{+piece.pieceH.toFixed(2)})</p>
              <p>• এক পাশে <b>{perSide} পৃষ্ঠা</b> বসে → সামনে {max / 2} + পিছনে {max / 2} = <b>{max} পৃষ্ঠার ফর্মা</b></p>
              {plan && <p>• {pages} পৃষ্ঠা = <b>{plan.lines.map((l) => `${l.size} পৃষ্ঠার ${l.count}টা ফর্মা`).join(" + ")}</b></p>}
              {plan && plan.lines.map((l) => (
                <p key={l.size}>• {l.size} পৃষ্ঠার ফর্মা: {l.count} × {int(copies)} কপি = {int(l.pressSheets)} কাটা শিট (সামনে ছেপে, কাগজ উল্টে পিছনে ছাপা)</p>
              ))}
              {num(s.pages) % 4 !== 0 && num(s.pages) > 0 && <p className="text-muted-foreground">• পৃষ্ঠা ৪ দিয়ে ভাগ যায় না, তাই {pages} ধরা হলো।</p>}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-muted-foreground">ফর্মা বদলাতে চাইলে:</span>
              {[0, 4, 8, 16, 32].filter((n) => n <= auto).map((n) => (
                <button key={n} onClick={() => upd({ forma: n ? String(n) : "" })}
                  className={`rounded-md border px-2 py-0.5 ${(num(s.forma) || 0) === n ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted"}`}>
                  {n ? n : `নিজে (${auto})`}
                </button>
              ))}
            </div>
            {plan && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Stat t="মোট ফর্মা" v={int(plan.lines.reduce((a, l) => a + l.count, 0))} />
                <Stat t="মেশিনে কাটা শিট" v={int(plan.pressSheets)} />
                <Stat t="কেনা ফুল শিট" v={int(plan.fullSheets)} sub={`${(plan.fullSheets / REAM).toFixed(2)} রিম`} />
                <Stat t="কাগজের দাম" v={taka(plan.paper)} />
              </div>
            )}
          </section>

          {plan && (
            <section className="rounded-xl border-2 border-border p-4 space-y-3 text-sm">
              <h3 className="font-semibold">৩. ব্যাক টু ব্যাক ছাপা আর প্লেট (রেট আপনি দিন)</h3>
              <div className="flex flex-wrap gap-3">
                {f("front", "সামনে রং")}{f("back", "পিছনে রং")}{f("plateRate", "প্লেট রেট")}{f("printRate", "ছাপা রেট /১০০০")}
              </div>
              {front + back > 0 && plan.lines.map((l) => (
                <div key={l.size} className="rounded-lg bg-muted/50 p-3 space-y-1">
                  <p className="font-semibold">{l.size} পৃষ্ঠার ফর্মা × {l.count}</p>
                  <p>প্লেট: {l.count} ফর্মা × ({front} + {back}) = {l.plates}টা → {taka(l.plateCost)}</p>
                  <p>ছাপা: প্রতি শিট সামনে ১ বার + পিছনে ১ বার = {int(l.realImpressions)} ছাপ (কমপক্ষে ১০০০ ধরে) → {taka(l.printCost)}</p>
                </div>
              ))}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Stat t="মোট প্লেট" v={int(plan.plates)} />
                <Stat t="প্লেট খরচ" v={taka(plan.plateCost)} />
                <Stat t="ছাপা খরচ" v={taka(plan.printCost)} />
                <Stat t="ভিতরের মোট" v={taka(plan.total)} />
              </div>
              {compare.length > 0 && (
                <details className="rounded-lg border border-border p-3">
                  <summary className="cursor-pointer text-sm font-semibold">আরো দেখুন — অন্য মেশিনে হিসাব</summary>
                  <div className="mt-2 space-y-2 text-sm">
                    {compare.map((m) => (
                      <div key={m.label} className="flex flex-wrap justify-between gap-2 border-b border-border/60 pb-1.5 last:border-0">
                        <span className="font-semibold">{m.label}</span>
                        <span className="text-right">
                          {m.plan!.lines.map((l) => `${l.size}×${l.count}`).join(" + ")} ফর্মা · প্লেট {int(m.plan!.plates)} · কেনা শিট {int(m.plan!.fullSheets)} · <b>{taka(m.plan!.total)}</b>
                        </span>
                      </div>
                    ))}
                    <p className="text-xs text-muted-foreground">এই মেশিনে কাজ করাতে চাইলে উপরের "মেশিন চওড়া / মেশিন লম্বা" ঘরে সেই মাপ দিন।</p>
                  </div>
                </details>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}

const Stat = ({ t, v, sub }: { t: string; v: string; sub?: string }) => (
  <div className="rounded-lg border border-border p-2">
    <div className="text-[11px] text-muted-foreground">{t}</div>
    <div className="font-bold tabular-nums">{v}</div>
    {sub && <div className="text-[11px] text-muted-foreground">{sub}</div>}
  </div>
);

export default function Magazine() {
  const [st, setSt] = useState<{ name: string; copies: string; segs: Seg[] }>(() => {
    try {
      const p = JSON.parse(localStorage.getItem(KEY) || "null");
      if (p?.segs?.length) return p;
    } catch { /* ignore */ }
    return { name: "", copies: "", segs: [{ ...newInner(), name: "ভিতরের পৃষ্ঠা" }] };
  });
  const [active, setActive] = useState(st.segs[0]?.id ?? "");
  const [saveId, setSaveId] = useState<string | undefined>();
  const [saves, setSaves] = useState<MagSave[] | null>(null);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(st)); }, [st]);
  const copies = num(st.copies);

  const costs = useMemo(() => st.segs.map((s) =>
    s.type === "inner" ? { cost: innerCost(s, copies), r: null } : (() => { const r = computeSegment(s.seg); return { cost: r.cost, r }; })()
  ), [st.segs, copies]);
  const grand = costs.reduce((a, c) => a + (c.cost?.grandTotal ?? 0), 0);

  const doSave = async (status: "draft" | "final") => {
    try {
      const id = await saveMag({ id: saveId, name: st.name, data: st, grandTotal: grand, status });
      setSaveId(id);
      toast.success(status === "final" ? "ফাইনাল সেভ হয়েছে" : "ড্রাফট সেভ হয়েছে");
      if (saves) setSaves(await listMag());
    } catch { toast.error("সেভ হয়নি — আবার চেষ্টা করুন"); }
  };
  const openList = async () => {
    try { setSaves(await listMag()); } catch { toast.error("তালিকা আনা যায়নি"); }
  };

  const idx = Math.max(0, st.segs.findIndex((s) => s.id === active));
  const cur = st.segs[idx];
  const setSegs = (f: (s: Seg[]) => Seg[]) => setSt((p) => ({ ...p, segs: f(p.segs) }));
  const updCur = (fn: (s: Seg) => Seg) => setSegs((ss) => ss.map((s) => (s.id === cur.id ? fn(s) : s)));

  const add = (kind: "inner" | "cover" | "cost") => {
    let s: Seg;
    if (kind === "inner") {
      const base = [...st.segs].reverse().find((x) => x.type === "inner") as Inner | undefined;
      s = newInner(base);
    } else {
      const seg = newSegment(kind === "cover" ? "কভার" : "বাইন্ডিং", undefined, kind === "cover" ? "print" : "cost");
      seg.qty = st.copies;
      s = { id: seg.id, type: "job", seg };
    }
    setSegs((ss) => [...ss, s]); setActive(s.id);
  };
  const dup = () => {
    const id = newId();
    const s: Seg = cur.type === "inner" ? { ...cur, id } : { id, type: "job", seg: { ...cur.seg, id } };
    setSegs((ss) => [...ss, s]); setActive(id);
  };
  const del = (id: string) => {
    if (st.segs.length <= 1) return toast.info("অন্তত একটি সেগমেন্ট থাকতে হবে");
    setSegs((ss) => ss.filter((s) => s.id !== id));
    if (id === active) setActive(st.segs.find((s) => s.id !== id)!.id);
  };
  const label = (s: Seg) => s.type === "inner" ? (s.name || "ভিতরের পৃষ্ঠা") : (s.seg.name || ((s.seg.kind ?? "print") === "cost" ? "খরচ" : "কভার"));

  async function pdf() {
    const segs: JobPdfSegment[] = st.segs.map((s, k) => {
      const cost = costs[k].cost!;
      if (s.type === "inner") {
        const { piece } = innerCalc(s, copies);
        return {
          name: label(s), qty: copies, prodW: num(s.pageW), prodH: num(s.pageH), sheetW: num(s.sheetW), sheetH: num(s.sheetH),
          sheetPrice: num(s.sheetPrice), machineW: num(s.machineW), machineH: num(s.machineH),
          pieceW: piece?.pieceW ?? 0, pieceH: piece?.pieceH ?? 0, parts: piece?.parts ?? 1, cutsX: piece?.cutsX ?? 1, cutsY: piece?.cutsY ?? 1,
          upsPerPiece: piece?.upsPerPiece ?? 0, upsPerSheet: piece?.upsPerSheet ?? 0, cost, kind: "print" as SegmentKind,
        };
      }
      const r = costs[k].r!; const p = r.picked; const g = s.seg;
      return {
        name: label(s), qty: num(g.qty), prodW: num(g.prodW), prodH: num(g.prodH), sheetW: num(g.sheetW), sheetH: num(g.sheetH),
        sheetPrice: num(g.sheetPrice), machineW: num(g.machineW), machineH: num(g.machineH),
        pieceW: p?.pieceW ?? 0, pieceH: p?.pieceH ?? 0, parts: p?.parts ?? 1, cutsX: p?.cutsX ?? 1, cutsY: p?.cutsY ?? 1,
        upsPerPiece: p?.upsPerPiece ?? 0, upsPerSheet: p?.upsPerSheet ?? 0, cost, kind: (g.kind ?? "print") as SegmentKind,
      };
    }).filter((x) => x.cost);
    try {
      const doc = await buildJobPDF({ bn: true, jobName: st.name || "ম্যাগাজিন / বই", copies, segments: segs });
      doc.save(`${(st.name || "magazine").replace(/[^\p{L}\p{N}_-]+/gu, "-")}.pdf`);
    } catch { toast.error("PDF বানানো গেল না"); }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-4">
      <h1 className="text-xl font-bold">ম্যাগাজিন / বই</h1>
      <div className="flex flex-wrap gap-3">
        <F label="বইয়ের নাম" v={st.name} on={(v) => setSt((p) => ({ ...p, name: v }))} w="w-56" />
        <F label="কপি" v={st.copies} on={(v) => setSt((p) => ({
          ...p, copies: v,
          segs: p.segs.map((s) => s.type === "job" && (s.seg.qty === "" || s.seg.qty === p.copies) ? { ...s, seg: { ...s.seg, qty: v } } : s),
        }))} w="w-28" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {st.segs.map((s, k) => (
          <div key={s.id} className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs ${s.id === cur.id ? "border-primary bg-primary/10" : "border-border"}`}>
            <button onClick={() => setActive(s.id)}>
              <span className="font-semibold">{label(s)}</span>
              <span className="ml-1.5 tabular-nums opacity-80">{taka(costs[k].cost?.grandTotal ?? 0)}</span>
            </button>
            {st.segs.length > 1 && (
              <button onClick={() => del(s.id)} className="text-muted-foreground hover:text-destructive"><X className="h-3 w-3" /></button>
            )}
          </div>
        ))}
        {([["inner", "ভিতরের পৃষ্ঠা"], ["cover", "কভার"], ["cost", "বাইন্ডিং / অন্যান্য"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => add(k)} className="inline-flex items-center gap-1 rounded-lg border border-dashed border-border px-2.5 py-1.5 text-xs hover:bg-muted">
            <Plus className="h-3.5 w-3.5" /> {l}
          </button>
        ))}
        <button onClick={dup} className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs hover:bg-muted">
          <Copy className="h-3.5 w-3.5" /> কপি
        </button>
      </div>

      {cur.type === "inner" ? (
        <InnerSegment s={cur} copies={copies} upd={(p) => updCur((s) => ({ ...(s as Inner), ...p }))} />
      ) : (cur.seg.kind ?? "print") === "print" ? (
        <JobSegment s={cur.seg} r={costs[idx].r!} bn upd={(p) => updCur((s) => ({ ...s, seg: { ...(s as { seg: SegmentState }).seg, ...p } }) as Seg)} />
      ) : (
        <SimpleSegment s={cur.seg} r={costs[idx].r!} bn upd={(p) => updCur((s) => ({ ...s, seg: { ...(s as { seg: SegmentState }).seg, ...p } }) as Seg)} />
      )}

      <section className="rounded-xl border-2 border-border p-4 space-y-2">
        <h2 className="font-semibold">সব মিলিয়ে</h2>
        {st.segs.map((s, k) => (
          <div key={s.id} className="flex justify-between text-sm"><span>{label(s)}</span><span className="tabular-nums">{taka(costs[k].cost?.grandTotal ?? 0)}</span></div>
        ))}
        <div className="flex justify-between border-t border-border pt-2 font-bold"><span>মোট</span><span className="tabular-nums">{taka(grand)}</span></div>
        {copies > 0 && <div className="flex justify-between text-sm text-muted-foreground"><span>প্রতি কপি</span><span>{taka(Math.round((grand / copies) * 100) / 100)}</span></div>}
        <div className="mt-2 flex flex-wrap gap-2">
          <button onClick={() => doSave("draft")} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-semibold hover:bg-muted">
            <Save className="h-4 w-4" /> ড্রাফট সেভ
          </button>
          <button onClick={() => doSave("final")} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-semibold hover:bg-muted">
            <Save className="h-4 w-4" /> ফাইনাল সেভ
          </button>
          <button onClick={openList} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-semibold hover:bg-muted">
            <FolderOpen className="h-4 w-4" /> সেভ করা হিসাব
          </button>
          <button onClick={pdf} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">
            <Download className="h-4 w-4" /> PDF ডাউনলোড
          </button>
        </div>
      </section>

      {saves && (
        <section className="rounded-xl border-2 border-border p-4">
          <div className="flex justify-between mb-2"><h2 className="font-semibold">সেভ করা হিসাব</h2><button className="text-sm text-muted-foreground" onClick={() => setSaves(null)}>বন্ধ</button></div>
          {saves.length === 0 ? <p className="text-sm text-muted-foreground">এখনো কিছু সেভ হয়নি</p> : (
            <div className="divide-y divide-border">
              {saves.map((sv) => (
                <div key={sv.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <div>
                    <b>{sv.name || "নামহীন"}</b>
                    <div className="text-xs text-muted-foreground">{new Date(sv.updatedAt).toLocaleString("en-GB")} · {sv.createdByEmail} · <span className={sv.status === "final" ? "text-primary font-semibold" : ""}>{sv.status === "final" ? "ফাইনাল" : "ড্রাফট"}</span></div>
                  </div>
                  <div className="flex items-center gap-2">
                    <b className="tabular-nums">{taka(sv.grandTotal)}</b>
                    <button className="rounded-md border border-border px-2 py-1 text-xs hover:bg-muted" onClick={() => {
                      const d = sv.data as { name?: string; copies?: string; segs?: Seg[] } | null;
                      if (!d?.segs?.length) return toast.error("এই সেভে হিসাব পাওয়া যায়নি");
                      setSt({ name: d.name || "", copies: d.copies || "", segs: d.segs });
                      setSaveId(sv.id); setActive(d.segs[0].id); window.scrollTo({ top: 0 });
                    }}>খুলুন</button>
                    <button className="text-muted-foreground hover:text-destructive" onClick={async () => {
                      if (!confirm("মুছে ফেলবেন?")) return;
                      try { await deleteMag(sv.id); setSaves(saves.filter((x) => x.id !== sv.id)); } catch { toast.error("মুছা যায়নি"); }
                    }}><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
