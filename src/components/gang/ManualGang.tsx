import { isSamePlateMode, modeLabel, modeShort, type PrintMode } from "@/lib/press/sides";
import PaperMachineBox from "@/components/press/PaperMachineBox";
import PressExtrasRow from "@/components/press/PressExtrasRow";
import JobPriceList from "@/components/gang/JobPriceList";
import OwnCutBox from "@/components/press/OwnCutBox";
import CostLinesEditor from "@/components/press/CostLinesEditor";
import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Minus, Trash2, Copy, ArrowUp, ArrowDown, FileDown, Eye, Save, FolderOpen, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import GangSheet from "@/components/gang/GangSheet";
import LayoutTip from "@/components/press/LayoutTip";
import ExtrasEditor from "@/components/gang/ExtrasEditor";
import { StepBox, StepGuide, PriceRow, PlatePick, ProductLegendCard, ResetButton } from "@/components/press/StepUI";
import ProductionSummary, { passText } from "@/components/press/ProductionSummary";
import { useI18n } from "@/lib/i18n";
import UnitInput from "@/components/UnitInput";
import { useUnit } from "@/lib/useUnit";
import { formatIn, UNIT_LABEL_SHORT } from "@/lib/units";
import { trimOffText, trimPaperNote } from "@/lib/magazine/forma";
import { saveMachines, useMachines, type Machine } from "@/lib/magazine/machines";
import PresetSelect from "@/components/press/PresetSelect";
import { usePresetLists, paperSheetPrice } from "@/lib/settings/presets";
import {
  computeGang, emptyGang, newItem, newId, num, fmt, fitCount, GANG_COLORS, itemSize, orientOf, type GangState, type GangItem, type Orient,
} from "@/lib/gang/compute";
import { toast } from "sonner";

