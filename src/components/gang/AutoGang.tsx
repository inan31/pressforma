import { PRESS_EXTRA_KEYS, pressExtrasSeed } from "@/lib/settings/pressExtras";
import OwnCutBox from "@/components/press/OwnCutBox";
import { quickOwnCut } from "@/lib/press/ownCutCheck";
import { UNIT_LABEL_SHORT } from "@/lib/units";
import UnitInput from "@/components/UnitInput";
import { useUnit } from "@/lib/useUnit";
import { formatIn, UNIT_LABEL } from "@/lib/units";
import { costLineCalc } from "@/lib/press/costLine";
import { usePdfName, joinName, todayTag } from "@/lib/pdfName";
import PressExtrasRow from "@/components/press/PressExtrasRow";
import PaperMachineBox from "@/components/press/PaperMachineBox";
import { useRoughParts } from "@/components/press/RoughParts";
import JobPriceList from "@/components/gang/JobPriceList";
import LayoutTip from "@/components/press/LayoutTip";
import { useEffect, useMemo, useState } from "react";
import { useAutoCalc } from "@/lib/gang/useAutoCalc";
import { Plus, Minus, Trash2, ClipboardPaste, Save, FileDown, Eye, RotateCcw, Copy, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { trimOffText, trimPaperNote } from "@/lib/magazine/forma";
import { A_SERIES } from "@/lib/cutting/aseries";
import { usePresetLists } from "@/lib/settings/presets";
import GangSheet from "@/components/gang/GangSheet";
import PdfPreview from "@/components/press/PdfPreview";
import ProductionSummary, { passText } from "@/components/press/ProductionSummary";
import { StepBox, StepGuide, PlatePick, PriceRow, ProductLegendCard } from "@/components/press/StepUI";
import { sellingPrice } from "@/lib/press/selling";
import { saveMachines, useMachines, type Machine } from "@/lib/magazine/machines";
import {
  autoPlans, buildManualPlan, duplicateOrderItem, emptyAuto, hasRates, newOrderItem, normalizeAutoState, orderNeed, parseOrderText, planToManual, unfitJobs, usableMachines,
  type AutoState, type ManualGroup, type OrderItem,
} from "@/lib/gang/autoplan";
import { isSamePlateMode, modeLabel, modeShort, type PrintMode } from "@/lib/press/sides";
import { buildAutoGangPDF, groupShares } from "@/lib/gang/pdf";
import { groupPriceRows, productShares } from "@/lib/gang/autoSummary";
import ExtrasEditor, { extrasTotal } from "@/components/gang/ExtrasEditor";
import CostLinesEditor from "@/components/press/CostLinesEditor";
import SimpleSegment from "@/components/press/SimpleSegment";
import JobSegment from "@/components/press/JobSegment";
import { computeSegment, duplicateSegment, newSegment, type SegmentKind } from "@/lib/press/segment";
import { taka } from "@/lib/press/engine";
import { saveGang } from "@/lib/gang/saves";
import { fmt, newItem, newId, num, GANG_COLORS, type ItemRow } from "@/lib/gang/compute";
import { autoStateFromBridge, consumeAiAutoGangBridge } from "@/lib/ai/estimator/apply";
import { useAuth } from "@/hooks/useAuth";
import { useRequireAccount } from "@/components/auth/GuestDialogs";
import AiEstimatorDialog from "@/components/ai/AiEstimatorDialog";

const KEY = "gang-auto-v1";
const tk = (n: number) => "৳" + Math.round(n).toLocaleString("en-US");
export const freshAutoState = (): AutoState => ({ ...emptyAuto(), ...pressExtrasSeed(PRESS_EXTRA_KEYS) });

export type AutoInitial = { state: AutoState; fixed: string; manual?: ManualGroup[]; id?: string; key: number };

export default function AutoGang({ initial, onSaved }: { initial?: AutoInitial | null; onSaved?: () => void }) {
  const [s, setS] = useState<AutoState>(() => { const fresh = freshAutoState(); try { const raw = localStorage.getItem(KEY); return normalizeAutoState(raw ? { ...emptyAuto(), ...JSON.parse(raw) } : fresh); } catch { return fresh; } });
  const { user } = useAuth();
  const { requireAccount } = useRequireAccount();
  const { unit } = useUnit();
  const machines = useMachines();
  const { sizes } = usePresetLists();
  const [fixed, setFixed] = useState("");
  const [pick, setPick] = useState(0);
  const [paste, setPaste] = useState<string | null>(null);
  const [manual, setManual] = useState<ManualGroup[] | null>(null);
  const [saveId, setSaveId] = useState<string | undefined>();
  const [preview, setPreview] = useState<ArrayBuffer | null>(null);
  const [activePart, setActivePart] = useState("print");
  const rough = useRoughParts(localStorage.getItem("job-orders-v1") ? JSON.parse(localStorage.getItem("job-orders-v1") || "{}").activeId || "current" : "current", "auto");

  // opened from the saved list
  useEffect(() => {
    if (!initial) return;
    setS(normalizeAutoState({ ...emptyAuto(), ...initial.state }));
    setFixed("");
    setManual(initial.manual ?? null);
    setSaveId(initial.id);
    setPick(0);
    setActivePart("print");
  }, [initial]);

  // opened from the "সেভ করা কাজ" page
  useEffect(() => {
    const raw = sessionStorage.getItem("pf-open-auto");
    if (!raw) return;
    sessionStorage.removeItem("pf-open-auto");
    try {
      const o = JSON.parse(raw) as { id: string; data: { auto: AutoState; manual?: ManualGroup[] } };
      setS(normalizeAutoState({ ...emptyAuto(), ...o.data.auto })); setFixed(""); setManual(o.data.manual ?? null); setSaveId(o.id); setPick(0);
      toast.success("সেভ করা কাজ খোলা হয়েছে");
    } catch { /* ignore */ }
  }, []);
  // opened from AI Smart Estimator with multiple flat designs
  useEffect(() => {
    const b = consumeAiAutoGangBridge();
    if (!b) return;
    setS(autoStateFromBridge(b, freshAutoState()));
    setFixed("");
    setManual(null);
    setSaveId(undefined);
    setPick(0);
    setActivePart("print");
    toast.success(`${b.items.length} designs loaded from AI Smart Estimator`);
  }, []);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(s)); }, [s]);
  // own-cost edits must not reset the chosen layout
  const layoutKey = JSON.stringify({ ...s, parts: undefined, items: s.items.map(({ extras, ...rest }) => rest) });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setPick(0); setManual(null); }, [layoutKey, fixed, machines]);

  const calc = useAutoCalc(s, machines, fixed, layoutKey);
  const plans = calc.plans;
  const machineCompare = calc.compare;
  const cheapestTotal = Math.min(...[...machineCompare.rows.map((r) => r.p?.total ?? Infinity), machineCompare.mixed?.total ?? Infinity]);
  const autoPlan = plans[pick];
  const manualPlan = useMemo(() => (manual ? buildManualPlan(s, machines, manual) : null), [manual, s, machines]);
  const plan = manual ? manualPlan : autoPlan;
  const single = plans.filter((p) => p.groups.length === 1 || new Set(p.groups.map((g) => g.machine.id)).size === 1)[0];
  const skipped = usableMachines(machines, fixed || undefined).skipped;
  const unfit = calc.unfit;

  const upd = (id: string, p: Partial<OrderItem>) => setS({ ...s, items: s.items.map((i) => (i.id === id ? { ...i, ...p } : i)) });
  const dimensionValues = (it: OrderItem) => {
    const preset = A_SERIES.find((a) => a.name === it.size.trim().toUpperCase());
    if (preset) return { w: String(preset.w), h: String(preset.h) };
    const oldSize = it.size.match(/([\d.]+)\s*[x×*]\s*([\d.]+)/i);
    if (oldSize) return { w: oldSize[1], h: oldSize[2] };
    return { w: it.w ?? "", h: it.h ?? "" };
  };
  const updateDimension = (it: OrderItem, dimension: "w" | "h", value: string) => {
    const current = dimensionValues(it);
    upd(it.id, { size: "", w: dimension === "w" ? value : current.w, h: dimension === "h" ? value : current.h });
  };
  const setM = (id: string, p: Partial<Machine>) => saveMachines(machines.map((m) => (m.id === id ? { ...m, ...p } : m)));
  const rows: ItemRow[] = s.items.map((it) => ({ item: { ...newItem(), id: it.id, name: it.name }, w: 0, h: 0, need: 0, ups: 0, autoUps: true, get: 0, extra: 0, placed: 0 }));
  const parts = s.parts ?? [];
  const activeExtra = parts.find((p) => p.id === activePart);
  const extraResults = parts.map(computeSegment);
  const extraTotal = extraResults.reduce((sum, result) => sum + (result.cost?.grandTotal ?? 0), 0);
  const ownOf = (it: OrderItem) => extrasTotal(it.extras, orderNeed(it));
  const ownTotal = s.items.reduce((sum, it) => sum + ownOf(it), 0);
  // Shared costs for all jobs (cutting, tax...) — split across products like paper/plate/printing.
  const totalPiecesAll = s.items.reduce((sum, it) => sum + orderNeed(it), 0);
  const totalSheetsAll = (plan?.groups ?? []).reduce((sum, g) => sum + g.fullSheets, 0);
  const linesTotal = (s.lines ?? []).reduce((sum, l) => sum + costLineCalc(l, { pieces: totalPiecesAll, sheets: totalSheetsAll, w: num(s.sheetW), h: num(s.sheetH) }).amount, 0);
  const partLabel = (p: typeof parts[number]) => p.name || (p.kind === "print" ? "একক যেকোনো কাজে ছাপার অংশ" : p.kind === "material" ? "প্রিন্টিং ছাড়া কাগজ/মাল কাটিং এর হিসাব (বক্স, কার্টন, ফোম ইত্যাদির জন্য)" : "বাড়তি খরচ");
  const addPart = (kind: SegmentKind) => {
    const part = newSegment("", undefined, kind);
    setS((prev) => ({ ...prev, parts: [...(prev.parts ?? []), part] }));
    setActivePart(part.id);
  };
  const idx = new Map(s.items.map((it, i) => [it.id, i]));

  // ---- hand edits ----
  const startEdit = () => { if (!manual && autoPlan) setManual(planToManual(autoPlan)); };
  const moveJob = (jobId: string, to: number) => {
    if (!manual) return;
    const next = manual.map((g) => ({ ...g, jobIds: g.jobIds.filter((id) => id !== jobId) }));
    if (next[to]) next[to].jobIds.push(jobId);
    setManual(next.filter((g) => g.jobIds.length > 0));
  };
  const bumpUps = (jobId: string, d: number) => {
    if (!manual) return;
    setManual(manual.map((g) => g.jobIds.includes(jobId)
      ? { ...g, ups: { ...g.ups, [jobId]: Math.max(1, (g.ups[jobId] ?? 1) + d) } }
      : g));
  };
  const setGroupMachine = (gi: number, machineId: string) => {
    if (!manual) return;
    setManual(manual.map((g, i) => (i === gi ? { ...g, machineId } : g)));
  };
  const setGroupMode = (gi: number, mode: PrintMode) => {
    if (!manual) return;
    setManual(manual.map((g, i) => {
      if (i !== gi) return g;
      const ups = isSamePlateMode(mode) && !s.sharedBack ? Object.fromEntries(Object.entries(g.ups).map(([k, v]) => [k, v % 2 ? v + 1 : v])) : g.ups;
      return { ...g, mode, ups };
    }));
  };
  const addGroup = () => {
    if (!manual) return;
    setManual([...manual, { machineId: machines.find((m) => m.enabled)?.id ?? "", jobIds: [], ups: {} }]);
  };

  // ---- save / pdf ----
  const gName = usePdfName(joinName("Gang", s.name, todayTag()));
  const fileName = gName.fileName;
  const doSave = async (status: "draft" | "final") => {
    if (!plan) { toast.error("আগে সাজানো ঠিক করুন"); return; }
    if (!(await requireAccount())) return;
    try {
      const id = await saveGang({ id: saveId, data: { kind: "auto", auto: s, fixed, manual: manual ?? undefined }, grandTotal: plan.total + ownTotal + linesTotal + extraTotal, status });
      setSaveId(id);
      toast.success(status === "final" ? "ফাইনাল সেভ হয়েছে" : "ড্রাফট সেভ হয়েছে");
      onSaved?.();
    } catch { toast.error("সেভ হয়নি — আবার চেষ্টা করুন"); }
  };
  const makePdf = async () => (plan ? buildAutoGangPDF(s, plan) : null);
  const download = async () => {
    const d = await makePdf();
    if (!d) { toast.error("আগে সাজানো ঠিক করুন"); return; }
    d.save(fileName);
    if (user) void doSave("final");
  };

  return (
    <div className="space-y-10">
      <section className="mb-8 overflow-hidden rounded-2xl border-[3px] border-foreground/35 bg-card">
        <div className="border-b-2 border-foreground/20 bg-primary/10 px-4 py-3">
          <h2 className="text-lg font-bold text-foreground">এই কাজের অংশগুলো</h2>
          <p className="text-sm text-muted-foreground">যে অংশ খুলতে চান তাতে চাপুন</p>
        </div>
        <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4">
          <Button variant="outline" onClick={() => { rough.close(); setActivePart("print"); }} aria-current={activePart === "print" && !rough.activeId ? "true" : undefined} className={`h-full min-h-24 w-full flex-col items-start gap-1 whitespace-normal rounded-xl border-[3px] px-3 py-3 text-left ${activePart === "print" ? "border-primary bg-primary text-primary-foreground" : "border-foreground/30 bg-card text-foreground hover:border-primary hover:bg-primary/5"}`}>
            <span className={`text-xs font-semibold ${activePart === "print" ? "text-primary-foreground/85" : "text-muted-foreground"}`}>অংশ 1</span>
            <span className="w-full break-words text-base font-bold">অনেক কাজ — অটো লেআউট (ছাপার অংশ)</span><span className="text-sm font-semibold">{taka((plan?.total ?? 0) + ownTotal + linesTotal)}</span>
            {activePart === "print" && <span className="mt-1 rounded-full bg-primary-foreground px-2 py-0.5 text-xs font-bold text-primary">খোলা আছে</span>}
          </Button>
          {parts.map((p, index) => (
            <div key={p.id} className="relative min-w-0">
              <Button variant="outline" onClick={() => { rough.close(); setActivePart(p.id); }} aria-current={activePart === p.id && !rough.activeId ? "true" : undefined} className={`h-full min-h-24 w-full flex-col items-start gap-1 whitespace-normal rounded-xl border-[3px] px-3 py-3 pr-9 text-left ${activePart === p.id ? "border-primary bg-primary text-primary-foreground" : "border-foreground/30 bg-card text-foreground hover:border-primary hover:bg-primary/5"}`}>
                <span className={`text-xs font-semibold ${activePart === p.id ? "text-primary-foreground/85" : "text-muted-foreground"}`}>অংশ {index + 2}</span>
                <span className="w-full break-words text-base font-bold">{partLabel(p)}</span><span className="text-sm font-semibold">{taka(extraResults[index]?.cost?.grandTotal ?? 0)}</span>
                {activePart === p.id && <span className="mt-1 rounded-full bg-primary-foreground px-2 py-0.5 text-xs font-bold text-primary">খোলা আছে</span>}
              </Button>
              <Button size="icon" variant="outline" aria-label={`${partLabel(p)} মুছুন`} className="absolute right-2 top-2 h-7 w-7 rounded-full border-2 border-foreground/20 bg-card text-muted-foreground hover:border-destructive hover:text-destructive" onClick={() => { setS((prev) => ({ ...prev, parts: (prev.parts ?? []).filter((item) => item.id !== p.id) })); if (activePart === p.id) setActivePart("print"); }}><X className="h-4 w-4" /></Button>
            </div>
          ))}
          {rough.tabs}
        </div>
        <div className="border-t-2 border-dashed border-foreground/20 bg-muted/40 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-foreground">নতুন অংশ যোগ করুন</h3>
            {activeExtra && <Button variant="outline" onClick={() => { const copy = duplicateSegment(activeExtra, `${partLabel(activeExtra)} (কপি)`); setS((prev) => ({ ...prev, parts: [...(prev.parts ?? []), copy] })); setActivePart(copy.id); }} className="h-auto min-h-10 whitespace-normal border-2 border-foreground/30"><Copy className="h-4 w-4" /> খোলা অংশটা কপি করুন</Button>}
          </div>
          <p className="mb-3 text-xs text-muted-foreground">ব্ল্যাংক বাদে বাকি তিন ধরনের অংশের দাম শেষের মোট হিসাবে যোগ হবে।</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {([
              ["print", "একক যেকোনো কাজে ছাপার অংশ", "আরেকটা কাগজে ছাপা হবে এমন কিছু"],
              ["material", "প্রিন্টিং ছাড়া কাগজ/মাল কাটিং এর হিসাব (বক্স, কার্টন, ফোম ইত্যাদির জন্য)", "শিটে কত পিস কাটবে ও কাগজ/মালের দাম"],
              ["cost", "বাড়তি খরচ", "বাঁধাই, ডেলিভারি ইত্যাদি খরচ"],
            ] as ["print" | "material" | "cost", string, string][]).map(([kind, label, description]) => (
              <Button key={kind} variant="outline" onClick={() => addPart(kind)} className="h-auto min-h-20 w-full justify-start gap-3 whitespace-normal rounded-xl border-2 border-dashed border-foreground/40 bg-card px-3 py-3 text-left hover:border-primary hover:bg-primary/5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><Plus className="h-6 w-6" /></span>
                <span className="min-w-0"><span className="block font-bold text-foreground">{label}</span><span className="block text-xs text-muted-foreground">{description}</span></span>
              </Button>
            ))}
            {rough.addButton}
          </div>
        </div>
      </section>
      {rough.editor}
      {!rough.activeId && activeExtra && (activeExtra.kind === "print"
        ? <JobSegment key={activeExtra.id} s={activeExtra} r={computeSegment(activeExtra)} bn upd={(patch) => setS((prev) => ({ ...prev, parts: (prev.parts ?? []).map((p) => p.id === activeExtra.id ? { ...p, ...patch } : p) }))} />
        : <SimpleSegment s={activeExtra} r={computeSegment(activeExtra)} bn upd={(patch) => setS((prev) => ({ ...prev, parts: (prev.parts ?? []).map((p) => p.id === activeExtra.id ? { ...p, ...patch } : p) }))} />)}
      {!rough.activeId && activePart === "print" && <>
      <StepGuide steps={["কাগজ ও মেশিন", "কাজগুলো লিখুন", "শিটের ছবি", "হিসাব ও দাম"]} />
      {/* 1. Paper & machines */}
      <StepBox n={1} title="কাগজ ও মেশিন" hint="ফুল শিটের মাপ ও দাম; টিক দেওয়া মেশিনগুলোতে রেট দিন">
        <PaperMachineBox sheetW={s.sheetW} sheetH={s.sheetH} sheetPrice={s.paperPrice}
          onSheet={(p) => setS({ ...s, ...(p.sheetW !== undefined ? { sheetW: p.sheetW } : {}), ...(p.sheetH !== undefined ? { sheetH: p.sheetH } : {}), ...(p.sheetPrice !== undefined ? { paperPrice: p.sheetPrice } : {}) })}
          noRate={machines.filter((m) => m.enabled && !hasRates(m)).map((m) => m.id)}>
          <PressExtrasRow spare={s.spare} gripper={s.gripper} margin={s.margin} gap={s.gap} onChange={(p) => setS({ ...s, ...p })} />
        </PaperMachineBox>
      </StepBox>

      {/* 2. Jobs */}
      <StepBox n={2} title="কাজগুলো লিখুন" hint="প্রতিটা কাজের নাম, মাপ, পিস আর রং"
        right={
          <div className="flex flex-wrap items-center gap-2">
            <AiEstimatorDialog
              pageContext="gang-auto"
              label="Fill with AI"
              onApplyAutoGang={(b) => {
                setS(autoStateFromBridge(b, freshAutoState()));
                setFixed("");
                toast.success("AI items added to Auto Layout");
              }}
            />
            <Button variant="outline" size="sm" onClick={() => setPaste("")}><ClipboardPaste className="h-4 w-4" /> লেখা পেস্ট করুন</Button>
          </div>
        }>
        {paste !== null && (
          <div className="mb-3 space-y-2">
            <textarea className="w-full min-h-40 rounded-md border border-input bg-background p-2 text-sm" placeholder={"1. Letterhead\nSize: A4\nQuantity: 10,000"} value={paste} onChange={(e) => setPaste(e.target.value)} />
            <div className="flex gap-2">
              <Button size="sm" onClick={() => { const its = parseOrderText(paste); if (its.length) setS({ ...s, items: its }); setPaste(null); }}>তালিকায় বসান</Button>
              <Button size="sm" variant="ghost" onClick={() => setPaste(null)}>বাদ</Button>
            </div>
          </div>
        )}
        <div className="space-y-5">
          {s.items.map((it, i) => {
            const dimensions = dimensionValues(it);
            const dw = num(dimensions.w), dh = num(dimensions.h);
            const preset = (it.size.trim() ? sizes.find((a) => a.name.toUpperCase() === it.size.trim().toUpperCase()) : undefined)
              ?? (dw > 0 && dh > 0 ? sizes.find((a) => Math.abs(a.w - dw) < 0.001 && Math.abs(a.h - dh) < 0.001) : undefined);
              return <ProductLegendCard key={it.id} index={i} name={it.name} color={GANG_COLORS[i % GANG_COLORS.length]}>
                <div className="mb-4 flex flex-wrap items-center justify-end gap-3 border-b-2 border-border pb-3">
                   <span className="text-sm font-semibold">{orderNeed(it).toLocaleString("en-US")} পিস</span>
                   <div className="flex gap-1">
                     <Button size="icon" variant="outline" className="h-10 w-10" title="কপি" aria-label={`কাজ ${i + 1} কপি করুন`} onClick={() => setS((prev) => { const items = [...prev.items]; items.splice(i + 1, 0, duplicateOrderItem(it)); return { ...prev, items }; })}><Copy className="h-4 w-4" /></Button>
                     <Button size="icon" variant="outline" className="h-10 w-10 text-destructive" title="মুছুন" aria-label={`কাজ ${i + 1} মুছুন`} onClick={() => setS((prev) => ({ ...prev, items: prev.items.filter((x) => x.id !== it.id) }))}><Trash2 className="h-4 w-4" /></Button>
                   </div>
               </div>
               <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_repeat(4,minmax(0,1fr))]">
               <label className="flex min-w-0 flex-col gap-1 text-sm font-medium">কাজের নাম<Input className="h-11 w-full" placeholder="নাম" value={it.name} onChange={(e) => upd(it.id, { name: e.target.value })} /></label>
               <label className="flex flex-col gap-1 text-sm font-medium">প্রচলিত মাপ
                 <select className="h-11 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground" value={preset?.name ?? ""} onChange={(e) => {
                  const a = sizes.find((entry) => entry.name === e.target.value);
                  if (a) upd(it.id, { size: "", w: String(a.w), h: String(a.h) });
                  else upd(it.id, { size: "", w: dimensions.w, h: dimensions.h });
                }}>
                  <option value="">নিজের মাপ</option>
                  {sizes.map((a) => <option key={a.id} value={a.name}>{a.name} ({formatIn(a.w, unit)}×{formatIn(a.h, unit)})</option>)}
                </select>
              </label>
               <label className="flex flex-col gap-1 text-sm font-medium">চওড়া ({UNIT_LABEL[unit]})
                 <UnitInput className="h-11 w-full rounded-md border border-border bg-background px-3 text-foreground" value={dimensions.w} onChange={(v) => updateDimension(it, "w", v)} />
              </label>
               <label className="flex flex-col gap-1 text-sm font-medium">লম্বা ({UNIT_LABEL[unit]})
                 <UnitInput className="h-11 w-full rounded-md border border-border bg-background px-3 text-foreground" value={dimensions.h} onChange={(v) => updateDimension(it, "h", v)} />
              </label>
               <label className="flex flex-col gap-1 text-sm font-medium">মোট পিস
                 <Input className="h-11 w-full text-foreground" inputMode="numeric" value={it.qty} onChange={(e) => upd(it.id, { qty: e.target.value })} />
              </label>
               </div>
               <div className="mt-4 flex flex-wrap items-end gap-4 border-t border-border pt-4">
               <div className="flex flex-col gap-1 text-xs text-muted-foreground">
                 <span>ছাপা</span>
                 <div className="flex gap-1.5">
                   <Button type="button" size="sm" className="h-11" variant={it.sides !== "2" ? "default" : "outline"} onClick={() => upd(it.id, { sides: "1" })}>একপাশ ছাপা</Button>
                   <Button type="button" size="sm" className="h-11" variant={it.sides === "2" ? "default" : "outline"} onClick={() => upd(it.id, { sides: "2" })}>দুইপাশ ছাপা</Button>
                 </div>
               </div>
              <label className="flex flex-col gap-1 text-xs text-muted-foreground">{it.sides === "2" ? "সামনে রং" : "রং"}
                 <Input className="w-24 h-11 text-foreground" inputMode="numeric" value={it.colors} onChange={(e) => upd(it.id, { colors: e.target.value })} />
              </label>
              {it.sides === "2" && (
                <label className="flex flex-col gap-1 text-xs text-muted-foreground">পিছনে রং
                   <Input className="w-24 h-11 text-foreground" inputMode="numeric" value={it.back ?? ""} onChange={(e) => upd(it.id, { back: e.target.value })} />
                   {!(it.back ?? "").trim() && <span className="text-xs font-semibold text-destructive">পিছনে কয় রং, লিখুন</span>}
                </label>
              )}
              <label className="flex items-center gap-2 text-xs text-muted-foreground h-11"><input type="checkbox" checked={!!it.spot} onChange={(e) => upd(it.id, { spot: e.target.checked })} />নিজস্ব আলাদা রং (যেমন পেন্টোন সবুজ) — এই কাজ অন্য কাজের প্লেটে বসবে না, নিজের আলাদা প্লেট লাগবে</label>
               </div>
                <details className="mt-4 rounded-md border-2 border-primary/50 bg-primary/10 px-3 py-3 shadow-sm" open={(it.extras?.length ?? 0) > 0}><summary className="cursor-pointer text-sm font-bold text-primary">এই কাজের নিজের খরচ (বাইন্ডিং, ল্যামিনেশন...){it.extras?.length ? ` · ${it.extras.length}টা` : ""}</summary><div className="mt-3"><ExtrasEditor extras={it.extras ?? []} pieces={orderNeed(it)} onChange={(x) => upd(it.id, { extras: x })} /></div></details>
              </ProductLegendCard>;
          })}
        </div>
        <Button className="mt-2" variant="outline" size="sm" onClick={() => setS({ ...s, items: [...s.items, newOrderItem()] })}><Plus className="h-4 w-4" /> কাজ যোগ</Button>
        <div className="mt-6 rounded-xl border-[3px] border-accent bg-accent/15 px-4 py-4 shadow-md">
          <p className="text-sm font-bold text-foreground">সব কাজের জন্য খরচ (কাটিং, কর...) — সব প্রোডাক্টের দামে ভাগ হয়ে যাবে</p>
          <div className="mt-3">
            <CostLinesEditor lines={s.lines ?? []} onChange={(lines) => setS({ ...s, lines })} addLabel="অন্য খরচ যোগ (সবার জন্য)"
              ctx={{ pieces: totalPiecesAll, sheets: totalSheetsAll, w: num(s.sheetW), h: num(s.sheetH) }} />
          </div>
        </div>
      </StepBox>

      {/* 3. Arrangement */}
      <StepBox n={3} title="শিটের ছবি" hint="সফটওয়্যারের সাজানো — সবচেয়ে সস্তা দল নিজে বাছা হয়েছে"
        right={manual ? (
          <Button variant="outline" size="sm" onClick={() => setManual(null)}><RotateCcw className="h-4 w-4" /> অটোতে ফিরুন</Button>
        ) : (
          autoPlan && <Button variant="outline" size="sm" onClick={startEdit}>হাতে বদল করুন</Button>
        )}>
        {machineCompare.rows.length > 0 && (machineCompare.rows.some((r) => r.p) || machineCompare.mixed) && (
          <div className="overflow-x-auto rounded-md border-2 border-primary/40">
            <div className="bg-primary/10 px-3 py-2 text-sm font-bold">মেশিন অনুযায়ী তুলনা — চাপ দিলে সেই মেশিনের ছবি ও দাম</div>
            <table className="w-full text-sm tabular-nums">
              <thead><tr className="border-b border-border text-left text-xs text-muted-foreground"><th className="p-2">মেশিন</th><th className="p-2">দল</th><th className="p-2">প্লেট</th><th className="p-2">ফুল শিট</th><th className="p-2 text-right">মোট দাম</th></tr></thead>
              <tbody>
                {[...machineCompare.rows.map((r) => ({ key: r.id, name: r.name, ok: r.ok, p: r.p })), ...(machineCompare.mixed ? [{ key: "", name: "মিশিয়ে (" + [...new Set(machineCompare.mixed.groups.map((g) => g.machine.name))].join(" + ") + ")", ok: true, p: machineCompare.mixed }] : [])].map((r) => {
                  const active = r.key === fixed;
                  const best = r.p && r.p.total === cheapestTotal;
                  return (
                    <tr key={r.key || "mixed"} onClick={() => r.p && (setFixed(r.key), setManual(null))}
                      className={`border-b border-border ${r.p ? "cursor-pointer hover:bg-primary/5" : "opacity-70"} ${active ? "bg-primary/15 font-bold" : ""}`}>
                      <td className="p-2">{r.name}{best && <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">সবচেয়ে সস্তা</span>}</td>
                      {r.p ? <>
                        <td className="p-2">{r.p.groups.length}</td>
                        <td className="p-2">{r.p.groups.reduce((a, g) => a + g.plates, 0)}</td>
                        <td className="p-2">{r.p.groups.reduce((a, g) => a + g.fullSheets, 0).toLocaleString("en-US")}</td>
                        <td className="p-2 text-right font-bold">{tk(r.p.total)}</td>
                      </> : <td colSpan={4} className="p-2 text-destructive">{r.ok ? "এই মেশিনে কাজগুলো ধরছে না" : "রেট খালি — সেটিং-এ রেট দিন"}</td>}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {calc.busy && <p className="text-primary text-sm font-semibold animate-pulse">হিসাব হচ্ছে... একটু অপেক্ষা করুন</p>}
        {!calc.busy && !plans.length && <p className="text-destructive text-sm">সাজানো যাচ্ছে না — কাজের সাইজ, কপি আর কাগজের মাপ দিন। কোনো কাজ কোনো মেশিনেই না ধরলে মেশিন চালু করুন।</p>}
        {!manual && plans.length > 0 && (
           <div className="grid gap-4 sm:grid-cols-3">
            {plans.map((p, i) => (
               <Button key={i} variant="outline" onClick={() => setPick(i)} className={`h-auto min-h-24 flex-col items-start gap-1 rounded-md border-2 p-4 text-left text-sm whitespace-normal ${i === pick ? "border-primary bg-primary/10" : "border-border"}`}>
                <div className="font-semibold">{p.groups.length} দল — {p.label}</div>
                <div className="text-lg font-bold">{tk(p.total)}</div>
                <div className="text-xs text-muted-foreground">{i === 0 ? "সবচেয়ে সস্তা" : `সস্তার চেয়ে ${tk(p.total - plans[0].total)} বেশি`}</div>
               </Button>
            ))}
          </div>
        )}
        {manual && !manualPlan && (
          <p className="text-destructive text-sm font-semibold">এই বদলে সাজানো যাচ্ছে না — ঘর কম/বেশি হয়েছে, কাজ মেশিনে ধরছে না, বা আলাদা রঙের কাজ এক দলে গেছে। ঠিক করুন অথবা "অটোতে ফিরুন" চাপুন।</p>
        )}
        {plan && !manual && plan.mergeNote && Math.abs(plan.mergeNote.diff) >= 1 && (
          <p className="text-sm font-semibold">{plan.mergeNote.merged
            ? `কম রঙের কাজ বেশি রঙের শিটের প্লেটে একসাথে ছাপা — আলাদা প্লেট ও সেটআপ লাগছে না, ${tk(plan.mergeNote.diff)} বাঁচল।`
            : `রং আলাদা কাজ একসাথে বসালে ${tk(plan.mergeNote.diff)} বেশি পড়ত, তাই আলাদা শিটে।`}</p>
        )}
        {plan && single && !manual && plan !== single && single.total > plan.total && (
          <p className="text-sm font-semibold">1 মেশিনে সব করলে {tk(single.total - plan.total)} বেশি লাগত।</p>
        )}
        {unfit.length > 0 && <p className="text-destructive text-sm">{unfit.join(", ")} — কোনো মেশিনেই ধরছে না (মাপ বা কাগজ বড় করুন), তাই এটা বাদ দিয়ে বাকিগুলো সাজানো হয়েছে।</p>}
        {skipped.length > 0 && <p className="text-destructive text-sm">{skipped.map((m) => m.name).join(", ")}-এর রেট খালি, তাই তুলনায় ধরা হয়নি — রেট দিলে ওই মেশিনও হিসাবে আসবে।</p>}
        {plan?.groups.some((g) => g.rateMissing) && <p className="text-destructive text-sm">কিছু মেশিনের প্লেট/ছাপার রেট খালি — উপরে রেট দিন, নাহলে দাম ঠিক আসবে না।</p>}
         <div className="space-y-8">
         {plan?.groups.map((g, gi) => (
          <div key={gi} className="overflow-hidden rounded-xl border-2 border-border">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-border bg-muted/40 px-3 py-2">
              <div className="font-bold text-base flex flex-wrap items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-primary text-sm text-primary-foreground">{gi + 1}</span>
                {manual ? (
                  <select className="h-8 rounded-md border border-input bg-background px-2 text-sm" value={g.machine.id} onChange={(e) => setGroupMachine(gi, e.target.value)}>
                    {machines.filter((m) => m.enabled).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                ) : g.machine.name}
                <span className="text-sm font-medium text-muted-foreground">টুকরা {formatIn(g.pieceW, unit)}×{formatIn(g.pieceH, unit)} {UNIT_LABEL_SHORT[unit]}</span>
              </div>
              <div className="text-lg font-extrabold tabular-nums">{tk(g.total)}</div>
            </div>
           <div className="grid gap-6 p-4 sm:p-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
             <div className="min-w-0 space-y-4 order-2 lg:order-1">
              {(g.backLayout ? [["সামনের পাশ", g.layout], ["পিছনের পাশ (কাগজ উল্টানোর পর)", g.backLayout]] as const : [["", g.layout]] as const).map(([title, L]) => (
                <div key={title}>
                  {title && <div className="text-sm font-semibold mb-1">{title}</div>}
                   <GangSheet sheetW={g.pieceW} sheetH={g.pieceH} gripper={Number(s.gripper) || 0} area={{ x: Number(s.margin) || 0, y: (Number(s.gripper) || 0) + (Number(s.margin) || 0), w: L.areaW, h: L.areaH }} layout={L} rows={rows} turnLine={g.mode === "wt"} tumbleLine={g.mode === "wtumble"} blankIds={L === g.backLayout ? new Set(g.jobs.filter((j) => j.sides === 1).map((j) => j.id)) : undefined} />
                </div>
              ))}
              {g.mode === "wt" && <p className="text-xs">Work-and-Turn: {g.runs} শিট ছাপুন → কাগজ বাম-ডানে উল্টে (গ্রিপার একই কিনারায়) একই প্লেটে আবার ছাপুন → লাল দাগে কাটুন। প্রতিটা ঘরের সামনে A, পিছনে B পড়বে — তাই উল্টানোর পরের ছবিও একই প্লেট।</p>}
              {g.mode === "wtumble" && <p className="text-xs">Work-and-Tumble (2-Gripper): {g.runs} শিট ছাপুন → কাগজ উপর-নিচে উল্টে (দুই কিনারায় গ্রিপার জায়গা রেখে) একই প্লেটে আবার ছাপুন → লাল দাগে কাটুন। উপরের A-এর পিঠে নিচের 180° উল্টানো B পড়বে।</p>}
              {g.mode === "b2b" && <p className="text-xs">Sheetwise: {g.runs} শিট সামনের প্লেটে ছাপুন → কাগজ উল্টে (গ্রিপার একই কিনারায়) পিছনের আলাদা প্লেট লাগিয়ে আবার ছাপুন। পিছনের ছবি আয়নার মতো উল্টো বসানো, যাতে প্রতিটা কাজের পিঠে ঠিক তার পিছন পড়ে।</p>}
            </div>
             <div className="min-w-0 space-y-5 text-sm order-1 lg:order-2">
               {manual && <div className="overflow-x-auto">
              <table className="w-full">
                <tbody>
                  {g.jobs.map((j) => (
                    <tr key={j.id} className="border-b border-border">
                      <td className="py-1"><span className="inline-block h-3 w-3 rounded mr-1" style={{ background: GANG_COLORS[(idx.get(j.id) ?? 0) % GANG_COLORS.length] }} />{j.name}</td>
                      <td>
                        {manual ? (
                          <span className="inline-flex items-center gap-1">
                            <Button size="icon" variant="outline" className="h-6 w-6" onClick={() => bumpUps(j.id, -1)}><Minus className="h-3 w-3" /></Button>
                            <b>{g.ups[j.id]}</b>
                            <Button size="icon" variant="outline" className="h-6 w-6" onClick={() => bumpUps(j.id, 1)}><Plus className="h-3 w-3" /></Button>
                            ঘর
                          </span>
                        ) : `${g.ups[j.id]} ঘর`}
                      </td>
                      <td>দরকার {j.need.toLocaleString("en-US")}</td>
                      <td>পাবেন {(g.ups[j.id] * g.runs).toLocaleString("en-US")}</td>
                      {manual && manual.length > 1 && (
                        <td>
                          <select className="h-7 rounded-md border border-input bg-background px-1 text-xs" value={gi} onChange={(e) => moveJob(j.id, Number(e.target.value))}>
                            {manual.map((_, i) => <option key={i} value={i}>দল {i + 1}</option>)}
                          </select>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
               </div>}
              {g.sides === 2 && (
                <div className="rounded-md border border-border p-2 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 font-semibold">
                    <span>2 পাশ ছাপা — সামনে {g.colors} রং, পিছনে {g.back} রং</span>
                    <LayoutTip
                      anchor="two-sided"
                      en="Auto Layout compares Sheetwise, Work-and-Turn, and Work-and-Tumble (2-Gripper) in a registration-safe paired grid and picks the cheapest valid plan."
                      bn="অটো লেআউট Sheetwise, Work-and-Turn ও Work-and-Tumble (2-Gripper) তুলনা করে সবচেয়ে সাশ্রয়ী ও রেজিস্ট্রেশন-নিরাপদ পরিকল্পনা বেছে নেয়।"
                    />
                  </div>
                  {manual ? (
                    <div className="flex flex-wrap gap-1">
                      {(["b2b", "wt", "wtumble"] as const).map((md) => (
                        <Button key={md} size="sm" variant={g.mode === md ? "default" : "outline"} onClick={() => setGroupMode(gi, md)}>{modeShort(md, true)}</Button>
                      ))}
                    </div>
                  ) : <div>পদ্ধতি: <b>{modeShort(g.mode, true)}</b></div>}
                  {g.alt && <div className="text-xs text-muted-foreground">{modeShort(g.alt.mode, true)} করলে: {g.alt.plates} প্লেট, {tk(g.alt.total)} ({g.alt.total >= g.total ? `${tk(g.alt.total - g.total)} বেশি` : `${tk(g.total - g.alt.total)} কম`})</div>}
                  {(() => {
                    const one = g.jobs.filter((j) => j.sides === 1);
                    if (!one.length) return g.wtNote ? <div className="text-xs text-destructive">এক প্লেটে দুই পাশ হয় না — {g.wtNote}</div> : null;
                    const two = g.jobs.filter((j) => j.sides !== 1);
                    return <>
                      <div className="rounded-md border-2 border-primary/40 bg-primary/10 p-2 text-xs font-semibold">{one.map((j) => j.name).join(", ")} এক পাশের কাজ — এদের পিছনে কিছু ছাপা হবে না; পিছনের প্লেটে শুধু {two.map((j) => j.name).join(", ")}-এর পিছন।</div>
                      <div className="text-xs text-muted-foreground">এক পাশের কাজ সাথে থাকায় Work-and-Turn / Work-and-Tumble করা যায় না, তাই Sheetwise (আলাদা প্লেট)।</div>
                    </>;
                  })()}
                  <label className="flex w-fit cursor-pointer items-center gap-2 text-xs">
                    <Checkbox checked={!!s.sharedBack} onCheckedChange={(v) => setS({ ...s, sharedBack: v === true })} />
                    সব কাজের পেছনে একই ছাপা? (টিক দিলে পেছনের প্লেট একটাই লাগবে)
                  </label>
                  {manual && isSamePlateMode(g.mode) && !s.sharedBack && <div className="text-xs text-muted-foreground">এক প্লেটে দুই পাশে প্রতিটা কাজের ঘর জোড় লাগে — বিজোড় হলে নিজে এক ঘর বাড়িয়ে নিয়েছি।</div>}
                </div>
              )}

            </div>
          </div>
          </div>
        ))}
         </div>
        {manual && <Button variant="outline" size="sm" onClick={addGroup}><Plus className="h-4 w-4" /> নতুন দল</Button>}
        <div className="mt-3">
        <div className="mt-3">
          <OwnCutBox bn u={UNIT_LABEL_SHORT[unit]} w={s.cutW ?? ""} h={s.cutH ?? ""} status={quickOwnCut(num(s.cutW ?? ""), num(s.cutH ?? ""), num(s.sheetW), num(s.sheetH), machines)} extra={0} onChange={(cutW, cutH) => setS({ ...s, cutW, cutH })} />
          {(s.cutW || s.cutH) && <p className="mt-1 text-[11px] text-muted-foreground">যে মেশিনে এই মাপ ঢোকে না, সেখানে সফটওয়্যারের সেরা কাটিং ধরা হবে।</p>}
        </div>
        </div>
      </StepBox>

      {/* 4. Cutting and prices */}
      <StepBox n={4} tone="price" title="হিসাব ও দাম" hint="ফুল শিট, কাটিং, ছাপা ও প্রতিটা কাজের দাম">
        {plan?.groups.map((g, gi) => (
          <div key={gi} className="space-y-3">
              <ProductionSummary
                title={`দল ${gi + 1} — শিট, কাটিং ও ছাপা`}
                instruction={`ফুল শিট ${s.sheetW}×${s.sheetH}\" → ${g.cutsX}×${g.cutsY} = ${g.parts} ভাগ → ${fmt(g.pieceW)}×${fmt(g.pieceH)}\" ${g.machine.name}-এ যাবে${g.trimmed ? ` (পোলারে ${trimOffText(g.rawW, g.rawH, g.pieceW, g.pieceH)} কেটে)` : ""}`}
                note={g.trimmed ? trimPaperNote(true) : undefined}
                steps={[
                  `কাগজ আনা: বড় শিট ${formatIn(num(s.sheetW), unit)}×${formatIn(num(s.sheetH), unit)} ${UNIT_LABEL_SHORT[unit]} — মোট ${g.fullSheets.toLocaleString("en-US")}টা (${(g.fullSheets / 500).toFixed(2)} রিম)`,
                  `কাটিং: ${g.cutsX}×${g.cutsY} = ${g.parts} ভাগ — প্রতিটা কাটা কাগজ ${formatIn(g.pieceW, unit)}×${formatIn(g.pieceH, unit)} ${UNIT_LABEL_SHORT[unit]}`,
                  `মেশিন: ${g.machine.name} — কাটা কাগজে ${g.layout.placed.length}টা প্রোডাক্ট`,
                  `ছাপার ধরন: ${modeLabel(g.mode, true)}`,
                ]}
                stats={[
                  { label: "মোট বড় শিট কিনতে হবে", value: g.fullSheets.toLocaleString("en-US"), sub: `${(g.fullSheets / 500).toFixed(2)} রিম` },
                  { label: "অতিরিক্ত বড় শিট (ওয়েস্টেজ)", value: Number(s.spare || 0).toLocaleString("en-US"), sub: "মেকরেডি/নষ্ট" },
                  { label: "প্রতিটা বড় শিট থেকে কয়টা কাগজ কাটা যায়", value: `${g.parts} টুকরা` },
                  { label: "কাটিং করা কাগজে কয়টা প্রোডাক্ট বসবে", value: `${g.layout.placed.length} ঘর` },
                  { label: "মেশিনে ছাপার কাগজ", value: g.runs.toLocaleString("en-US") },
                  { label: "মেশিনে যাওয়া কাগজের মাপ", value: `${formatIn(g.pieceW, unit)}×${formatIn(g.pieceH, unit)} ${UNIT_LABEL_SHORT[unit]}` },
                  { label: "মেশিনে মোট ছাপা", value: passText(g.runs, g.passes), sub: g.mode === "single" ? "1 পাশ" : "সামনে + পিছনে" },
                  { label: "মোট প্লেট", value: `${g.plates}টা ${g.machine.name} প্লেট`, sub: `${Math.round(g.impressions / Math.max(1, g.plates))} হাজার ছাপা প্রতি প্লেট` },
                ]}
                prices={plan ? groupPriceRows(s.items, plan, gi, linesTotal, ownOf).rows : []}
                total={plan ? groupPriceRows(s.items, plan, gi, linesTotal, ownOf).total : g.total}
                keepZero
                split={(() => { const m = groupShares(g); return g.jobs.map((j) => { const idx = s.items.findIndex((x) => x.id === j.id); return { label: s.items[idx]?.name || `কাজ ${idx + 1}`, amount: m.get(j.id)?.amount ?? 0 }; }); })()}
              />              <details className="rounded-md border border-border px-2 py-1">
                <summary className="cursor-pointer text-xs font-semibold">বিস্তারিত হিসাব দেখুন</summary>
              <ul className="mt-1 space-y-0.5">
                <li>• কাগজ ছাপা: {g.runs.toLocaleString("en-US")} শিট{g.mode !== "single" ? ` — মেশিনে চলবে ${g.passes.toLocaleString("en-US")} বার (2 পাশ)` : ""}</li>
                <li>• প্লেট: {g.plates} টা{g.mode === "b2b" ? ` (সামনে ${g.colors} + পিছনে ${g.back})` : isSamePlateMode(g.mode) ? " (সামনে-পিছন একই প্লেটে)" : ""} = {tk(g.plate)}</li>
                <li>• প্রতি প্লেট ছাপে: {g.perPlate.toLocaleString("en-US")} বার{isSamePlateMode(g.mode) ? ` (${g.runs.toLocaleString("en-US")} × 2, একই প্লেটে 2 পাশ)` : ""}</li>
                <li>• ছাপা: {g.plates} প্লেট × {Math.round(g.impressions / Math.max(1, g.plates))} হাজার × ৳{Number(g.machine.printRate) || 0} = {tk(g.printing)} (1000-এর কম হলেও পুরো 1000)</li>
                {g.compare.length > 1 && <li className="text-xs text-muted-foreground">কেন এই মেশিন: {g.compare.map((c) => `${c.name}-এ ${tk(c.total)}`).join(", ")}</li>}
              </ul>
              </details>
          </div>
        ))}
        {(() => {
          const shares = productShares(s.items, plan, linesTotal, ownOf);
          const prod = s.items.map((it, i) => {
            const g = plan?.groups.find((x) => x.jobs.some((j) => j.id === it.id));
            const sh = shares.get(it.id)!;
            const pieces = orderNeed(it);
            // Shared all-job costs (cutting, tax...) are split by area across the whole plan.
            return { it, i, g, pct: sh.pct, pieces, share: sh.share + sh.lineShare, lineShare: sh.lineShare, own: sh.own, total: sh.total };
          });
          if (!prod.length) return null;
          return (
            <>
              <JobPriceList rows={prod.map((p) => ({
                id: p.it.id, name: p.it.name || `কাজ ${p.i + 1}`, color: GANG_COLORS[p.i % GANG_COLORS.length], pieces: p.pieces,
                pct: p.pct, sharedBase: (p.g?.total ?? 0) + (p.pct > 0 ? (p.lineShare * 100) / p.pct : 0), shared: p.share,
                ownLines: (p.it.extras ?? []).map((e) => { const c = costLineCalc(e, { pieces: p.pieces }); return { label: e.label, amount: c.amount, note: c.formula || "মোট" }; }).filter((x) => x.amount > 0),
                total: p.total, perPiece: p.pieces > 0 ? p.total / p.pieces : 0,
                unfit: !!plan && !p.g,
              }))} summary={{ sharedLines: linesTotal, profitPct: s.profitPct, extraPct: s.extraPct }} />
            </>
          );
        })()}

      </StepBox>
      </>}

      <section className="overflow-hidden rounded-2xl border-2 border-primary/50 bg-card">
        <div className="border-b-2 border-primary/30 bg-primary/10 px-4 py-3 text-lg font-bold">সব অংশ মিলিয়ে মোট</div>
        <div className="p-4">
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between gap-3"><span>ছাপার অংশ</span><span className="font-semibold">{taka((plan?.total ?? 0) + ownTotal + linesTotal)}</span></div>
            {parts.map((p, i) => <div key={p.id} className="flex items-center justify-between gap-3"><span>{partLabel(p)}</span><span className="font-semibold">{taka(extraResults[i]?.cost?.grandTotal ?? 0)}</span></div>)}
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 border-t-2 border-primary/30 pt-3 font-bold"><span>সর্বমোট</span><span className="text-xl text-primary">{taka((plan?.total ?? 0) + ownTotal + linesTotal + extraTotal)}</span></div>
          <PriceRow label="লাভ" unit="% (খরচের উপর)" value={s.profitPct ?? ""} onChange={(v) => setS({ ...s, profitPct: v })} />
          <PriceRow label="ভ্যাট / বাড়তি %" unit="লাভের পরের দামের উপর" value={s.extraPct ?? ""} onChange={(v) => setS({ ...s, extraPct: v })} />
          <div className="mt-3 flex items-center justify-between rounded-lg bg-primary px-4 py-3 text-primary-foreground"><span className="font-bold">সব মিলিয়ে মোট দাম</span><span className="text-2xl font-extrabold tabular-nums">{taka(sellingPrice((plan?.total ?? 0) + ownTotal + linesTotal + extraTotal, s.profitPct, s.extraPct))}</span></div>
          <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
            {gName.field}
            <Button variant="outline" size="sm" onClick={() => doSave("draft")}><Save className="h-4 w-4" /> ড্রাফট সেভ</Button>
            <Button variant="outline" size="sm" onClick={() => doSave("final")}><Save className="h-4 w-4" /> ফাইনাল সেভ</Button>
            <Button size="sm" onClick={download}><FileDown className="h-4 w-4" /> PDF ডাউনলোড</Button>
          </div>
        </div>
      </section>

      {preview && <PdfPreview data={preview} fileName={fileName} bn onClose={() => setPreview(null)} onDownload={() => { setPreview(null); download(); }} />}
    </div>
  );
}
