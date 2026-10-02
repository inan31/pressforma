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

export default function Gang() {
  const [s, setS] = useState<GangState>(load);
  const [saveId, setSaveId] = useState<string | undefined>();
  const [saves, setSaves] = useState<GangSave[] | null>(null);
  const [preview, setPreview] = useState<ArrayBuffer | null>(null);
  const [autoInit, setAutoInit] = useState<AutoInitial | null>(null);
  const r = useMemo(() => computeGang(s), [s]);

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

      <details className="rounded-xl border-2 border-dashed border-border p-3">
      <summary className="cursor-pointer font-semibold">হাতে সাজানো (পুরনো পদ্ধতি — এক শিট, সব নিজে লিখে)</summary>
      <div className="space-y-5 mt-4">
      {/* Sheet */}
      <section className="rounded-xl border-2 border-border bg-card p-4">
        <h2 className="font-semibold mb-3">কাগজ ও মেশিন</h2>
        <div className="flex flex-wrap gap-3">
          <Field label="চওড়া (ইঞ্চি)" value={s.sheetW} onChange={(v) => set({ sheetW: v })} placeholder="23" />
          <Field label="লম্বা (ইঞ্চি)" value={s.sheetH} onChange={(v) => set({ sheetH: v })} placeholder="36" />
          <Field label="মেশিন চওড়া" value={s.machineW ?? ""} onChange={(v) => set({ machineW: v })} placeholder="23" />
          <Field label="মেশিন লম্বা" value={s.machineH ?? ""} onChange={(v) => set({ machineH: v })} placeholder="36" />
          <Field label="গ্রিপার" value={s.gripper} onChange={(v) => set({ gripper: v })} placeholder="0" />
          <Field label="চারপাশে মার্জিন" value={s.margin} onChange={(v) => set({ margin: v })} placeholder="0" />
          <Field label="কাজের মাঝে গ্যাপ" value={s.gap} onChange={(v) => set({ gap: v })} placeholder="0" />
          <Field label="কতবার ছাপা (রান)" value={s.runs} onChange={(v) => set({ runs: v })} placeholder={r.runs ? `অটো ${r.runs}` : "অটো"} w="w-28" />
        </div>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1 text-xs text-muted-foreground">ছাপা
            <div className="flex gap-1">
              {(["single", "b2b", "wt"] as const).map((m) => (
                <Button key={m} size="sm" variant={(s.mode ?? "single") === m ? "default" : "outline"} onClick={() => set({ mode: m })}>
                  {m === "single" ? "এক পাশ" : m === "b2b" ? "ব্যাক টু ব্যাক" : "ওয়ার্ক অ্যান্ড টার্ন"}
                </Button>
              ))}
            </div>
          </div>
          <Field label={(s.mode ?? "single") === "single" ? "রং" : "সামনে রং"} value={s.front ?? ""} onChange={(v) => set({ front: v })} placeholder="4" />
          {(s.mode ?? "single") !== "single" && <Field label="পিছনে রং" value={s.back ?? ""} onChange={(v) => set({ back: v })} placeholder={s.front || "4"} />}
        </div>
        {(s.mode ?? "single") !== "single" && (
          <p className="mt-2 text-xs text-muted-foreground">দুই পাশে কাজগুলো সোজা সারিতে জোড়ায় জোড়ায় বসে, এক কাজের সব ঘর একই দিকে মুখ করা — "নিজে" দিলে সোজা বসে; "ঘোরানো" দিলে ওই কাজের সব ঘর একসাথে ঘুরবে।{r.sides?.evened ? " ওয়ার্ক অ্যান্ড টার্নে ঘর জোড় লাগে — বিজোড় ঘর নিজে এক বাড়িয়ে নিয়েছি।" : ""}</p>
        )}
        {!r.press.fits && <p className="mt-3 text-sm font-semibold text-destructive">কাগজ মেশিনে ঢুকবে না — মেশিনের মাপ দেখুন।</p>}
        {r.press.fits && r.press.cut && (
          <p className="mt-3 text-sm bg-accent/20 rounded-md px-3 py-2">
            কাগজ {r.press.parts} ভাগ করে মেশিনে যাবে ({fmt(r.press.w)}×{fmt(r.press.h)}")। ছাপা {r.runs || 0} বার → কাগজ কিনতে হবে {r.fullSheets} শিট।
          </p>
        )}
      </section>

      {/* Items */}
      <section className="rounded-xl border-2 border-border bg-card p-4">
        <h2 className="font-semibold mb-3">কাজের তালিকা</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[760px]">
            <thead>
              <tr className="text-left text-xs text-muted-foreground border-b border-border">
                <th className="py-2 w-4"></th><th>নাম</th><th>সাইজ (A4 বা মাপ)</th><th>দরকার</th><th className="text-center">ঘর</th>
                <th>পাবেন</th><th>বাড়তি</th><th title="নিজে = সফটওয়্যার বাছবে">দিক</th><th></th>
              </tr>
            </thead>
            <tbody>
              {s.items.map((it, i) => {
                const row = r.rows[i];
                const notPlaced = row && layout && row.placed < row.ups;
                return (
                  <tr key={it.id} className="border-b border-border/60 align-middle">
                    <td><span className="inline-block h-3 w-3 rounded-sm" style={{ background: GANG_COLORS[i % GANG_COLORS.length] }} /></td>
                    <td className="py-2 pr-2"><Input value={it.name} placeholder="যেমন লেটারহেড" onChange={(e) => setItem(it.id, { name: e.target.value })} className="h-9 w-40" /></td>
                    <td className="pr-2">
                      <div className="flex items-center gap-1">
                        <Input value={it.size} placeholder="A4" onChange={(e) => setItem(it.id, { size: e.target.value })} className="h-9 w-14" />
                        <span className="text-muted-foreground text-xs">বা</span>
                        <Input inputMode="decimal" value={A_SERIES.find((a) => a.name === it.size.trim().toUpperCase())?.w ?? it.w} placeholder="চ" onChange={(e) => setItem(it.id, { size: "", w: e.target.value, h: String(row?.h ?? it.h) })} className="h-9 w-14" />
                        <span>×</span>
                        <Input inputMode="decimal" value={A_SERIES.find((a) => a.name === it.size.trim().toUpperCase())?.h ?? it.h} placeholder="ল" onChange={(e) => setItem(it.id, { size: "", w: String(row?.w ?? it.w), h: e.target.value })} className="h-9 w-14" />
                      </div>
                      {row && row.w > 0 && it.size.trim() && <div className="text-[11px] text-muted-foreground mt-0.5">{fmt(row.w)}×{fmt(row.h)}"</div>}
                    </td>
                    <td className="pr-2"><Input inputMode="numeric" value={it.need} placeholder="500" onChange={(e) => setItem(it.id, { need: e.target.value })} className="h-9 w-20" /></td>
                    <td className="pr-2">
                      <div className="flex items-center justify-center gap-1">
                        <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => setItem(it.id, { ups: String(Math.max(0, (row?.ups ?? 0) - 1)) })}><Minus className="h-3.5 w-3.5" /></Button>
                        <span className={`w-7 text-center font-bold ${row?.autoUps ? "" : "text-primary"}`}>{row?.ups ?? 0}</span>
                        <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => setItem(it.id, { ups: String((row?.ups ?? 0) + 1) })}><Plus className="h-3.5 w-3.5" /></Button>
                        {!row?.autoUps && <button className="text-[11px] text-muted-foreground underline ml-1" onClick={() => setItem(it.id, { ups: "" })}>অটো</button>}
                      </div>
                      {notPlaced && <div className="text-[11px] text-destructive text-center">{row.ups - row.placed}টা বসেনি</div>}
                    </td>
                    <td className="font-semibold">{row?.get || 0}</td>
                    <td className={row && row.extra < 0 ? "text-destructive font-semibold" : "text-muted-foreground"}>{row ? (row.extra > 0 ? `+${row.extra}` : row.extra) : 0}</td>
                    <td>
                      <div className="inline-flex rounded-md border border-border overflow-hidden text-[11px]">
                        {([["auto", "নিজে"], ["straight", "সোজা"], ["turned", "ঘোরানো"]] as [Orient, string][]).map(([o, label]) => (
                          <button key={o} type="button" onClick={() => setOrient(it.id, o)} className={`px-2 py-1 ${orientOf(it) === o ? "bg-primary text-primary-foreground" : "bg-background hover:bg-muted"}`}>{label}</button>
                        ))}
                      </div>
                    </td>
                    <td>
                      <div className="flex gap-0.5">
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => moveItem(i, -1)}><ArrowUp className="h-3.5 w-3.5" /></Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => moveItem(i, 1)}><ArrowDown className="h-3.5 w-3.5" /></Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setS((p) => { const items = [...p.items]; items.splice(i + 1, 0, { ...it, id: newId() }); return { ...p, items }; })}><Copy className="h-3.5 w-3.5" /></Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => setS((p) => ({ ...p, items: p.items.filter((x) => x.id !== it.id) }))}><Trash2 className="h-3.5 w-3.5" /></Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Button variant="outline" size="sm" className="mt-3" onClick={() => set({ items: [...s.items, newItem()] })}><Plus className="h-4 w-4" /> কাজ যোগ</Button>
      </section>

      {/* Layout */}
      <section className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="rounded-xl border-2 border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="font-semibold">শিটের ছবি {SW > 0 && `(${fmt(SW)}×${fmt(SH)}")`}</h2>
            {layout && <span className="text-sm">ব্যবহার <b>{layout.util.toFixed(0)}%</b> · নষ্ট <b>{(100 - layout.util).toFixed(0)}%</b></span>}
          </div>
          {!r.press.fits ? (
            <div className="rounded-md bg-destructive/10 text-destructive text-sm px-3 py-6 font-medium text-center">কাগজ মেশিনে ঢুকবে না — তাই কোনো ছবি বা হিসাব দেখানো হচ্ছে না। মেশিন বা শিটের মাপ বদলান।</div>
          ) : !layout ? (
            <p className="text-sm text-muted-foreground py-16 text-center">শিটের মাপ আর কাজের সাইজ/সংখ্যা দিলে এখানে ছবি আসবে</p>
          ) : blocked ? (
            <div className="rounded-md bg-destructive/10 text-destructive text-sm px-3 py-6 font-medium text-center">
              {r.mode === "wt"
                ? `ওয়ার্ক অ্যান্ড টার্নে সব ঘর এই টুকরায় ধরছে না — তাই কোনো ছবি বা হিসাব দেখানো হচ্ছে না। ঘর কমান, বড় মেশিন/টুকরা নিন, বা ব্যাক টু ব্যাক বেছে নিন।`
                : `জায়গা নেই — ${layout.missing}টা ঘর বসেনি, তাই কোনো ছবি বা হিসাব দেখানো হচ্ছে না। ঘর কমান, সাইজ/দিক বদলান বা বড় শিট নিন।`}
            </div>
          ) : (
            <>
              {layout.missing > 0 && (
                <div className="mb-3 rounded-md bg-destructive/10 text-destructive text-sm px-3 py-2 font-medium">
                  {r.mode === "wt"
                    ? `ওয়ার্ক অ্যান্ড টার্নে শিটের অর্ধেকে সামনে, অর্ধেকে পিছন বসে — তাই সব কাজ মিলে ${r.rows.reduce((a, x) => a + (x.ups || 0), 0)}টা ঘর এই টুকরায় ধরছে না। ঘর কমান, বড় মেশিন/টুকরা নিন, বা ব্যাক টু ব্যাক বেছে নিন।`
                    : `জায়গা নেই — ${layout.missing}টা ঘর বসেনি। কোনো ঘর কমান বা রান বাড়ান।`}
                </div>
              )}
              {r.backLayout ? (
                <div className="grid gap-3 md:grid-cols-2">
                  <div><div className="text-sm font-semibold mb-1">সামনের পাশ</div><GangSheet sheetW={SW} sheetH={SH} gripper={num(s.gripper)} area={r.area} layout={layout} rows={r.rows} turnLine={r.mode === "wt"} onCellClick={tapCell} /></div>
                  <div><div className="text-sm font-semibold mb-1">পিছনের পাশ (কাগজ উল্টানোর পর)</div><GangSheet sheetW={SW} sheetH={SH} gripper={num(s.gripper)} area={r.area} layout={r.backLayout} rows={r.rows} turnLine={r.mode === "wt"} /></div>
                </div>
              ) : <GangSheet sheetW={SW} sheetH={SH} gripper={num(s.gripper)} area={r.area} layout={layout} rows={r.rows} onCellClick={tapCell} />}
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span>ছবির কোনো ঘরে টোকা দিলে ওই কাজটা ৯০° ঘুরে যাবে। ক্রম বদলাতে তালিকার ↑ ↓ চাপুন।</span>
                <Button size="sm" variant="outline" className="h-7" onClick={resetOrient}><RotateCcw className="h-3.5 w-3.5" /> আগের মতো করে দিন</Button>
              </div>
              {r.mode === "wt" && <p className="mt-2 text-xs">কিভাবে: {r.runs} শিট ছাপুন → কাগজ পাশ থেকে উল্টে (গ্রিপার একই দিকে) একই প্লেটে আবার ছাপুন → লাল দাগে কাটুন। প্রতি ঘরের সামনে A, পিছনে B পড়বে।</p>}
              {r.mode === "b2b" && <p className="mt-2 text-xs">কিভাবে: {r.runs} শিট সামনের প্লেটে ছাপুন → কাগজ উল্টে পিছনের প্লেট লাগিয়ে আবার ছাপুন। প্রতিটা কাজের পিঠে ঠিক তার পিছন পড়বে।</p>}
            </>
          )}
          {layout && !blocked && (
            <div className="mt-4">
              <div className="text-sm font-semibold mb-2">ঘুরিয়ে দেখুন — পছন্দেরটায় টোকা দিন</div>
              {r.layouts.length <= 1 ? (
                <p className="text-xs text-muted-foreground">এই মাপে এটাই সবচেয়ে ভালো — অন্যভাবে সাজালে কম বসে।</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {r.layouts.map((L, i) => {
                    const less = L.missing - (r.layouts[0]?.missing ?? 0);
                    const f = L.free[0];
                    return (
                      <button key={i} onClick={() => set({ alt: i })} className={`rounded-lg border-2 p-2 text-left transition ${Math.min(s.alt, r.layouts.length - 1) === i ? "border-primary" : "border-border hover:border-primary/50"}`}>
                        <GangSheet small sheetW={SW} sheetH={SH} gripper={num(s.gripper)} area={r.area} layout={L} rows={r.rows} />
                        <div className="text-xs mt-1 font-semibold">{r.labels[i] ?? `বিকল্প ${i + 1}`}</div>
                        <div className="text-[11px] text-muted-foreground">{L.placed.length} ঘর · {L.util.toFixed(0)}% কাজে লাগে{f ? ` · খালি ${fmt(f.w)}×${fmt(f.h)}` : ""}</div>
                        {less > 0 && <div className="text-[11px] text-destructive font-medium">{less}টা কম বসে</div>}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {!blocked && <div className="space-y-4">
          <div className="rounded-xl border-2 border-border bg-card p-4">
            <h2 className="font-semibold mb-2">ফলাফল</h2>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-lg bg-muted p-2"><div className="text-xs text-muted-foreground">কতবার ছাপা</div><div className="text-xl font-bold">{r.runs}</div></div>
              <div className="rounded-lg bg-muted p-2"><div className="text-xs text-muted-foreground">শিটে বসেছে</div><div className="text-xl font-bold">{layout?.placed.length ?? 0} ঘর</div></div>
            </div>
            {r.sides && (
              <ul className="mt-3 space-y-0.5 text-sm">
                <li>• পদ্ধতি: <b>{r.mode === "wt" ? "ওয়ার্ক অ্যান্ড টার্ন" : r.mode === "b2b" ? "ব্যাক টু ব্যাক" : "এক পাশ"}</b></li>
                <li>• প্লেট: <b>{r.sides.plates}</b> টা{r.sides.autoPlates ? "" : " (নিজে লেখা)"}</li>
                <li>• প্রতি প্লেট ছাপে: {r.sides.perPlate} বার → <b>{r.sides.blocks} হাজার</b> ধরা হবে{r.sides.autoPrint ? " (১০০০-এর কম হলেও পুরো ১০০০)" : " (নিজে লেখা)"}</li>
                {r.mode !== "single" && <li>• মেশিনে চলবে: {r.sides.passes} বার (দুই পাশ)</li>}
                <li>• ছাপা: {r.sides.plates} প্লেট × {r.sides.blocks} হাজার × ৳{s.printRate || 0} = <b>{money(r.cost.printing)}</b></li>
                {r.alt && <li className="text-muted-foreground">{r.alt.mode === "wt" ? "ওয়ার্ক অ্যান্ড টার্ন" : "ব্যাক টু ব্যাক"} করলে: {r.alt.plates} প্লেট, {money(r.alt.total)} ({r.alt.total >= r.cost.total ? `${money(r.alt.total - r.cost.total)} বেশি` : `${money(r.cost.total - r.alt.total)} কম`})</li>}
              </ul>
            )}
          </div>
          <div className="rounded-xl border-2 border-border bg-card p-4">
            <h2 className="font-semibold mb-2">খালি জায়গা</h2>
            {!layout || layout.free.length === 0 ? (
              <p className="text-sm text-muted-foreground">কোনো খালি জায়গা নেই</p>
            ) : (
              <div className="space-y-3">
                {layout.free.filter((f) => f.w * f.h >= 4).slice(0, 4).map((f, i) => {
                  const fits = sizesToTry.map((z) => ({ ...z, n: fitCount(f, z.w, z.h, num(s.gap)) })).filter((z) => z.n > 0).slice(0, 5);
                  return (
                    <div key={i} className="text-sm border-b border-border/60 pb-2 last:border-0">
                      <div className="font-semibold">{fmt(f.w)} × {fmt(f.h)}"</div>
                      {fits.length ? (
                        <div className="text-muted-foreground">বসে: {fits.map((z) => `${z.label} ${z.n}টা`).join(" / ")}</div>
                      ) : <div className="text-muted-foreground">কিছু বসে না</div>}
                    </div>
                  );
                })}
                {bigFree && bigFree.w * bigFree.h < 4 && <p className="text-sm text-muted-foreground">শুধু সরু ফাঁকা অংশ আছে</p>}
              </div>
            )}
          </div>
        </div>}
      </section>

      {/* Cost */}
      {!blocked && (<>
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border-2 border-border bg-card p-4">
          <h2 className="font-semibold mb-1">১. শিটের খরচ (সবার মিলিত)</h2>
          <p className="text-xs text-muted-foreground mb-3">কাগজ, প্লেট, ছাপা — সব কাজ জায়গা অনুযায়ী ভাগ করে নেবে।</p>
          <div className="flex flex-wrap gap-3">
            <Field label="ফুল শিটের দাম" value={s.paperPrice} onChange={(v) => set({ paperPrice: v })} w="w-24" />
            <Field label="মেকরেডি/নষ্টের অতিরিক্ত ফুল শিট (ঐচ্ছিক)" value={s.spare} onChange={(v) => set({ spare: v })} placeholder="0" w="w-40" />
            <Field label="প্লেট সংখ্যা (= রং)" value={s.plates} onChange={(v) => set({ plates: v })} placeholder={r.sides?.autoPlates ? `অটো ${r.sides.plates}` : "রং দিন"} />
            <Field label="প্লেট রেট (প্রতি প্লেট)" value={s.plateRate} onChange={(v) => set({ plateRate: v })} w="w-28" />
            <Field label="ছাপার রেট (প্রতি রং, প্রতি ১০০০)" value={s.printRate} onChange={(v) => set({ printRate: v })} w="w-40" />
            <Field label="প্রতি প্লেট কত হাজার" value={s.printK ?? ""} onChange={(v) => set({ printK: v })} placeholder={`অটো ${r.sides?.blocks ?? 1}`} w="w-32" />
          </div>
          {r.press.fits && r.runs > 0 && (
            <ProductionSummary
              className="mt-4"
              instruction={`ফুল শিট ${s.sheetW || 0}×${s.sheetH || 0}\" → ${r.press.cutsX}×${r.press.cutsY} = ${r.press.parts} ভাগ → ${fmt(r.press.w)}×${fmt(r.press.h)}\" মেশিনে যাবে`}
              stats={[
                { label: "প্রতি ফুল শিটে প্রেস শিট", value: `${r.press.parts} টুকরা` },
                { label: "মেশিনে ছাপার শিট", value: r.runs.toLocaleString("en-US") },
                { label: "মেশিনে মোট চলবে", value: (r.sides?.passes ?? r.runs).toLocaleString("en-US"), sub: r.mode === "single" ? "এক পাশ" : "সামনে + পিছনে" },
                { label: "প্রয়োজনীয় ফুল শিট", value: r.requiredFullSheets.toLocaleString("en-US") },
                { label: "অতিরিক্ত ফুল শিট", value: num(s.spare).toLocaleString("en-US"), sub: "মেকরেডি/নষ্ট" },
                { label: "কিনতে হবে মোট", value: `${r.fullSheets.toLocaleString("en-US")} শিট`, sub: `${(r.fullSheets / 500).toFixed(2)} রিম` },
                { label: "মোট প্লেট", value: r.sides?.plates ?? 0 },
                { label: "প্রতি প্লেট ছাপা", value: `${r.sides?.blocks ?? 0} হাজার`, sub: "১০০০-এর কম হলেও পুরো ১০০০" },
              ]}
              summary={`${r.press.parts} ভাগ · ${r.runs.toLocaleString("en-US")} প্রেস শিট · ${r.requiredFullSheets.toLocaleString("en-US")} দরকার + ${num(s.spare).toLocaleString("en-US")} অতিরিক্ত = ${r.fullSheets.toLocaleString("en-US")} ফুল শিট`}
            />
          )}
          <div className="mt-3 space-y-2">
            {s.lines.map((l) => (
              <div key={l.id} className="flex gap-2">
                <Input placeholder="যেমন কাটিং (সবার)" value={l.label} onChange={(e) => set({ lines: s.lines.map((x) => (x.id === l.id ? { ...x, label: e.target.value } : x)) })} className="h-9 w-56" />
                <Input inputMode="decimal" placeholder="টাকা" value={l.amount} onChange={(e) => set({ lines: s.lines.map((x) => (x.id === l.id ? { ...x, amount: e.target.value } : x)) })} className="h-9 w-28" />
                <Button size="icon" variant="ghost" className="h-9 w-9 text-destructive" onClick={() => set({ lines: s.lines.filter((x) => x.id !== l.id) })}><Trash2 className="h-4 w-4" /></Button>
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={() => set({ lines: [...s.lines, { id: newId(), label: "", amount: "" }] })}><Plus className="h-4 w-4" /> সবার জন্য একসাথের খরচ</Button>
          </div>
          <div className="mt-4 text-sm space-y-1">
            <div className="flex justify-between"><span>কাগজ ({r.fullSheets} শিট × {s.paperPrice || 0})</span><b>{money(r.cost.paper)}</b></div>
            <div className="flex justify-between"><span>প্লেট ({r.sides?.plates ?? 0} × ৳{s.plateRate || 0})</span><b>{money(r.cost.plate)}</b></div>
            <div className="flex justify-between"><span>ছাপা ({r.sides?.plates ?? 0} প্লেট × {r.sides?.blocks ?? 0} হাজার × ৳{s.printRate || 0})</span><b>{money(r.cost.printing)}</b></div>
            {r.cost.others > 0 && <div className="flex justify-between"><span>একসাথের খরচ</span><b>{money(r.cost.others)}</b></div>}
            <div className="flex justify-between border-t border-border pt-1 font-semibold"><span>শিটের মোট</span><span>{money(r.cost.shared)}</span></div>
          </div>
        </div>

        <div className="rounded-xl border-2 border-border bg-card p-4">
          <div className="flex flex-wrap items-end justify-between gap-2 mb-3">
            <div>
              <h2 className="font-semibold">২. প্রতিটা প্রোডাক্টের আলাদা খরচ ও দাম</h2>
              <p className="text-xs text-muted-foreground">প্রতিটা প্রোডাক্টের ঘরে "খরচ যোগ" চেপে তার নিজের খরচ (বাইন্ডিং, ল্যামিনেশন, ডাই...) লিখুন।</p>
            </div>
            <Field label="লাভ %" value={s.markup ?? ""} onChange={(v) => set({ markup: v })} placeholder="0" />
          </div>
          {r.cost.shares.length === 0 ? (
            <p className="text-sm text-muted-foreground">কাজ যোগ করলে এখানে দাম আসবে।</p>
          ) : (
            <div className="space-y-3">
              {r.cost.shares.map((sh) => {
                const idx = s.items.findIndex((x) => x.id === sh.itemId);
                const item = s.items[idx];
                return (
                  <div key={sh.itemId} className="rounded-lg border-2 border-border p-3 text-sm">
                    <div className="flex items-center gap-2 font-semibold mb-2">
                      <span className="inline-block h-3 w-3 rounded-sm" style={{ background: GANG_COLORS[Math.max(0, idx) % GANG_COLORS.length] }} />
                      {sh.name} <span className="text-xs font-normal text-muted-foreground">· {sh.pieces} পিস</span>
                    </div>
                     {item && <div className="mb-3 border-t border-border pt-3"><ExtrasEditor extras={item.extras ?? []} pieces={sh.pieces} onChange={(x) => setItem(item.id, { extras: x })} /></div>}
                    <div className="flex justify-between"><span className="text-muted-foreground">শিটের খরচের ভাগ ({sh.pct.toFixed(0)}%)</span><span>{money(sh.shared)}</span></div>
                    {sh.ownLines.map((l, k) => (
                      <div key={k} className="flex justify-between"><span className="text-muted-foreground">{l.label} ({l.note})</span><span>{money(l.amount)}</span></div>
                    ))}
                    <div className="mt-1 flex justify-between border-t border-border pt-1 font-semibold"><span>খরচ</span><span>{money(sh.amount)} · <span className="text-primary">{money(sh.perPiece)}/পিস</span></span></div>
                    {r.cost.markup > 0 && <div className="flex justify-between font-semibold"><span>বিক্রি ({r.cost.markup}% লাভ)</span><span>{money(sh.sell)} · <span className="text-primary">{money(sh.sellPerPiece)}/পিস</span></span></div>}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {r.cost.shares.length > 0 && (
        <section className="rounded-xl border-2 border-border bg-card p-4 overflow-x-auto">
          <h2 className="font-semibold mb-2">সারাংশ</h2>
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-muted-foreground border-b border-border">
              <th className="py-1">প্রোডাক্ট</th><th>পিস</th><th>খরচ</th><th>প্রতি পিস</th>{r.cost.markup > 0 && <><th>বিক্রি</th><th>বিক্রি/পিস</th></>}
            </tr></thead>
            <tbody>
              {r.cost.shares.map((sh) => (
                <tr key={sh.itemId} className="border-b border-border/60">
                  <td className="py-1">{sh.name}</td><td>{sh.pieces}</td><td>{money(sh.amount)}</td><td>{money(sh.perPiece)}</td>
                  {r.cost.markup > 0 && <><td>{money(sh.sell)}</td><td>{money(sh.sellPerPiece)}</td></>}
                </tr>
              ))}
              <tr className="font-bold bg-primary text-primary-foreground">
                <td className="py-1.5 px-1">মোট</td><td></td><td>{money(r.cost.total)}</td><td></td>
                {r.cost.markup > 0 && <><td>{money(r.cost.sell)}</td><td></td></>}
              </tr>
            </tbody>
          </table>
        </section>
      )}
      </>)}

      {/* Actions */}
      <section className="flex flex-wrap gap-2">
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
