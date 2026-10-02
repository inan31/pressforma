import { useEffect, useMemo, useState } from "react";
import { Plus, Minus, Trash2, Copy, ArrowUp, ArrowDown, FileDown, Eye, Save, FolderOpen, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import GangSheet from "@/components/gang/GangSheet";
import ExtrasEditor from "@/components/gang/ExtrasEditor";
import ProductionSummary from "@/components/press/ProductionSummary";
import AutoGang, { type AutoInitial } from "@/components/gang/AutoGang";
import PdfPreview from "@/components/press/PdfPreview";
import { A_SERIES } from "@/lib/cutting/aseries";
import { BUILTIN } from "@/lib/magazine/machines";
import {
  computeGang, emptyGang, newItem, newId, num, fmt, fitCount, GANG_COLORS, itemSize, orientOf, type GangState, type GangItem, type Orient,
} from "@/lib/gang/compute";
import { buildGangPDF } from "@/lib/gang/pdf";
import { listGang, saveGang, deleteGang, isAutoSave, type GangSave } from "@/lib/gang/saves";

const KEY = "gang-layout-v1";

function load(): GangState {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || "null");
    if (p && Array.isArray(p.items)) return { ...emptyGang(), ...p };
  } catch { /* ignore */ }
  return emptyGang();
}

