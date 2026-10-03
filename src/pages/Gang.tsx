import { useEffect, useMemo, useState } from "react";
import { Plus, Minus, Trash2, Copy, ArrowUp, ArrowDown, FileDown, Eye, Save, FolderOpen, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import GangSheet from "@/components/gang/GangSheet";
import ExtrasEditor from "@/components/gang/ExtrasEditor";
import { StepBox, StepGuide, PriceRow, PlatePick, ResetButton } from "@/components/press/StepUI";
import ProductionSummary from "@/components/press/ProductionSummary";
import ManualGang from "@/components/gang/ManualGang";
import AutoGang, { type AutoInitial } from "@/components/gang/AutoGang";
import PdfPreview from "@/components/press/PdfPreview";
import { saveMachines, useMachines, type Machine } from "@/lib/magazine/machines";
import PresetSelect from "@/components/press/PresetSelect";
import { usePresetLists, paperSheetPrice } from "@/lib/settings/presets";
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
  const { sizes, papers } = usePresetLists();
  const machines = useMachines();
  const setM = (id: string, p: Partial<Machine>) => saveMachines(machines.map((m) => (m.id === id ? { ...m, ...p } : m)));
  const [selId, setSelId] = useState<string | null>(null);
  const selM = machines.find((m) => m.id === selId) ?? machines.find((m) => num(s.machineW ?? "") > 0 && num(s.machineH ?? "") > 0 && Math.abs(m.w - num(s.machineW ?? "")) < 0.001 && Math.abs(m.h - num(s.machineH ?? "")) < 0.001);

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(s)); }, [s]);

  const set = (patch: Partial<GangState>) => setS((p) => ({ ...p, ...patch }));
  const pickM = (m: Machine) => { setSelId(m.id); set({ machineW: m.w ? String(m.w) : "", machineH: m.h ? String(m.h) : "", plateRate: m.plateRate, printRate: m.printRate }); };
  /** Edit the selected machine: saves to settings and fills this job's boxes. */
  const editSel = (p: Partial<Machine>) => {
    if (!selM) return;
    setM(selM.id, p);
    set({
      ...(p.w !== undefined ? { machineW: p.w ? String(p.w) : "" } : {}),
      ...(p.h !== undefined ? { machineH: p.h ? String(p.h) : "" } : {}),
      ...(p.plateRate !== undefined ? { plateRate: p.plateRate } : {}),
      ...(p.printRate !== undefined ? { printRate: p.printRate } : {}),
    });
  };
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
    for (const a of sizes) { const k = `${a.w}x${a.h}`; if (!seen.has(k)) { seen.add(k); list.push({ label: a.name, w: a.w, h: a.h }); } }
    return list;
  }, [r.rows, sizes]);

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
          <p className="text-sm text-muted-foreground">1 শিটে অনেক কাজ — কী বসলো, কতটা খালি, কী আরো ঢুকবে</p>
        </div>
        <ResetButton keys={[KEY, "gang-auto-v1"]} />
      </div>

      <AutoGang key={autoInit?.key ?? 0} initial={autoInit} onSaved={() => { if (saves) listGang().then(setSaves).catch(() => {}); }} />

      <details className="rounded-xl border-2 border-border bg-card/40 p-3" open={s.items.some((x) => x.name || x.w || x.size) || undefined}>
      <summary className="cursor-pointer text-lg font-semibold">হাতে সাজানো — নিজে কাজ ও সাইজ দিয়ে 1 শিট</summary>
       <div className="space-y-10 mt-6">
       <div className="grid gap-4 rounded-md border-2 border-foreground/35 bg-card p-4 sm:grid-cols-2">
         <label className="flex flex-col gap-1 text-sm font-semibold">কাজের নাম
           <Input placeholder="কাজের নাম" value={s.name} onChange={(e) => set({ name: e.target.value })} className="h-11 w-full" />
         </label>
         <label className="flex flex-col gap-1 text-sm font-semibold">কাস্টমার
           <Input placeholder="কাস্টমার" value={s.customer} onChange={(e) => set({ customer: e.target.value })} className="h-11 w-full" />
         </label>
       </div>
      <ManualGang s={s} setS={setS} />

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