const money = (n: number) => `৳${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

function Field({ label, value, onChange, placeholder, w = "w-20" }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; w?: string }) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
      {label}
      <Input inputMode="decimal" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={`${w} h-9 text-sm text-foreground`} />
    </label>
  );
}

type Props = { s: GangState; setS: React.Dispatch<React.SetStateAction<GangState>> };

/** Manual gang steps (machine → jobs → sheet → price). Shared by the Gang page and Job's "many jobs on one sheet" part. */
export default function ManualGang({ s, setS }: Props) {
  const lastBothMode = useRef<PrintMode>("b2b");
  if ((s.mode ?? "single") !== "single") lastBothMode.current = s.mode ?? "b2b";
  const { unit } = useUnit();
  const u = UNIT_LABEL_SHORT[unit];
  const bn = useI18n().lang === "bn";
   const r = useMemo(() => computeGang(s), [s]);
  const { sizes, papers } = usePresetLists();
  const machines = useMachines();
  const setM = (id: string, p: Partial<Machine>) => saveMachines(machines.map((m) => (m.id === id ? { ...m, ...p } : m)));
  const [selId, setSelId] = useState<string | null>(null);
  const selM = machines.find((m) => m.id === selId) ?? machines.find((m) => num(s.machineW ?? "") > 0 && num(s.machineH ?? "") > 0 && Math.abs(m.w - num(s.machineW ?? "")) < 0.001 && Math.abs(m.h - num(s.machineH ?? "")) < 0.001);


  const set = (patch: Partial<GangState>) => setS((p) => ({ ...p, ...patch }));
  const pickM = (m: Machine) => { setSelId(m.id); set({ machineW: m.w ? String(m.w) : "", machineH: m.h ? String(m.h) : "", minW: m.minW ? String(m.minW) : "", minH: m.minH ? String(m.minH) : "", plateRate: m.plateRate, printRate: m.printRate }); };
  /** Edit the selected machine: saves to settings and fills this job's boxes. */
  const editSel = (p: Partial<Machine>) => {
    if (!selM) return;
    setM(selM.id, p);
    set({
      ...(p.w !== undefined ? { machineW: p.w ? String(p.w) : "" } : {}),
      ...(p.h !== undefined ? { machineH: p.h ? String(p.h) : "" } : {}),
      ...(p.minW !== undefined ? { minW: p.minW ? String(p.minW) : "" } : {}),
      ...(p.minH !== undefined ? { minH: p.minH ? String(p.minH) : "" } : {}),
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

  return (<>
      {/* Guide */}
       <div className="mb-14"><StepGuide steps={["কাগজ ও মেশিন", "কাজগুলো লিখুন", "শিটের ছবি", "হিসাব ও দাম"]} /></div>

      {/* Step 1 */}
      <StepBox n={1} title="কাগজ ও মেশিন" hint="কোন কাগজে, কোন মেশিনে, কয় রঙে ছাপবেন">
        <PaperMachineBox sheetW={s.sheetW} sheetH={s.sheetH} sheetPrice={s.paperPrice}
          onSheet={(p) => set({ ...(p.sheetW !== undefined ? { sheetW: p.sheetW } : {}), ...(p.sheetH !== undefined ? { sheetH: p.sheetH } : {}), ...(p.sheetPrice !== undefined ? { paperPrice: p.sheetPrice } : {}) })}
          noRate={selM && !(num(selM.plateRate) > 0 && num(selM.printRate) > 0) ? [selM.id] : []}
          single={{ selectedId: selM?.id ?? null, onSelect: pickM, onEdit: pickM }}>
          <PressExtrasRow spare={s.spare} gripper={s.gripper} margin={s.margin} gap={s.gap} onChange={(p) => set(p as Partial<GangState>)} />
        </PaperMachineBox>
        {selM && !(num(selM.plateRate) > 0 && num(selM.printRate) > 0) && (
          <p className="rounded-md border-2 border-destructive/50 bg-destructive/5 px-3 py-2 text-sm text-destructive"><b>{selM.name || "এই মেশিন"}</b>-এর প্লেট/ছাপার রেট দিন।</p>
        )}
        <div className="flex flex-wrap items-end gap-x-10 gap-y-5 border-t border-border pt-5">
          <div className="space-y-2">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>ছাপা</span>
                {(s.mode ?? "single") === "single" && (
                  <LayoutTip
                    anchor="two-sided"
                    en="Sheetwise uses separate front/back plates. Work-and-Turn flips side-to-side (same gripper). Work-and-Tumble (2-Gripper) flips top-to-bottom and deducts gripper from both edges."
                    bn="Sheetwise = আলাদা প্লেট। Work-and-Turn = ১ প্লেট, বাম-ডানে উল্টানো। Work-and-Tumble (2-Gripper) = ১ প্লেট, উপর-নিচে উল্টানো ও দুই দিকে গ্রিপার।"
                  />
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" className="h-10" variant={(s.mode ?? "single") === "single" ? "default" : "outline"} onClick={() => set({ mode: "single" })}>
                  একপাশ ছাপা
                </Button>
                <Button size="sm" className="h-10" variant={(s.mode ?? "single") !== "single" ? "default" : "outline"} onClick={() => { if ((s.mode ?? "single") === "single") set({ mode: lastBothMode.current }); }}>
                  দুইপাশ ছাপা
                </Button>
              </div>
            </div>
            {(s.mode ?? "single") !== "single" && (
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>দুইপাশ ছাপার পদ্ধতি</span>
                  <LayoutTip
                    anchor="two-sided"
                    en="Sheetwise uses separate front/back plates. Work-and-Turn flips side-to-side (same gripper). Work-and-Tumble (2-Gripper) flips top-to-bottom and deducts gripper from both edges."
                    bn="Sheetwise = আলাদা প্লেট। Work-and-Turn = ১ প্লেট, বাম-ডানে উল্টানো। Work-and-Tumble (2-Gripper) = ১ প্লেট, উপর-নিচে উল্টানো ও দুই দিকে গ্রিপার।"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  {(["b2b", "wt", "wtumble"] as PrintMode[]).map((m) => (
                    <Button key={m} size="sm" className="h-10 max-w-full whitespace-normal" variant={(s.mode ?? "single") === m ? "default" : "outline"} onClick={() => set({ mode: m })}>
                      {modeShort(m, true)}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <Field label={(s.mode ?? "single") === "single" ? "রং" : "সামনে রং"} value={s.front ?? ""} onChange={(v) => set({ front: v })} />
          {(s.mode ?? "single") !== "single" && <Field label="পিছনে রং" value={s.back ?? ""} onChange={(v) => set({ back: v })} />}
        </div>
        {(s.mode ?? "single") !== "single" && (
          <label className="flex w-fit cursor-pointer items-center gap-2 text-sm">
            <Checkbox checked={!!s.sharedBack} onCheckedChange={(v) => set({ sharedBack: v === true })} />
            সব কাজের পেছনে একই ছাপা? (টিক দিলে পেছনের প্লেট একটাই লাগবে)
          </label>
        )}
        {(s.mode ?? "single") !== "single" && r.sides?.evened && !s.sharedBack && <p className="text-xs text-muted-foreground">এক প্লেটে দুই পাশ ছাপায় (Work-and-Turn / Work-and-Tumble) ঘর জোড় লাগে — বিজোড় ঘর নিজে 1 বাড়িয়ে নিয়েছি।</p>}
        {!r.press.fits && <p className="text-sm font-semibold text-destructive">কাগজ মেশিনে ঢুকবে না — মেশিনের মাপ দেখুন।</p>}
        {r.press.fits && r.press.cut && (
          <p className="text-sm bg-accent/15 rounded-md px-3 py-2">ফুল শিট {r.press.parts} ভাগ করে মেশিনে যাবে ({formatIn(r.press.w, unit)}×{formatIn(r.press.h, unit)} {u})।</p>
        )}
        {(r.cutChoices?.length ?? 0) > 1 && !(s.cutW || s.cutH) && (
          <details>
            <summary className="cursor-pointer text-sm font-semibold">অন্যভাবে কাটলে দেখুন ({r.cutChoices!.length}টা)</summary>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {r.cutChoices!.map((c, idx) => {
                const on = `${r.press.w}x${r.press.h}` === c.key;
                return (
                  <button key={c.key} type="button" onClick={() => set({ cutKey: idx === 0 ? undefined : c.key })}
                    className={`rounded-md border px-2.5 py-1.5 text-left text-xs leading-tight ${on ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted"}`}>
                    <span className="font-semibold">{c.parts} ভাগ · {formatIn(c.w, unit)}×{formatIn(c.h, unit)} {u}</span>
                    {idx === 0 && <span className="ml-1 rounded bg-primary/15 px-1 text-[10px] font-bold text-primary">সেরা</span>}
                    <span className="block text-[11px] text-muted-foreground">{c.full} ফুল শিট · ৳{Math.round(c.paper).toLocaleString("en-US")}</span>
                  </button>
                );
              })}
            </div>
          </details>
        )}
      </StepBox>

      {/* Step 2 */}
       <StepBox n={2} title="কাজগুলো লিখুন" hint="নাম, প্রচলিত মাপ বা নিজের মাপ, কত পিস লাগবে">
         <div className="space-y-5">
          {s.items.map((it, i) => {
            const row = r.rows[i];
            const notPlaced = row && layout && row.placed < row.ups;
            const upStep = isSamePlateMode(s.mode ?? "single") && !s.sharedBack ? 2 : 1;
            const awByName = it.size.trim() ? sizes.find((a) => a.name.toUpperCase() === it.size.trim().toUpperCase()) : undefined;
             const oldSize = it.size.match(/([\d.]+)\s*[x×*]\s*([\d.]+)/i);
             const sizeW = String(awByName?.w ?? oldSize?.[1] ?? it.w);
             const sizeH = String(awByName?.h ?? oldSize?.[2] ?? it.h);
             const sw = num(sizeW), sh = num(sizeH);
             const aw = awByName ?? (sw > 0 && sh > 0 ? sizes.find((a) => Math.abs(a.w - sw) < 0.001 && Math.abs(a.h - sh) < 0.001) : undefined);
            return (
               <ProductLegendCard key={it.id} index={i} name={it.name} color={GANG_COLORS[i % GANG_COLORS.length]}>
                  <div className="flex flex-wrap items-center justify-end gap-3 border-b-2 border-border pb-3">
                  {row && row.get > 0 && (
                     <div className="text-sm">
                       {s.fill ? <>চাই <b>{row.need}</b> · ছাপা হবে <b>{row.get}</b>{" "}</> : <>পাবেন <b>{row.get}</b>{" "}</>}
                      <span className={row.extra < 0 ? "text-destructive font-semibold" : "text-success"}>({row.extra >= 0 ? `+${row.extra}` : row.extra} {row.extra < 0 ? "কম" : "বাড়তি"})</span>
                    </div>
                  )}
                   <div className="flex gap-1">
                     <Button size="icon" variant="outline" className="h-10 w-10" title="কপি" aria-label={`কাজ ${i + 1} কপি করুন`} onClick={() => setS((p) => { const items = [...p.items]; items.splice(i + 1, 0, { ...it, id: newId() }); return { ...p, items }; })}><Copy className="h-4 w-4" /></Button>
                     <Button size="icon" variant="outline" className="h-10 w-10 text-destructive" title="মুছুন" aria-label={`কাজ ${i + 1} মুছুন`} onClick={() => setS((p) => ({ ...p, items: p.items.filter((x) => x.id !== it.id) }))}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>
                 <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.8fr)]">
                   <label className="flex min-w-0 flex-col gap-1 text-sm font-medium">কাজের নাম
                     <Input value={it.name} placeholder="যেমন লেটারহেড" onChange={(e) => setItem(it.id, { name: e.target.value })} className="h-11 w-full text-foreground" />
                   </label>
                   <label className="flex min-w-0 flex-col gap-1 text-sm font-medium">প্রচলিত মাপ
                     <select aria-label={`কাজ ${i + 1} প্রচলিত মাপ`} className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground" value={aw?.name ?? ""} onChange={(e) => {
                       const preset = sizes.find((a) => a.name === e.target.value);
                       if (preset) setItem(it.id, { size: "", w: String(preset.w), h: String(preset.h) });
                       else setItem(it.id, { size: "", w: sizeW, h: sizeH });
                     }}>
                       <option value="">নিজের মাপ</option>
                       {sizes.map((a) => <option key={a.id} value={a.name}>{a.name} ({formatIn(a.w, unit)}×{formatIn(a.h, unit)} {u})</option>)}
                     </select>
                   </label>
                   <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-2">
                     <label className="flex min-w-0 flex-col gap-1 text-sm font-medium">চওড়া ({u})<UnitInput value={sizeW} onChange={(v) => setItem(it.id, { size: "", w: v, h: sizeH })} className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground" /></label>
                     <span className="pb-3">×</span>
                     <label className="flex min-w-0 flex-col gap-1 text-sm font-medium">লম্বা ({u})<UnitInput value={sizeH} onChange={(v) => setItem(it.id, { size: "", w: sizeW, h: v })} className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground" /></label>
                   </div>
                   <label className="flex min-w-0 flex-col gap-1 text-sm font-medium">কত পিস
                     <Input inputMode="numeric" value={it.need} onChange={(e) => setItem(it.id, { need: e.target.value })} className="h-11 w-full text-foreground" />
                   </label>
                 </div>
                 <details className="mt-5 border-t border-border pt-3">
                   <summary className="cursor-pointer text-sm font-medium text-foreground">বদলান: শিটে কয় ঘর ({row?.ups ?? 0}{row?.autoUps ? " অটো" : ""}) · দিক · ক্রম</summary>
                   <div className="mt-4 flex flex-wrap items-center gap-x-7 gap-y-4 text-sm">
                    <div className="flex items-center gap-1">ঘর
                      <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => { const n = (row?.ups ?? 0) - upStep; setItem(it.id, { ups: n > 0 ? String(n) : "" }); }}><Minus className="h-3.5 w-3.5" /></Button>
                      <span className={`w-7 text-center font-bold ${row?.autoUps ? "" : "text-primary"}`}>{row?.ups ?? 0}</span>
                      <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => setItem(it.id, { ups: String((row?.ups ?? 0) + upStep) })}><Plus className="h-3.5 w-3.5" /></Button>
                      {!row?.autoUps && <button className="underline text-muted-foreground" onClick={() => setItem(it.id, { ups: "" })}>অটো</button>}
                      {upStep === 2 && <span className="text-xs text-muted-foreground">ঘুরিয়ে ছাপায় ঘর জোড় হয়</span>}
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
                  {row?.autoUps && <label className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><Checkbox checked={it.allowExtra !== false} onCheckedChange={(checked) => setItem(it.id, { allowExtra: checked === true })} />এই কাজে বাড়তি পিস চলবে</label>}
                  {notPlaced && <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-destructive">{row.ups - row.placed}টা ঘর শিটে বসেনি{row.placed > 0 && <Button size="sm" variant="outline" onClick={() => setItem(it.id, { ups: String(row.placed) })}>যতগুলো বসে ততগুলো করুন</Button>}</div>}
                  <details className="mt-4 rounded-md border-2 border-primary/50 bg-primary/10 px-3 py-3 shadow-sm"><summary className="cursor-pointer text-sm font-bold text-primary">এই কাজের নিজের খরচ (বাইন্ডিং, ল্যামিনেশন…){(it.extras?.length ?? 0) > 0 ? ` · ${it.extras.length}টা` : ""}</summary><div className="mt-4"><ExtrasEditor extras={it.extras ?? []} pieces={num(it.need)} onChange={(x) => setItem(it.id, { extras: x })} /></div></details>
               </ProductLegendCard>
            );
          })}
        </div>
        <Button variant="outline" onClick={() => set({ items: [...s.items, newItem()] })}><Plus className="h-4 w-4" /> আরেকটা কাজ যোগ করুন</Button>
        <div className="mt-2 rounded-xl border-[3px] border-accent bg-accent/15 p-4 shadow-md">
          <p className="mb-2 text-sm font-bold text-foreground">সব কাজের জন্য খরচ (কাটিং, কর...) — সব প্রোডাক্টের দামে ভাগ হয়ে যাবে</p>
          <CostLinesEditor lines={s.lines} onChange={(lines) => set({ lines })} addLabel="অন্য খরচ যোগ (সবার জন্য)"
            ctx={{ pieces: r.cost.shares.reduce((a, x) => a + x.pieces, 0), sheets: r.fullSheets, w: num(s.sheetW), h: num(s.sheetH) }} />
        </div>
      </StepBox>

      {/* Step 3 */}
      <StepBox n={3} title={`শিটের ছবি${SW > 0 ? ` (${formatIn(SW, unit)}×${formatIn(SH, unit)} ${u})` : ""}`} hint="কোন কাজ কোথায় বসলো — ঘরে টোকা দিলে ঘুরে যায়"
        right={layout && !blocked ? <span className="text-sm">{layout.placed.length} ঘর বসেছে · কাজে লাগে <b>{layout.util.toFixed(0)}%</b> · নষ্ট <b>{(100 - layout.util).toFixed(0)}%</b></span> : null}>
        {!r.press.fits ? (
          <div className="rounded-md bg-destructive/10 text-destructive text-sm px-3 py-6 font-medium text-center">কাগজ মেশিনে ঢুকবে না — তাই কোনো ছবি বা হিসাব দেখানো হচ্ছে না। মেশিন বা শিটের মাপ বদলান।</div>
        ) : !layout ? (
          <p className="text-sm text-muted-foreground py-16 text-center">উপরে কাগজের মাপ আর কাজের সাইজ দিলে এখানে ছবি আসবে</p>
        ) : blocked ? (
          <div className="rounded-md bg-destructive/10 text-destructive text-sm px-3 py-6 font-medium text-center">
            {isSamePlateMode(r.mode)
              ? `${modeShort(r.mode, true)}-এ সব ঘর এই টুকরায় ধরছে না — তাই কোনো ছবি বা হিসাব দেখানো হচ্ছে না। ঘর কমান, বড় মেশিন নিন, বা Sheetwise বেছে নিন।`
              : `জায়গা নেই — ${layout.missing}টা ঘর বসেনি, তাই কোনো ছবি বা হিসাব দেখানো হচ্ছে না। ঘর কমান, দিক বদলান বা বড় শিট নিন।`}
          </div>
         ) : (
          <>
             <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="শিট সাজানোর পছন্দ">
               <Button variant={!s.fill ? "default" : "outline"} onClick={() => set({ fill: false, alt: 0 })}>অর্ডারমতো</Button>
               <Button variant={s.fill ? "default" : "outline"} onClick={() => set({ fill: true, alt: 0 })}>খালি জায়গা ভরুন</Button>
               {s.fill && <span className="text-sm text-muted-foreground">একই {r.runs} শিট; বাড়তি পিস অর্ডারের অংশ নয়</span>}
             </div>
            {r.backLayout ? (
              <div className="grid gap-3 md:grid-cols-2">
                <div><div className="text-sm font-semibold mb-1">সামনের পাশ</div><GangSheet sheetW={SW} sheetH={SH} gripper={num(s.gripper)} area={r.area} layout={layout} rows={r.rows} baseUps={r.baseUps} turnLine={r.mode === "wt"} tumbleLine={r.mode === "wtumble"} onCellClick={tapCell} /></div>
                <div><div className="text-sm font-semibold mb-1">পিছনের পাশ (কাগজ উল্টানোর পর)</div><GangSheet sheetW={SW} sheetH={SH} gripper={num(s.gripper)} area={r.area} layout={r.backLayout} rows={r.rows} baseUps={r.baseUps} turnLine={r.mode === "wt"} tumbleLine={r.mode === "wtumble"} /></div>
              </div>
              ) : <div className="max-w-3xl mx-auto"><GangSheet sheetW={SW} sheetH={SH} gripper={num(s.gripper)} area={r.area} layout={layout} rows={r.rows} baseUps={r.baseUps} onCellClick={tapCell} /></div>}
              {r.baseUps && <p className="mt-1 text-center text-xs text-muted-foreground">ছবিতে + দেওয়া ঘরগুলো বাড়তি ছাপা হবে</p>}
            {r.runs > 0 && <div className="mt-3 rounded-md border-2 border-primary bg-primary/5 p-3 text-center text-lg font-bold text-primary">মোট {r.runs.toLocaleString("en-US")} শিট ছাপুন</div>}
              {s.fill && <div className="mt-3 text-sm text-muted-foreground">{r.baseUps ? r.rows.filter((row) => row.ups > (r.baseUps?.[row.item.id] ?? row.ups)).map((row) => `${row.item.name || "কাজ"}: চাই ${row.need}, ছাপা হবে ${row.get} (+${row.extra} বাড়তি)`).join(" · ") : "এই শিটে আর বাড়তি ঘর বসানো যায়নি"}</div>}
             <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              {r.mode === "wt" && <span>Work-and-Turn: {r.runs} শিট ছাপুন → বাম-ডানে উল্টে (একই গ্রিপার) একই প্লেটে আবার ছাপুন → লাল দাগে কাটুন।</span>}
              {r.mode === "wtumble" && <span>Work-and-Tumble (2-Gripper): {r.runs} শিট ছাপুন → উপর-নিচে উল্টে (দুই কিনারায় গ্রিপার) একই প্লেটে আবার ছাপুন → লাল দাগে কাটুন।</span>}
              {r.mode === "b2b" && <span>Sheetwise: {r.runs} শিট সামনের প্লেটে ছাপুন → উল্টে (একই গ্রিপার) পিছনের আলাদা প্লেটে আবার ছাপুন।</span>}
              <Button size="sm" variant="outline" className="h-7" onClick={resetOrient}><RotateCcw className="h-3.5 w-3.5" /> আগের মতো করে দিন</Button>
            </div>
            {layout.free.filter((f) => f.w * f.h >= 4).length > 0 && (
              <div className="mt-3 rounded-md bg-muted/50 px-3 py-2 text-sm space-y-0.5">
                {layout.free.filter((f) => f.w * f.h >= 4).slice(0, 3).map((f, i) => {
                  const fits = sizesToTry.map((z) => ({ ...z, n: fitCount(f, z.w, z.h, num(s.gap)) })).filter((z) => z.n > 0).slice(0, 3);
                  return <div key={i}>খালি <b>{formatIn(f.w, unit)}×{formatIn(f.h, unit)} {u}</b> — {fits.length ? `বসে: ${fits.map((z) => `${z.label} ${z.n}টা`).join(" / ")}` : "কিছু বসে না"}</div>;
                })}
              </div>
            )}
            {r.layouts.length > 1 && (
              <details className="mt-3">
                <summary className="cursor-pointer text-sm font-semibold">অন্যভাবে সাজিয়ে দেখুন ({r.layouts.length}টা)</summary>
                <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {r.layouts.map((L, i) => {
                     if (L.missing > 0) return null;
                    return (
                      <button key={i} onClick={() => set({ alt: i })} className={`rounded-lg border-2 p-2 text-left transition ${Math.min(s.alt, r.layouts.length - 1) === i ? "border-primary" : "border-border hover:border-primary/50"}`}>
                        <GangSheet small sheetW={SW} sheetH={SH} gripper={num(s.gripper)} area={r.area} layout={L} rows={r.rows} baseUps={r.baseUps} />
                        <div className="text-xs mt-1 font-semibold">{r.labels[i] ?? `বিকল্প ${i + 1}`}</div>
                         <div className="text-[11px] text-muted-foreground">{r.runs} শিট · {L.placed.length} ঘর · {L.util.toFixed(0)}%{s.fill ? ` · ${r.rows.reduce((n, row) => n + Math.max(0, row.extra), 0)} বাড়তি` : ""}</div>
                      </button>
                    );
                  })}
                </div>
              </details>
            )}
          </>
        )}
        <div className="mt-3">
        <OwnCutBox bn u={u} w={s.cutW ?? ""} h={s.cutH ?? ""} status={r.ownCut}
          extra={r.ownCut === "ok" && r.autoBestPaper != null ? r.cost.paper - r.autoBestPaper : 0}
          onChange={(cutW, cutH) => set({ cutW, cutH, cutKey: undefined })} />
        </div>
      </StepBox>

      {/* Step 4 */}
      {!blocked && r.runs > 0 && (
      <StepBox n={4} tone="price" title="হিসাব ও দাম" hint="কাগজ কত লাগবে, কীভাবে কাটবেন, কত ছাপা — আর প্রতিটা কাজের দাম">
        <ProductionSummary
          instruction={`ফুল শিট ${formatIn(num(s.sheetW) || 0, unit)}×${formatIn(num(s.sheetH) || 0, unit)} ${u} → ${r.press.cutsX}×${r.press.cutsY} = ${r.press.parts} ভাগ${r.press.trimmed ? ` → পোলারে ${trimOffText(r.press.rawW ?? 0, r.press.rawH ?? 0, r.press.w, r.press.h, bn, unit)}` : ""} → ${formatIn(r.press.w, unit)}×${formatIn(r.press.h, unit)} ${u} মেশিনে যাবে`}
          note={r.press.trimmed ? trimPaperNote(bn) : undefined}
          steps={[
            `কাগজ আনা: বড় শিট ${formatIn(num(s.sheetW) || 0, unit)}×${formatIn(num(s.sheetH) || 0, unit)} ${u} — মোট ${r.fullSheets.toLocaleString("en-US")}টা (${(r.fullSheets / 500).toFixed(2)} রিম)`,
            `কাটিং: ${r.press.cutsX}×${r.press.cutsY} = ${r.press.parts} ভাগ — প্রতিটা কাটা কাগজ ${formatIn(r.press.w, unit)}×${formatIn(r.press.h, unit)} ${u}`,
            `মেশিন: কাটা কাগজে ${r.layout?.placed?.length ?? "—"}টা প্রোডাক্ট বসছে`,
            `ছাপার ধরন: ${modeLabel(r.mode, true)}`,
          ]}
          stats={[
            { label: "মোট বড় শিট কিনতে হবে", value: r.fullSheets.toLocaleString("en-US"), sub: `${(r.fullSheets / 500).toFixed(2)} রিম` },
            { label: "অতিরিক্ত বড় শিট (ওয়েস্টেজ)", value: num(s.spare) || 0, sub: "মেকরেডি/নষ্ট" },
            { label: "প্রতিটা বড় শিট থেকে কয়টা কাগজ কাটা যায়", value: `${r.press.parts} টুকরা` },
            { label: "কাটিং করা কাগজে কয়টা প্রোডাক্ট বসবে", value: r.layout?.placed?.length ?? "—" },
            { label: "মেশিনে ছাপার কাগজ", value: r.runs.toLocaleString("en-US") },
            { label: "মেশিনে যাওয়া কাগজের মাপ", value: `${formatIn(r.press.w, unit)}×${formatIn(r.press.h, unit)} ${u}` },
            { label: "মেশিনে মোট ছাপা", value: passText(r.runs, r.sides?.passes ?? r.runs), sub: r.mode === "single" ? "1 পাশ" : "সামনে + পিছনে" },
            { label: "মোট প্লেট", value: `${r.sides?.plates ?? 0}টা ${selM?.name ?? ""} প্লেট`, sub: `${r.sides?.blocks ?? 0} হাজার ছাপা প্রতি প্লেট` },
          ]}
          prices={[
            { label: "কাগজ", amount: r.cost.paper },
            { label: "প্লেট", amount: r.cost.plate },
            { label: "ছাপা", amount: r.cost.printing },
            ...r.cost.shares.map((sh) => ({ label: `${sh.name} — নিজের খরচ`, amount: sh.own })).filter((x) => x.amount > 0.005),
            ...(r.cost.others > 0.005 ? [{ label: "সব কাজের জন্য খরচ", amount: r.cost.others }] : []),
          ]}
          total={r.cost.total}
          keepZero
          split={r.cost.shares.map((sh) => ({ label: sh.name, amount: sh.amount }))}
        />
        <JobPriceList rows={r.cost.shares.map((sh) => {
          const idx = s.items.findIndex((x) => x.id === sh.itemId);
          return {
            id: sh.itemId, name: sh.name, color: GANG_COLORS[Math.max(0, idx) % GANG_COLORS.length], pieces: sh.pieces,
            pct: sh.pct, sharedBase: r.cost.shared, shared: sh.shared, ownLines: sh.ownLines,
            total: sh.amount, perPiece: sh.perPiece, sell: sh.sell, sellPerPiece: sh.sellPerPiece, markup: r.cost.markup,
          };
        })} summary={{ sharedLines: r.cost.others, profitPct: s.markup, extraPct: s.extraPct }} />

        <div className="rounded-lg border-2 border-primary/40 bg-primary/5 p-4">
          <div className="text-sm text-muted-foreground">কাগজ {money(r.cost.paper)} · প্লেট {money(r.cost.plate)} · ছাপা {money(r.cost.printing)} — রেট বদলাতে ধাপ 1-এর মেশিন দেখুন</div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 text-sm divide-y divide-border">
            <PriceRow label="লাভ" unit="%" value={s.markup ?? ""} onChange={(v) => set({ markup: v })} calc="সব কাজের উপর" />
            <PriceRow label="ভ্যাট / বাড়তি %" unit="লাভের পরের দামের উপর" value={s.extraPct ?? ""} onChange={(v) => set({ extraPct: v })} calc="বিক্রি দামে যোগ হবে" />
          </div>
          {Math.abs(r.cost.sell - r.cost.total) > 0.01 && <div className="mt-3 text-sm text-muted-foreground">মোট খরচ {money(r.cost.total)}</div>}
          <div className="mt-2 flex items-center justify-between rounded-lg bg-primary px-4 py-3 text-primary-foreground"><span className="font-bold">সব মিলিয়ে মোট দাম</span><span className="text-2xl font-extrabold tabular-nums">{money(r.cost.sell)}</span></div>
          {r.alt && <div className="mt-2 rounded-lg bg-card p-3 text-xs text-muted-foreground">{modeShort(r.alt.mode, true)} করলে: {money(r.alt.total)} ({r.alt.total >= r.cost.total ? `${money(r.alt.total - r.cost.total)} বেশি` : `${money(r.cost.total - r.alt.total)} কম`})</div>}
        </div>
      </StepBox>
      )}

  </>);
}