const money = (n: number) => `৳${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

function Field({ label, value, onChange, placeholder, w = "w-20" }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; w?: string }) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
      {label}
      <Input inputMode="decimal" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={`${w} h-9 text-sm text-foreground`} />
    </label>
  );
}

function Step({ n, title, hint }: { n: number; title: string; hint: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{n}</span>
      <div><h2 className="text-lg font-semibold leading-tight">{title}</h2><p className="text-xs text-muted-foreground">{hint}</p></div>
    </div>
  );
}

function PriceRow({ label, unit, value, onChange, calc, total }: { label: string; unit: string; value: string; onChange: (v: string) => void; calc?: string; total?: number }) {
  return (
    <div className="flex flex-wrap items-center gap-2 py-2">
      <div className="w-48"><div className="font-medium">{label}</div><div className="text-[11px] text-muted-foreground">{unit}</div></div>
      <Input inputMode="decimal" value={value} placeholder="0" onChange={(e) => onChange(e.target.value)} className="h-9 w-28" />
      {calc && <span className="text-xs text-muted-foreground">{calc}</span>}
      {total !== undefined && <span className="ml-auto font-semibold">{money(total)}</span>}
    </div>
  );
}

export default function Gang() {
  const [s, setS] = useState<GangState>(load);
  const [saveId, setSaveId] = useState<string | undefined>();
  const [saves, setSaves] = useState<GangSave[] | null>(null);
  const [preview, setPreview] = useState<ArrayBuffer | null>(null);
  const [autoInit, setAutoInit] = useState<AutoInitial | null>(null);
  const r = useMemo(() => computeGang(s), [s]);
  const [customMachine, setCustomMachine] = useState(() => !!s.machineW && !BUILTIN.some((m) => String(m.w) === s.machineW && String(m.h) === s.machineH));

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(s)); }, [s]);

  const set = (patch: Partial<GangState>) => setS((p) => ({ ...p, ...patch }));
  const setItem = (id: string, patch: Partial<GangItem>) =>
    setS((p) => ({ ...p, items: p.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) }));
  const moveItem = (i: number, d: number) => setS((p) => {
    const items = [...p.items]; const j = i + d;
    if (j < 0 || j >= items.length) return p;
    [items[i], items[j]] = [items[j], items[i]];
    return { ...p, items };
  });

  const setOrient = (id: string, o: Orient) => setS((p) => ({ ...p, alt: 0, items: p.items.map((it) => (it.id === id ? { ...it, orient: o, rotate: o === "auto" } : it)) }));
  const resetOrient = () => setS((p) => ({ ...p, alt: 0, items: p.items.map((it) => ({ ...it, orient: "auto" as Orient, rotate: true })) }));
  // Tap a cell → turn that job 90°. Placement is always recomputed, so cells can never overlap.
  const tapCell = (id: string) => {
    const it = s.items.find((x) => x.id === id);
    const cell = r.layout?.placed.find((p) => p.itemId === id);
    if (!it || !cell) return;
    const sz = itemSize(it);
    const nowTurned = sz.w !== sz.h && Math.abs(cell.w - sz.h) < 0.01 && Math.abs(cell.h - sz.w) < 0.01;
    const o: Orient = nowTurned ? "straight" : "turned";
    const next: GangState = { ...s, alt: 0, items: s.items.map((x) => (x.id === id ? { ...x, orient: o, rotate: false } : x)) };
    const before = r.layout?.placed.length ?? 0;
    const after = computeGang(next).layout?.placed.length ?? 0;
    if (after < before) { toast.error(`ঘোরালে জায়গা হয় না — ${before - after}টা ঘর বাদ পড়বে, তাই ঘোরাইনি।`); return; }
    setS(next);
  };

  const SW = r.press.w, SH = r.press.h;
  const layout = r.layout;
  const blocked = !r.press.fits || !!(layout && layout.missing > 0);
  const bigFree = layout?.free[0];
  const sizesToTry = useMemo(() => {
    const list: { label: string; w: number; h: number }[] = [];
    const seen = new Set<string>();
    for (const row of r.rows) if (row.w > 0 && row.h > 0) {
      const k = `${row.w}x${row.h}`; if (seen.has(k)) continue; seen.add(k);
      list.push({ label: `${row.item.name || "কাজ"} (${fmt(row.w)}×${fmt(row.h)})`, w: row.w, h: row.h });
    }
    for (const a of A_SERIES) { const k = `${a.w}x${a.h}`; if (!seen.has(k)) { seen.add(k); list.push({ label: a.name, w: a.w, h: a.h }); } }
    return list;
  }, [r.rows]);

  const makePdf = async () => (await buildGangPDF(s, r));
  const fileName = `gang-${(s.name || "layout").replace(/\s+/g, "-")}.pdf`;

  const doSave = async (status: "draft" | "final") => {
    try {
      const id = await saveGang({ id: saveId, data: s, grandTotal: r.cost.total, status });
      setSaveId(id);
      toast.success(status === "final" ? "ফাইনাল সেভ হয়েছে" : "ড্রাফট সেভ হয়েছে");
      if (saves) setSaves(await listGang());
    } catch { toast.error("সেভ হয়নি — আবার চেষ্টা করুন"); }
  };
  const download = async () => {
    const d = await makePdf(); d.save(fileName);
    doSave("final");
  };
  const openList = async () => {
    try { setSaves(await listGang()); } catch { toast.error("তালিকা আনা যায়নি"); }
  };

  return (
    <div className="container max-w-[1400px] py-6 pb-28 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">গ্যাং লেআউট</h1>
          <p className="text-sm text-muted-foreground">এক শিটে অনেক কাজ — কী বসলো, কতটা খালি, কী আরো ঢুকবে</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Input placeholder="কাজের নাম" value={s.name} onChange={(e) => set({ name: e.target.value })} className="w-40 h-9" />
          <Input placeholder="কাস্টমার" value={s.customer} onChange={(e) => set({ customer: e.target.value })} className="w-40 h-9" />
          <Button variant="outline" size="sm" onClick={() => { if (confirm("নতুন করে শুরু করবেন?")) { setS(emptyGang()); setSaveId(undefined); } }}>
            <RotateCcw className="h-4 w-4" /> নতুন
          </Button>
        </div>
      </div>

      <AutoGang key={autoInit?.key ?? 0} initial={autoInit} onSaved={() => { if (saves) listGang().then(setSaves).catch(() => {}); }} />

      <details className="rounded-xl border-2 border-border bg-card/40 p-3" open={s.items.some((x) => x.name || x.w || x.size) || undefined}>
      <summary className="cursor-pointer text-lg font-semibold">হাতে সাজানো — নিজে কাজ ও সাইজ দিয়ে এক শিট</summary>
      <div className="space-y-5 mt-4">
      {/* Guide */}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {["কাগজ ও মেশিন", "কাজগুলো লিখুন", "শিটের ছবি", "হিসাব ও দাম"].map((t, i) => (
          <span key={t} className="flex items-center gap-2">
            <span className="rounded-full bg-primary text-primary-foreground h-6 w-6 grid place-items-center text-xs font-bold">{i + 1}</span>
            <span className="font-medium">{t}</span>
            {i < 3 && <span className="text-muted-foreground">→</span>}
          </span>
        ))}
      </div>

      {/* Step 1 */}
      <section className="rounded-xl border-2 border-border bg-card p-4 space-y-4">
        <Step n={1} title="কাগজ ও মেশিন" hint="কোন কাগজে, কোন মেশিনে, কয় রঙে ছাপবেন" />
        <div className="flex flex-wrap gap-6">
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">ফুল শিট (ইঞ্চি)</div>
            <div className="flex items-center gap-1">
              <Input inputMode="decimal" value={s.sheetW} placeholder="23" onChange={(e) => set({ sheetW: e.target.value })} className="h-10 w-20" />
              <span>×</span>
              <Input inputMode="decimal" value={s.sheetH} placeholder="36" onChange={(e) => set({ sheetH: e.target.value })} className="h-10 w-20" />
            </div>
          </div>
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">মেশিন</div>
            <div className="flex flex-wrap gap-1">
              {BUILTIN.map((m) => {
                const on = num(s.machineW ?? "") === m.w && num(s.machineH ?? "") === m.h;
                return <Button key={m.id} size="sm" className="h-10" variant={on ? "default" : "outline"} onClick={() => set({ machineW: String(m.w), machineH: String(m.h) })}>{m.name} <span className="text-[11px] opacity-80">{m.w}×{m.h}</span></Button>;
              })}
              <Button size="sm" className="h-10" variant={customMachine ? "default" : "outline"} onClick={() => setCustomMachine(true)}>নিজের মাপ</Button>
            </div>
            {customMachine && (
              <div className="flex items-center gap-1 pt-1">
                <Input inputMode="decimal" value={s.machineW ?? ""} placeholder="চওড়া" onChange={(e) => set({ machineW: e.target.value })} className="h-9 w-20" />
                <span>×</span>
                <Input inputMode="decimal" value={s.machineH ?? ""} placeholder="লম্বা" onChange={(e) => set({ machineH: e.target.value })} className="h-9 w-20" />
              </div>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-6">
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">ছাপা</div>
            <div className="flex gap-1">
              {(["single", "b2b", "wt"] as const).map((m) => (
                <Button key={m} size="sm" className="h-10" variant={(s.mode ?? "single") === m ? "default" : "outline"} onClick={() => set({ mode: m })}>
                  {m === "single" ? "এক পাশ" : m === "b2b" ? "দুই পাশ (ব্যাক টু ব্যাক)" : "দুই পাশ (ওয়ার্ক অ্যান্ড টার্ন)"}
                </Button>
              ))}
            </div>
          </div>
          <Field label={(s.mode ?? "single") === "single" ? "রং" : "সামনে রং"} value={s.front ?? ""} onChange={(v) => set({ front: v })} placeholder="4" />
          {(s.mode ?? "single") !== "single" && <Field label="পিছনে রং" value={s.back ?? ""} onChange={(v) => set({ back: v })} placeholder={s.front || "4"} />}
        </div>
        {(s.mode ?? "single") !== "single" && r.sides?.evened && <p className="text-xs text-muted-foreground">ওয়ার্ক অ্যান্ড টার্নে ঘর জোড় লাগে — বিজোড় ঘর নিজে এক বাড়িয়ে নিয়েছি।</p>}
        <details className="rounded-lg bg-muted/40 px-3 py-2">
          <summary className="cursor-pointer text-sm text-muted-foreground">আরও সেটিং (গ্রিপার, মার্জিন, গ্যাপ, হাতে রান/প্লেট) — দরকার না হলে খুলবেন না</summary>
          <div className="flex flex-wrap gap-3 mt-3">
            <Field label="গ্রিপার" value={s.gripper} onChange={(v) => set({ gripper: v })} placeholder="0" />
            <Field label="চারপাশে মার্জিন" value={s.margin} onChange={(v) => set({ margin: v })} placeholder="0" />
            <Field label="কাজের মাঝে গ্যাপ" value={s.gap} onChange={(v) => set({ gap: v })} placeholder="0" />
            <Field label="কতবার ছাপা (রান)" value={s.runs} onChange={(v) => set({ runs: v })} placeholder={r.runs ? `অটো ${r.runs}` : "অটো"} w="w-28" />
            <Field label="প্লেট সংখ্যা" value={s.plates} onChange={(v) => set({ plates: v })} placeholder={r.sides?.autoPlates ? `অটো ${r.sides.plates}` : "অটো"} w="w-24" />
            <Field label="প্রতি প্লেট কত হাজার" value={s.printK ?? ""} onChange={(v) => set({ printK: v })} placeholder={`অটো ${r.sides?.blocks ?? 1}`} w="w-32" />
          </div>
        </details>
        {!r.press.fits && <p className="text-sm font-semibold text-destructive">কাগজ মেশিনে ঢুকবে না — মেশিনের মাপ দেখুন।</p>}
        {r.press.fits && r.press.cut && (
          <p className="text-sm bg-accent/15 rounded-md px-3 py-2">ফুল শিট {r.press.parts} ভাগ করে মেশিনে যাবে ({fmt(r.press.w)}×{fmt(r.press.h)}")।</p>
        )}
      </section>

      {/* Step 2 */}
      <section className="rounded-xl border-2 border-border bg-card p-4 space-y-3">
        <Step n={2} title="কাজগুলো লিখুন" hint="নাম, সাইজ (A4 লিখুন বা মাপ দিন), কত পিস লাগবে" />
        <div className="space-y-2">
          {s.items.map((it, i) => {
            const row = r.rows[i];
            const notPlaced = row && layout && row.placed < row.ups;
            const aw = A_SERIES.find((a) => a.name === it.size.trim().toUpperCase());
            return (
              <div key={it.id} className="rounded-lg border-2 border-border p-3">
                <div className="flex flex-wrap items-end gap-3">
                  <span className="mb-3 inline-block h-4 w-4 rounded-sm" style={{ background: GANG_COLORS[i % GANG_COLORS.length] }} />
                  <label className="flex flex-col gap-1 text-xs text-muted-foreground">কাজের নাম
                    <Input value={it.name} placeholder="যেমন লেটারহেড" onChange={(e) => setItem(it.id, { name: e.target.value })} className="h-10 w-44 text-foreground" />
                  </label>
                  <div className="flex flex-col gap-1 text-xs text-muted-foreground">সাইজ
                    <div className="flex items-center gap-1">
                      <Input value={it.size} placeholder="A4" onChange={(e) => setItem(it.id, { size: e.target.value })} className="h-10 w-16 text-foreground" />
                      <span>বা</span>
                      <Input inputMode="decimal" value={aw?.w ?? it.w} placeholder="চওড়া" onChange={(e) => setItem(it.id, { size: "", w: e.target.value, h: String(row?.h ?? it.h) })} className="h-10 w-16 text-foreground" />
                      <span>×</span>
                      <Input inputMode="decimal" value={aw?.h ?? it.h} placeholder="লম্বা" onChange={(e) => setItem(it.id, { size: "", w: String(row?.w ?? it.w), h: e.target.value })} className="h-10 w-16 text-foreground" />
                    </div>
                  </div>
                  <label className="flex flex-col gap-1 text-xs text-muted-foreground">কত পিস
                    <Input inputMode="numeric" value={it.need} placeholder="1000" onChange={(e) => setItem(it.id, { need: e.target.value })} className="h-10 w-24 text-foreground" />
                  </label>
                  {row && row.get > 0 && (
                    <div className="mb-2 text-sm">
                      পাবেন <b>{row.get}</b>{" "}
                      <span className={row.extra < 0 ? "text-destructive font-semibold" : "text-success"}>({row.extra >= 0 ? `+${row.extra}` : row.extra} {row.extra < 0 ? "কম" : "বাড়তি"})</span>
                    </div>
                  )}
                  <div className="ml-auto flex gap-0.5">
                    <Button size="icon" variant="ghost" className="h-9 w-9" title="কপি" onClick={() => setS((p) => { const items = [...p.items]; items.splice(i + 1, 0, { ...it, id: newId() }); return { ...p, items }; })}><Copy className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" className="h-9 w-9 text-destructive" title="মুছুন" onClick={() => setS((p) => ({ ...p, items: p.items.filter((x) => x.id !== it.id) }))}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>
                <details className="mt-2">
                  <summary className="cursor-pointer text-xs text-muted-foreground">বদলান: শিটে কয় ঘর ({row?.ups ?? 0}{row?.autoUps ? " অটো" : ""}) · দিক · ক্রম</summary>
                  <div className="mt-2 flex flex-wrap items-center gap-4 text-xs">
                    <div className="flex items-center gap-1">ঘর
                      <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => setItem(it.id, { ups: String(Math.max(0, (row?.ups ?? 0) - 1)) })}><Minus className="h-3.5 w-3.5" /></Button>
                      <span className={`w-7 text-center font-bold ${row?.autoUps ? "" : "text-primary"}`}>{row?.ups ?? 0}</span>
                      <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => setItem(it.id, { ups: String((row?.ups ?? 0) + 1) })}><Plus className="h-3.5 w-3.5" /></Button>
                      {!row?.autoUps && <button className="underline text-muted-foreground" onClick={() => setItem(it.id, { ups: "" })}>অটো</button>}
                    </div>
                    <div className="flex items-center gap-1">দিক
                      <div className="inline-flex rounded-md border border-border overflow-hidden">
                        {([["auto", "নিজে"], ["straight", "সোজা"], ["turned", "ঘোরানো"]] as [Orient, string][]).map(([o, label]) => (
                          <button key={o} type="button" onClick={() => setOrient(it.id, o)} className={`px-2 py-1 ${orientOf(it) === o ? "bg-primary text-primary-foreground" : "bg-background hover:bg-muted"}`}>{label}</button>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">ক্রম
                      <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => moveItem(i, -1)}><ArrowUp className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => moveItem(i, 1)}><ArrowDown className="h-3.5 w-3.5" /></Button>
                    </div>
                  </div>
                </details>
                {notPlaced && <div className="mt-1 text-xs text-destructive">{row.ups - row.placed}টা ঘর শিটে বসেনি</div>}
                <details className="mt-1"><summary className="cursor-pointer text-xs text-primary">এই কাজের নিজের খরচ (বাইন্ডিং, ল্যামিনেশন…){(it.extras?.length ?? 0) > 0 ? ` · ${it.extras!.length}টা` : ""}</summary><div className="mt-2"><ExtrasEditor extras={it.extras ?? []} pieces={row?.get ?? num(it.need)} onChange={(x) => setItem(it.id, { extras: x })} /></div></details>
              </div>
            );
          })}
        </div>
        <Button variant="outline" onClick={() => set({ items: [...s.items, newItem()] })}><Plus className="h-4 w-4" /> আরেকটা কাজ যোগ করুন</Button>
      </section>

      {/* Step 3 */}
      <section className="rounded-xl border-2 border-border bg-card p-4">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
          <Step n={3} title={`শিটের ছবি${SW > 0 ? ` (${fmt(SW)}×${fmt(SH)}")` : ""}`} hint="কোন কাজ কোথায় বসলো — ঘরে টোকা দিলে ঘুরে যায়" />
          {layout && !blocked && <span className="text-sm">{layout.placed.length} ঘর বসেছে · কাজে লাগে <b>{layout.util.toFixed(0)}%</b> · নষ্ট <b>{(100 - layout.util).toFixed(0)}%</b></span>}
        </div>
        {!r.press.fits ? (
          <div className="rounded-md bg-destructive/10 text-destructive text-sm px-3 py-6 font-medium text-center">কাগজ মেশিনে ঢুকবে না — তাই কোনো ছবি বা হিসাব দেখানো হচ্ছে না। মেশিন বা শিটের মাপ বদলান।</div>
        ) : !layout ? (
          <p className="text-sm text-muted-foreground py-16 text-center">উপরে কাগজের মাপ আর কাজের সাইজ দিলে এখানে ছবি আসবে</p>
        ) : blocked ? (
          <div className="rounded-md bg-destructive/10 text-destructive text-sm px-3 py-6 font-medium text-center">
            {r.mode === "wt"
              ? `ওয়ার্ক অ্যান্ড টার্নে সব ঘর এই টুকরায় ধরছে না — তাই কোনো ছবি বা হিসাব দেখানো হচ্ছে না। ঘর কমান, বড় মেশিন নিন, বা ব্যাক টু ব্যাক বেছে নিন।`
              : `জায়গা নেই — ${layout.missing}টা ঘর বসেনি, তাই কোনো ছবি বা হিসাব দেখানো হচ্ছে না। ঘর কমান, দিক বদলান বা বড় শিট নিন।`}
          </div>
        ) : (
          <>
            {r.backLayout ? (
              <div className="grid gap-3 md:grid-cols-2">
                <div><div className="text-sm font-semibold mb-1">সামনের পাশ</div><GangSheet sheetW={SW} sheetH={SH} gripper={num(s.gripper)} area={r.area} layout={layout} rows={r.rows} turnLine={r.mode === "wt"} onCellClick={tapCell} /></div>
                <div><div className="text-sm font-semibold mb-1">পিছনের পাশ (কাগজ উল্টানোর পর)</div><GangSheet sheetW={SW} sheetH={SH} gripper={num(s.gripper)} area={r.area} layout={r.backLayout} rows={r.rows} turnLine={r.mode === "wt"} /></div>
              </div>
            ) : <div className="max-w-3xl mx-auto"><GangSheet sheetW={SW} sheetH={SH} gripper={num(s.gripper)} area={r.area} layout={layout} rows={r.rows} onCellClick={tapCell} /></div>}
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              {r.mode === "wt" && <span>{r.runs} শিট ছাপুন → পাশ থেকে উল্টে একই প্লেটে আবার ছাপুন → লাল দাগে কাটুন।</span>}
              {r.mode === "b2b" && <span>{r.runs} শিট সামনের প্লেটে ছাপুন → উল্টে পিছনের প্লেটে আবার ছাপুন।</span>}
              <Button size="sm" variant="outline" className="h-7" onClick={resetOrient}><RotateCcw className="h-3.5 w-3.5" /> আগের মতো করে দিন</Button>
            </div>
            {layout.free.filter((f) => f.w * f.h >= 4).length > 0 && (
              <div className="mt-3 rounded-md bg-muted/50 px-3 py-2 text-sm space-y-0.5">
                {layout.free.filter((f) => f.w * f.h >= 4).slice(0, 3).map((f, i) => {
                  const fits = sizesToTry.map((z) => ({ ...z, n: fitCount(f, z.w, z.h, num(s.gap)) })).filter((z) => z.n > 0).slice(0, 3);
                  return <div key={i}>খালি <b>{fmt(f.w)}×{fmt(f.h)}"</b> — {fits.length ? `বসে: ${fits.map((z) => `${z.label} ${z.n}টা`).join(" / ")}` : "কিছু বসে না"}</div>;
                })}
              </div>
            )}
            {r.layouts.length > 1 && (
              <details className="mt-3">
                <summary className="cursor-pointer text-sm font-semibold">অন্যভাবে সাজিয়ে দেখুন ({r.layouts.length}টা)</summary>
                <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {r.layouts.map((L, i) => {
                    const less = L.missing - (r.layouts[0]?.missing ?? 0);
                    return (
                      <button key={i} onClick={() => set({ alt: i })} className={`rounded-lg border-2 p-2 text-left transition ${Math.min(s.alt, r.layouts.length - 1) === i ? "border-primary" : "border-border hover:border-primary/50"}`}>
                        <GangSheet small sheetW={SW} sheetH={SH} gripper={num(s.gripper)} area={r.area} layout={L} rows={r.rows} />
                        <div className="text-xs mt-1 font-semibold">{r.labels[i] ?? `বিকল্প ${i + 1}`}</div>
                        <div className="text-[11px] text-muted-foreground">{L.placed.length} ঘর · {L.util.toFixed(0)}%</div>
                        {less > 0 && <div className="text-[11px] text-destructive font-medium">{less}টা কম বসে</div>}
                      </button>
                    );
                  })}
                </div>
              </details>
            )}
          </>
        )}
      </section>

      {/* Step 4 */}
      {!blocked && r.runs > 0 && (
      <section className="rounded-xl border-2 border-border bg-card p-4 space-y-4">
        <Step n={4} title="হিসাব ও দাম" hint="কাগজ কত লাগবে, কীভাবে কাটবেন, কত ছাপা — আর প্রতিটা কাজের দাম" />
        <ProductionSummary
          instruction={`ফুল শিট ${s.sheetW || 0}×${s.sheetH || 0}" → ${r.press.cutsX}×${r.press.cutsY} = ${r.press.parts} ভাগ → ${fmt(r.press.w)}×${fmt(r.press.h)}" মেশিনে যাবে`}
          stats={[
            { label: "প্রতি ফুল শিটে প্রেস শিট", value: `${r.press.parts} টুকরা` },
            { label: "মেশিনে ছাপার শিট", value: r.runs.toLocaleString("en-US") },
            { label: "মেশিনে মোট চলবে", value: (r.sides?.passes ?? r.runs).toLocaleString("en-US"), sub: r.mode === "single" ? "এক পাশ" : "সামনে + পিছনে" },
            { label: "কিনতে হবে", value: `${r.fullSheets.toLocaleString("en-US")} ফুল শিট`, sub: `${(r.fullSheets / 500).toFixed(2)} রিম${num(s.spare) ? ` (${num(s.spare)} বাড়তি সহ)` : ""}` },
            { label: "মোট প্লেট", value: r.sides?.plates ?? 0 },
            { label: "প্রতি প্লেট ছাপা", value: `${r.sides?.blocks ?? 0} হাজার`, sub: "১০০০-এর কম হলেও পুরো ১০০০" },
          ]}
        />
        {r.cost.shares.length > 0 && (
          <div className="grid gap-3 md:grid-cols-2">
            {r.cost.shares.map((sh) => {
              const idx = s.items.findIndex((x) => x.id === sh.itemId);
              return (
                <div key={sh.itemId} className="rounded-lg border-2 border-border p-3 text-sm">
                  <div className="flex items-center gap-2 font-semibold mb-1">
                    <span className="inline-block h-3 w-3 rounded-sm" style={{ background: GANG_COLORS[Math.max(0, idx) % GANG_COLORS.length] }} />
                    {sh.name} <span className="text-xs font-normal text-muted-foreground">· {sh.pieces} পিস</span>
                  </div>
                  <div className="flex justify-between"><span className="text-muted-foreground">শিটের খরচের ভাগ ({sh.pct.toFixed(0)}%)</span><span>{money(sh.shared)}</span></div>
                  {sh.ownLines.map((l, k) => <div key={k} className="flex justify-between"><span className="text-muted-foreground">{l.label} ({l.note})</span><span>{money(l.amount)}</span></div>)}
                  <div className="mt-1 flex justify-between border-t border-border pt-1 font-semibold"><span>খরচ</span><span>{money(sh.amount)} · <span className="text-primary">{money(sh.perPiece)}/পিস</span></span></div>
                  {r.cost.markup > 0 && <div className="flex justify-between font-semibold"><span>বিক্রি ({r.cost.markup}% লাভ)</span><span>{money(sh.sell)} · <span className="text-primary">{money(sh.sellPerPiece)}/পিস</span></span></div>}
                </div>
              );
            })}
          </div>
        )}

        {/* Price list */}
        <div className="rounded-lg border-2 border-primary/40 bg-primary/5 p-4">
          <h3 className="font-semibold">দামের তালিকা — এখানে যেকোনো দাম বদলান, সব হিসাব সাথে সাথে বদলাবে</h3>
          <div className="mt-3 divide-y divide-border text-sm">
            <PriceRow label="কাগজ" unit="প্রতি ফুল শিট" value={s.paperPrice} onChange={(v) => set({ paperPrice: v })} calc={`${r.fullSheets} শিট`} total={r.cost.paper} />
            <PriceRow label="বাড়তি শিট (নষ্ট/মেকরেডি)" unit="কয়টা" value={s.spare} onChange={(v) => set({ spare: v })} calc="ঐচ্ছিক" />
            <PriceRow label="প্লেট" unit="প্রতি প্লেট" value={s.plateRate} onChange={(v) => set({ plateRate: v })} calc={`${r.sides?.plates ?? 0} প্লেট`} total={r.cost.plate} />
            <PriceRow label="ছাপা" unit="প্রতি রং, প্রতি ১০০০" value={s.printRate} onChange={(v) => set({ printRate: v })} calc={`${r.sides?.plates ?? 0} প্লেট × ${r.sides?.blocks ?? 0} হাজার`} total={r.cost.printing} />
            {s.lines.map((l) => (
              <div key={l.id} className="flex flex-wrap items-center gap-2 py-2">
                <Input placeholder="যেমন কাটিং" value={l.label} onChange={(e) => set({ lines: s.lines.map((x) => (x.id === l.id ? { ...x, label: e.target.value } : x)) })} className="h-9 w-48" />
                <Input inputMode="decimal" placeholder="টাকা" value={l.amount} onChange={(e) => set({ lines: s.lines.map((x) => (x.id === l.id ? { ...x, amount: e.target.value } : x)) })} className="h-9 w-28" />
                <Button size="icon" variant="ghost" className="h-9 w-9 text-destructive" onClick={() => set({ lines: s.lines.filter((x) => x.id !== l.id) })}><Trash2 className="h-4 w-4" /></Button>
                <span className="ml-auto font-semibold">{money(num(l.amount))}</span>
              </div>
            ))}
            <div className="py-2"><Button variant="outline" size="sm" onClick={() => set({ lines: [...s.lines, { id: newId(), label: "", amount: "" }] })}><Plus className="h-4 w-4" /> অন্য খরচ যোগ (সবার জন্য)</Button></div>
            <PriceRow label="লাভ" unit="%" value={s.markup ?? ""} onChange={(v) => set({ markup: v })} calc="সব কাজের উপর" />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            <div className="rounded-lg bg-card p-3"><div className="text-xs text-muted-foreground">মোট খরচ</div><div className="text-xl font-bold">{money(r.cost.total)}</div></div>
            <div className="rounded-lg bg-primary p-3 text-primary-foreground"><div className="text-xs opacity-80">বিক্রি দাম</div><div className="text-xl font-bold">{money(r.cost.markup > 0 ? r.cost.sell : r.cost.total)}</div></div>
            {r.alt && <div className="rounded-lg bg-card p-3 text-xs text-muted-foreground">{r.alt.mode === "wt" ? "ওয়ার্ক অ্যান্ড টার্ন" : "ব্যাক টু ব্যাক"} করলে: {money(r.alt.total)} ({r.alt.total >= r.cost.total ? `${money(r.alt.total - r.cost.total)} বেশি` : `${money(r.cost.total - r.alt.total)} কম`})</div>}
          </div>
        </div>
      </section>
      )}

      {/* Actions */}
      <section className="sticky bottom-2 z-10 flex flex-wrap gap-2 rounded-xl border-2 border-border bg-card/95 p-2 backdrop-blur">
        <Button variant="outline" onClick={() => doSave("draft")}><Save className="h-4 w-4" /> ড্রাফট সেভ</Button>
        <Button variant="outline" disabled={blocked} onClick={() => doSave("final")}><Save className="h-4 w-4" /> ফাইনাল সেভ</Button>
        <Button variant="outline" disabled={blocked} onClick={async () => setPreview((await makePdf()).output("arraybuffer") as ArrayBuffer)}><Eye className="h-4 w-4" /> PDF দেখুন</Button>
        <Button disabled={blocked} onClick={download}><FileDown className="h-4 w-4" /> PDF ডাউনলোড</Button>
        <Button variant="ghost" onClick={openList}><FolderOpen className="h-4 w-4" /> সেভ করা লেআউট</Button>
      </section>

      {saves && (
        <section className="rounded-xl border-2 border-border bg-card p-4">
          <div className="flex justify-between mb-2"><h2 className="font-semibold">সেভ করা লেআউট</h2><button className="text-sm text-muted-foreground" onClick={() => setSaves(null)}>বন্ধ</button></div>
          {saves.length === 0 ? <p className="text-sm text-muted-foreground">এখনো কিছু সেভ হয়নি</p> : (
            <div className="divide-y divide-border">
              {saves.map((sv) => (
                <div key={sv.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <div>
                    <b>{sv.name || "নামহীন"}</b> {sv.customer && <span className="text-muted-foreground">— {sv.customer}</span>}
                    <div className="text-xs text-muted-foreground">{new Date(sv.updatedAt).toLocaleString("en-GB")} · {sv.createdByEmail} · <span className={sv.status === "final" ? "text-primary font-semibold" : ""}>{sv.status === "final" ? "ফাইনাল" : "ড্রাফট"}</span></div>
                  </div>
                  <div className="flex items-center gap-2">
                    <b>{money(sv.grandTotal)}</b>
                    <Button size="sm" variant="outline" onClick={() => {
                      if (isAutoSave(sv.data)) {
                        setAutoInit({ state: sv.data.auto, fixed: sv.data.fixed ?? "", manual: sv.data.manual, id: sv.id, key: Date.now() });
                      } else {
                        setS({ ...emptyGang(), ...sv.data }); setSaveId(sv.id);
                      }
                      window.scrollTo({ top: 0 });
                    }}>খুলুন</Button>
                    <Button size="icon" variant="ghost" className="text-destructive" onClick={async () => { if (!confirm("মুছে ফেলবেন?")) return; try { await deleteGang(sv.id); setSaves(saves.filter((x) => x.id !== sv.id)); } catch { toast.error("মুছা যায়নি"); } }}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      </div>
      </details>

      {preview && <PdfPreview data={preview} fileName={fileName} bn onClose={() => setPreview(null)} onDownload={() => { setPreview(null); download(); }} />}
    </div>
  );
}
