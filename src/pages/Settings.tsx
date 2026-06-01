import { useState } from "react";
import { Settings as SettingsIcon, RotateCcw, Save, Check, Plus, Trash2, FileText, Cog, Layers as LayersIcon, Scissors, Package } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  loadRates,
  saveRates,
  DEFAULT_RATES,
  PAPER_LABEL,
  type Rates,
  type PaperKey,
} from "@/lib/brain/rates";
import { DEFAULT_PRESS_TIERS, type PressTier } from "@/lib/brain/pressTiers";
import { PLATE_CLASSES, type PlateClass } from "@/lib/brain/plateClasses";
import { PAPER_CATALOG, type PaperCatalogEntry } from "@/lib/brain/paperCatalog";
import { MACHINES as DEFAULT_MACHINES, SHEETS as DEFAULT_SHEETS, type MachinePreset, type SheetPreset } from "@/lib/imposition";
import { loadPresets, savePresets, DEFAULT_PRODUCT_PRESETS } from "@/lib/settings/productPresetsStore";
import { resetSettings, SETTINGS_VERSION } from "@/lib/settings/store";
import type { AdvisorPreset, AdvisorVariant } from "@/lib/advisor/productPresets";

const inputCls =
  "w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition";

const cellInput = cn(inputCls, "px-2 py-1 text-xs");

const newId = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 7)}`;

export default function Settings() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const [rates, setRates] = useState<Rates>(() => loadRates());
  const [presets, setPresets] = useState<AdvisorPreset[]>(() => loadPresets());
  const [saved, setSaved] = useState(false);

  const update = (patch: Partial<Rates>) => setRates((r) => ({ ...r, ...patch }));
  const updPaper = (k: PaperKey, v: number) =>
    setRates((r) => ({ ...r, paper: { ...r.paper, [k]: v } }));

  const save = () => {
    saveRates(rates);
    savePresets(presets);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };
  const reset = () => {
    // Stage 1: unified reset wipes rates, product presets and tray papers.
    resetSettings();
    setRates(DEFAULT_RATES);
    setPresets(DEFAULT_PRODUCT_PRESETS);
  };

  // Product preset helpers
  const updatePreset = (i: number, patch: Partial<AdvisorPreset>) => {
    const arr = [...presets]; arr[i] = { ...arr[i], ...patch }; setPresets(arr);
  };
  const deletePreset = (i: number) => setPresets(presets.filter((_, idx) => idx !== i));
  const addPreset = () => setPresets([...presets, {
    id: newId("pr"), nameBn: "নতুন প্রোডাক্ট", nameEn: "New Product", emoji: "📦",
    variants: [{ id: newId("v"), label: "5 × 7″", wIn: 5, hIn: 7 }],
    defaultQty: 1000, paper: "offset-80", colors: "1/0", sides: "single",
  }]);
  const resetPresetsLocal = () => setPresets(DEFAULT_PRODUCT_PRESETS);
  const updateVariant = (pi: number, vi: number, patch: Partial<AdvisorVariant>) => {
    const arr = [...presets]; const vs = [...arr[pi].variants];
    vs[vi] = { ...vs[vi], ...patch }; arr[pi] = { ...arr[pi], variants: vs }; setPresets(arr);
  };
  const addVariant = (pi: number) => {
    const arr = [...presets];
    arr[pi] = { ...arr[pi], variants: [...arr[pi].variants, { id: newId("v"), label: "New", wIn: 4, hIn: 6 }] };
    setPresets(arr);
  };
  const deleteVariant = (pi: number, vi: number) => {
    const arr = [...presets];
    arr[pi] = { ...arr[pi], variants: arr[pi].variants.filter((_, x) => x !== vi) };
    setPresets(arr);
  };

  // ============ List helpers (generic CRUD on a custom* array) ============
  const setList = <K extends keyof Rates>(key: K, list: Rates[K]) => update({ [key]: list } as Partial<Rates>);

  const updateTier = (i: number, patch: Partial<PressTier>) => {
    const arr = [...rates.customTiers];
    arr[i] = { ...arr[i], ...patch };
    setList("customTiers", arr);
  };
  const deleteTier = (i: number) => setList("customTiers", rates.customTiers.filter((_, idx) => idx !== i));
  const addTier = () => setList("customTiers", [...rates.customTiers, {
    id: newId("tier"), name_en: "New Press", name_bn: "নতুন মেশিন",
    maxWIn: 20, maxHIn: 28, platePrice: 200, printPer1000: 300,
  }]);
  const resetTiers = () => setList("customTiers", DEFAULT_PRESS_TIERS.map((t) => ({ ...t })));

  const updateMachine = (i: number, patch: Partial<MachinePreset>) => {
    const arr = [...rates.customMachines];
    arr[i] = { ...arr[i], ...patch };
    setList("customMachines", arr);
  };
  const deleteMachine = (i: number) => setList("customMachines", rates.customMachines.filter((_, idx) => idx !== i));
  const addMachine = () => setList("customMachines", [...rates.customMachines, {
    id: newId("mc"), name: "New Machine", printArea: [20, 28], gripper: 0.5,
  }]);
  const resetMachines = () => setList("customMachines", DEFAULT_MACHINES.map((m) => ({ ...m, printArea: [...m.printArea] as [number, number] })));

  const updateSheet = (i: number, patch: Partial<SheetPreset>) => {
    const arr = [...rates.customSheets];
    arr[i] = { ...arr[i], ...patch };
    setList("customSheets", arr);
  };
  const deleteSheet = (i: number) => setList("customSheets", rates.customSheets.filter((_, idx) => idx !== i));
  const addSheet = () => setList("customSheets", [...rates.customSheets, {
    id: newId("sh"), label: "New sheet", w: 22, h: 28,
  }]);
  const resetSheets = () => setList("customSheets", DEFAULT_SHEETS.map((s) => ({ ...s })));

  const updatePlate = (i: number, patch: Partial<PlateClass>) => {
    const arr = [...rates.customPlateClasses];
    arr[i] = { ...arr[i], ...patch };
    setList("customPlateClasses", arr);
  };
  const deletePlate = (i: number) => setList("customPlateClasses", rates.customPlateClasses.filter((_, idx) => idx !== i));
  const addPlate = () => setList("customPlateClasses", [...rates.customPlateClasses, {
    id: newId("pl"), name_en: "New Plate", name_bn: "নতুন প্লেট",
    widthIn: 20, heightIn: 28, widthMm: 508, heightMm: 711,
    pressTier: "medium", defaultPrice: 200,
  }]);
  const resetPlates = () => setList("customPlateClasses", PLATE_CLASSES.map((p) => ({ ...p })));

  const updatePaper = (i: number, patch: Partial<PaperCatalogEntry>) => {
    const arr = [...rates.customPaperCatalog];
    arr[i] = { ...arr[i], ...patch };
    setList("customPaperCatalog", arr);
  };
  const deletePaper = (i: number) => setList("customPaperCatalog", rates.customPaperCatalog.filter((_, idx) => idx !== i));
  const addPaper = () => setList("customPaperCatalog", [...rates.customPaperCatalog, {
    id: newId("pp"), name_en: "New Paper", name_bn: "নতুন কাগজ",
    sizes: [{ wIn: 22, hIn: 28 }], gsm: [],
  }]);
  const resetPapers = () => setList("customPaperCatalog", PAPER_CATALOG.map((p) => ({ ...p, sizes: p.sizes.map((s) => ({ ...s })), gsm: [...p.gsm] })));

  // ===========================================================

  const SectionHeader = ({ title, subtitle, onReset, onAdd }: { title: string; subtitle?: string; onReset?: () => void; onAdd?: () => void }) => (
    <div className="flex items-start justify-between gap-3 mb-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">{title}</p>
        {subtitle && <p className="text-[11px] text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {onReset && (
          <button onClick={onReset} className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground hover:bg-muted transition">
            <RotateCcw className="h-3 w-3" /> {bn ? "ডিফল্ট" : "Reset"}
          </button>
        )}
        {onAdd && (
          <button onClick={onAdd} className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-1 text-[11px] font-semibold text-primary hover:bg-primary/20 transition">
            <Plus className="h-3 w-3" /> {bn ? "নতুন" : "Add"}
          </button>
        )}
      </div>
    </div>
  );

  const RowDelete = ({ onClick }: { onClick: () => void }) => (
    <button onClick={onClick} className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition" title={bn ? "মুছে ফেলো" : "Delete"}>
      <Trash2 className="h-3.5 w-3.5" />
    </button>
  );

  return (
    <div className={cn("container py-6 md:py-10 max-w-4xl", bn && "font-bn")}>
      <div className="flex items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
            <SettingsIcon className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
              {bn ? "প্রেস রেট সেটিংস" : "Press Rate Settings"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {bn
                ? "তোমার প্রেসের আসল রেট, মেশিন ও কাগজ যোগ-বদল-মুছে নাও।"
                : "Add, edit and delete your real machines, sheets and rates."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex items-center rounded-md border border-border bg-muted/40 px-2 py-1 text-[10px] font-medium text-muted-foreground" title="Unified settings store version">
            v{SETTINGS_VERSION}
          </span>
          <button onClick={reset} className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition">
            <RotateCcw className="h-3.5 w-3.5" />
            {bn ? "সব ডিফল্ট" : "Reset All"}
          </button>
        </div>
      </div>

      <div className="space-y-5">
        <Tabs defaultValue="paper" className="w-full">
          <TabsList className="w-full grid grid-cols-2 md:grid-cols-5 h-auto gap-1 bg-muted/40 p-1">
            <TabsTrigger value="paper" className="gap-1.5 text-xs"><FileText className="h-3.5 w-3.5" />{bn ? "বেস রেট" : "Base Rates"}</TabsTrigger>
            <TabsTrigger value="press" className="gap-1.5 text-xs"><Cog className="h-3.5 w-3.5" />{bn ? "প্রেস ও মেশিন" : "Press & Machine"}</TabsTrigger>
            <TabsTrigger value="catalog" className="gap-1.5 text-xs"><LayersIcon className="h-3.5 w-3.5" />{bn ? "ক্যাটালগ + দাম" : "Detail Catalog"}</TabsTrigger>
            <TabsTrigger value="finish" className="gap-1.5 text-xs"><Scissors className="h-3.5 w-3.5" />{bn ? "কস্ট ও ফিনিশিং" : "Cost & Finish"}</TabsTrigger>
            <TabsTrigger value="presets" className="gap-1.5 text-xs"><Package className="h-3.5 w-3.5" />{bn ? "প্রোডাক্ট" : "Products"}</TabsTrigger>
          </TabsList>

          <TabsContent value="paper" className="space-y-5 mt-5">
        {/* Paper rates — fallback / reference */}
        <div className="rounded-xl border border-border bg-surface/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-1">
            {bn ? "কাগজের বেস রেট (৳ / 23×36 শিট)" : "Paper base rate (৳ per 23×36 sheet)"}
          </p>
          <p className="text-[11px] text-muted-foreground mb-3">
            {bn
              ? "নিচের 'কাগজ ক্যাটালগ' এ প্রতি সাইজ-GSM-এর আলাদা দাম বসালে সেটাই priority পাবে। এই বেস রেট খালি fallback (এলাকা অনুপাতে স্কেল হয়)।"
              : "If you fill per-size × per-GSM prices in the Paper Catalog below, those win. This base rate is a fallback (area-scaled for other sheet sizes)."}
          </p>
          <div className="grid sm:grid-cols-2 gap-3">
            {(Object.keys(PAPER_LABEL) as PaperKey[]).map((k) => (
              <label key={k} className="block">
                <span className="text-[11px] font-medium text-muted-foreground">
                  {bn ? PAPER_LABEL[k].bn : PAPER_LABEL[k].en}
                </span>
                <div className="mt-1 flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">৳</span>
                  <input type="number" className={inputCls} value={rates.paper[k]} onChange={(e) => updPaper(k, +e.target.value || 0)} />
                </div>
              </label>
            ))}
          </div>
        </div>


        {/* Plate */}
        <div className="rounded-xl border border-border bg-surface/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">
            {bn ? "প্লেট রেট (৳ / প্লেট)" : "Plate rates (৳ per plate)"}
          </p>
          <div className="grid grid-cols-3 gap-3">
            {(["small", "medium", "large"] as const).map((s) => (
              <label key={s} className="block">
                <span className="text-[11px] font-medium text-muted-foreground capitalize">
                  {bn ? (s === "small" ? "ছোট" : s === "medium" ? "মাঝারি" : "বড়") : s}
                </span>
                <input type="number" className={cn(inputCls, "mt-1")} value={rates.plate[s]} onChange={(e) => update({ plate: { ...rates.plate, [s]: +e.target.value || 0 } })} />
              </label>
            ))}
          </div>
        </div>
          </TabsContent>

          <TabsContent value="press" className="space-y-5 mt-5">
        {/* Press Tier Rates — fully editable */}
        <div className="rounded-xl border border-border bg-surface/60 p-4">
          <SectionHeader
            title={bn ? "প্রেস টায়ার (GTO / Demai / DC / Double Demai ...)" : "Press Tiers (GTO / Demai / DC / Double Demai ...)"}
            subtitle={bn ? "মেশিনের নাম, সর্বোচ্চ সাইজ ও রেট — সব বদলানো যাবে। নতুন মেশিন যোগ করো / পুরনো মুছে দাও।" : "Edit name, max size and rates. Add or delete tiers as needed."}
            onReset={resetTiers}
            onAdd={addTier}
          />
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="text-left py-1.5 pr-2 font-medium">{bn ? "নাম (বাংলা)" : "Name (BN)"}</th>
                  <th className="text-left py-1.5 px-2 font-medium">{bn ? "নাম (ইংরেজি)" : "Name (EN)"}</th>
                  <th className="text-left py-1.5 px-2 font-medium">{bn ? "সর্বোচ্চ W″" : "Max W″"}</th>
                  <th className="text-left py-1.5 px-2 font-medium">{bn ? "সর্বোচ্চ H″" : "Max H″"}</th>
                  <th className="text-right py-1.5 px-2 font-medium">{bn ? "প্লেট ৳" : "Plate ৳"}</th>
                  <th className="text-right py-1.5 px-2 font-medium">{bn ? "প্রিন্ট ৳/১০০০" : "Print ৳/1000"}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rates.customTiers.map((t, i) => (
                  <tr key={t.id} className="border-b border-border/50">
                    <td className="py-1 pr-2"><input className={cellInput} value={t.name_bn} onChange={(e) => updateTier(i, { name_bn: e.target.value })} /></td>
                    <td className="py-1 px-2"><input className={cellInput} value={t.name_en} onChange={(e) => updateTier(i, { name_en: e.target.value })} /></td>
                    <td className="py-1 px-2"><input type="number" step="0.1" className={cn(cellInput, "w-16 tabular-nums")} value={t.maxWIn} onChange={(e) => updateTier(i, { maxWIn: +e.target.value || 0 })} /></td>
                    <td className="py-1 px-2"><input type="number" step="0.1" className={cn(cellInput, "w-16 tabular-nums")} value={t.maxHIn} onChange={(e) => updateTier(i, { maxHIn: +e.target.value || 0 })} /></td>
                    <td className="py-1 px-2"><input type="number" className={cn(cellInput, "w-20 text-right tabular-nums")} value={t.platePrice} onChange={(e) => updateTier(i, { platePrice: +e.target.value || 0 })} /></td>
                    <td className="py-1 px-2"><input type="number" className={cn(cellInput, "w-20 text-right tabular-nums")} value={t.printPer1000} onChange={(e) => updateTier(i, { printPer1000: +e.target.value || 0 })} /></td>
                    <td className="py-1 pl-1"><RowDelete onClick={() => deleteTier(i)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Calculator Machines */}
        <div className="rounded-xl border border-border bg-surface/60 p-4">
          <SectionHeader
            title={bn ? "ক্যালকুলেটর মেশিন (Imposition)" : "Calculator Machines (Imposition)"}
            subtitle={bn ? "/calculator-এ যেই মেশিন dropdown-এ দেখায় — এখানে edit / add / delete করো।" : "Machines shown in /calculator dropdown — edit / add / delete here."}
            onReset={resetMachines}
            onAdd={addMachine}
          />
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="text-left py-1.5 pr-2 font-medium">{bn ? "নাম" : "Name"}</th>
                  <th className="text-left py-1.5 px-2 font-medium">{bn ? "প্রিন্ট W″" : "Print W″"}</th>
                  <th className="text-left py-1.5 px-2 font-medium">{bn ? "প্রিন্ট H″" : "Print H″"}</th>
                  <th className="text-left py-1.5 px-2 font-medium">{bn ? "গ্রিপার″" : "Gripper″"}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rates.customMachines.map((m, i) => (
                  <tr key={m.id} className="border-b border-border/50">
                    <td className="py-1 pr-2"><input className={cellInput} value={m.name} onChange={(e) => updateMachine(i, { name: e.target.value })} /></td>
                    <td className="py-1 px-2"><input type="number" step="0.1" className={cn(cellInput, "w-20 tabular-nums")} value={m.printArea[0]} onChange={(e) => updateMachine(i, { printArea: [+e.target.value || 0, m.printArea[1]] })} /></td>
                    <td className="py-1 px-2"><input type="number" step="0.1" className={cn(cellInput, "w-20 tabular-nums")} value={m.printArea[1]} onChange={(e) => updateMachine(i, { printArea: [m.printArea[0], +e.target.value || 0] })} /></td>
                    <td className="py-1 px-2"><input type="number" step="0.1" className={cn(cellInput, "w-16 tabular-nums")} value={m.gripper} onChange={(e) => updateMachine(i, { gripper: +e.target.value || 0 })} /></td>
                    <td className="py-1 pl-1"><RowDelete onClick={() => deleteMachine(i)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Calculator Sheets */}
        <div className="rounded-xl border border-border bg-surface/60 p-4">
          <SectionHeader
            title={bn ? "ক্যালকুলেটর শিট সাইজ" : "Calculator Sheet Sizes"}
            subtitle={bn ? "/calculator-এ শিট dropdown-এর জন্য preset সাইজ।" : "Sheet presets shown in /calculator dropdown."}
            onReset={resetSheets}
            onAdd={addSheet}
          />
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="text-left py-1.5 pr-2 font-medium">{bn ? "লেবেল" : "Label"}</th>
                  <th className="text-left py-1.5 px-2 font-medium">W″</th>
                  <th className="text-left py-1.5 px-2 font-medium">H″</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rates.customSheets.map((s, i) => (
                  <tr key={s.id} className="border-b border-border/50">
                    <td className="py-1 pr-2"><input className={cellInput} value={s.label} onChange={(e) => updateSheet(i, { label: e.target.value })} /></td>
                    <td className="py-1 px-2"><input type="number" step="0.1" className={cn(cellInput, "w-20 tabular-nums")} value={s.w} onChange={(e) => updateSheet(i, { w: +e.target.value || 0 })} /></td>
                    <td className="py-1 px-2"><input type="number" step="0.1" className={cn(cellInput, "w-20 tabular-nums")} value={s.h} onChange={(e) => updateSheet(i, { h: +e.target.value || 0 })} /></td>
                    <td className="py-1 pl-1"><RowDelete onClick={() => deleteSheet(i)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
          </TabsContent>

          <TabsContent value="catalog" className="space-y-5 mt-5">
        {/* BD Plate Class — fully editable */}
        <div className="rounded-xl border border-border bg-surface/60 p-4">
          <SectionHeader
            title={bn ? "BD প্লেট ক্লাস (সমিতি রেট)" : "BD Plate Class (Samity rate list)"}
            subtitle={bn ? "নাম, ইঞ্চি সাইজ, mm ও দাম — সব edit করো।" : "Edit name, inch & mm size, and price."}
            onReset={resetPlates}
            onAdd={addPlate}
          />
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="text-left py-1.5 pr-2 font-medium">{bn ? "নাম" : "Name"}</th>
                  <th className="text-left py-1.5 px-2 font-medium">W″</th>
                  <th className="text-left py-1.5 px-2 font-medium">H″</th>
                  <th className="text-left py-1.5 px-2 font-medium">W mm</th>
                  <th className="text-left py-1.5 px-2 font-medium">H mm</th>
                  <th className="text-left py-1.5 px-2 font-medium">Tier</th>
                  <th className="text-right py-1.5 px-2 font-medium">৳</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rates.customPlateClasses.map((p, i) => (
                  <tr key={p.id} className="border-b border-border/50">
                    <td className="py-1 pr-2">
                      <input className={cn(cellInput, "mb-1")} value={p.name_bn} onChange={(e) => updatePlate(i, { name_bn: e.target.value })} placeholder="বাংলা" />
                      <input className={cellInput} value={p.name_en} onChange={(e) => updatePlate(i, { name_en: e.target.value })} placeholder="English" />
                    </td>
                    <td className="py-1 px-2"><input type="number" step="0.1" className={cn(cellInput, "w-16 tabular-nums")} value={p.widthIn} onChange={(e) => updatePlate(i, { widthIn: +e.target.value || 0 })} /></td>
                    <td className="py-1 px-2"><input type="number" step="0.1" className={cn(cellInput, "w-16 tabular-nums")} value={p.heightIn} onChange={(e) => updatePlate(i, { heightIn: +e.target.value || 0 })} /></td>
                    <td className="py-1 px-2"><input type="number" className={cn(cellInput, "w-16 tabular-nums")} value={p.widthMm} onChange={(e) => updatePlate(i, { widthMm: +e.target.value || 0 })} /></td>
                    <td className="py-1 px-2"><input type="number" className={cn(cellInput, "w-16 tabular-nums")} value={p.heightMm} onChange={(e) => updatePlate(i, { heightMm: +e.target.value || 0 })} /></td>
                    <td className="py-1 px-2">
                      <select className={cn(cellInput, "w-20")} value={p.pressTier} onChange={(e) => updatePlate(i, { pressTier: e.target.value as PlateClass["pressTier"] })}>
                        <option value="small">small</option>
                        <option value="medium">medium</option>
                        <option value="big">big</option>
                      </select>
                    </td>
                    <td className="py-1 px-2"><input type="number" className={cn(cellInput, "w-20 text-right tabular-nums")} value={p.defaultPrice} onChange={(e) => updatePlate(i, { defaultPrice: +e.target.value || 0 })} /></td>
                    <td className="py-1 pl-1"><RowDelete onClick={() => deletePlate(i)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* BD Paper Catalog — fully editable */}
        <div className="rounded-xl border border-border bg-surface/60 p-4">
          <SectionHeader
            title={bn ? "BD কাগজ ক্যাটালগ" : "BD Paper Catalog"}
            subtitle={bn ? "কাগজের নাম, সব সাইজ (W×H, লেবেল) ও GSM তালিকা edit করো।" : "Edit paper name, sizes (W×H, label) and GSM list."}
            onReset={resetPapers}
            onAdd={addPaper}
          />
          <div className="space-y-3">
            {rates.customPaperCatalog.map((p, i) => (
              <div key={p.id} className="rounded-lg border border-border/60 bg-background/40 p-3">
                <div className="flex items-start gap-2 mb-2">
                  <div className="flex-1 grid grid-cols-2 gap-2">
                    <input className={cellInput} value={p.name_bn} onChange={(e) => updatePaper(i, { name_bn: e.target.value })} placeholder={bn ? "বাংলা নাম" : "Bangla name"} />
                    <input className={cellInput} value={p.name_en} onChange={(e) => updatePaper(i, { name_en: e.target.value })} placeholder="English name" />
                  </div>
                  <RowDelete onClick={() => deletePaper(i)} />
                </div>

                {/* Sizes */}
                <div className="mb-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-semibold uppercase text-muted-foreground">{bn ? "সাইজ" : "Sizes"}</span>
                    <button
                      onClick={() => updatePaper(i, { sizes: [...p.sizes, { wIn: 22, hIn: 28 }] })}
                      className="inline-flex items-center gap-1 text-[10px] font-semibold text-primary hover:underline"
                    >
                      <Plus className="h-3 w-3" /> {bn ? "সাইজ যোগ" : "Add size"}
                    </button>
                  </div>
                  <div className="space-y-1">
                    {p.sizes.map((s, si) => (
                      <div key={si} className="flex items-center gap-1.5">
                        <input type="number" step="0.1" className={cn(cellInput, "w-16 tabular-nums")} value={s.wIn} onChange={(e) => {
                          const next = [...p.sizes]; next[si] = { ...next[si], wIn: +e.target.value || 0 };
                          updatePaper(i, { sizes: next });
                        }} />
                        <span className="text-xs text-muted-foreground">×</span>
                        <input type="number" step="0.1" className={cn(cellInput, "w-16 tabular-nums")} value={s.hIn} onChange={(e) => {
                          const next = [...p.sizes]; next[si] = { ...next[si], hIn: +e.target.value || 0 };
                          updatePaper(i, { sizes: next });
                        }} />
                        <input className={cn(cellInput, "flex-1")} placeholder={bn ? "লেবেল (ঐচ্ছিক)" : "label (optional)"} value={s.label ?? ""} onChange={(e) => {
                          const next = [...p.sizes]; next[si] = { ...next[si], label: e.target.value || undefined };
                          updatePaper(i, { sizes: next });
                        }} />
                        <button onClick={() => updatePaper(i, { sizes: p.sizes.filter((_, x) => x !== si) })} className="text-muted-foreground hover:text-destructive">
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* GSM */}
                <div>
                  <span className="text-[10px] font-semibold uppercase text-muted-foreground">GSM</span>
                  <input
                    className={cn(cellInput, "mt-1")}
                    value={p.gsm.join(", ")}
                    onChange={(e) => updatePaper(i, {
                      gsm: e.target.value.split(",").map((v) => parseInt(v.trim(), 10)).filter((v) => Number.isFinite(v)),
                    })}
                    placeholder={bn ? "যেমন: 80, 100, 120" : "e.g. 80, 100, 120"}
                  />
                </div>

                {/* Per-size × per-GSM price matrix (SSoT) */}
                {p.sizes.length > 0 && p.gsm.length > 0 && (
                  <div className="mt-3">
                    <p className="text-[10px] font-semibold uppercase text-muted-foreground mb-1">
                      {bn ? "প্রতি সাইজ × GSM দাম (৳ / শিট)" : "Price per size × GSM (৳ / sheet)"}
                    </p>
                    <div className="overflow-x-auto rounded-md border border-border/60">
                      <table className="w-full text-[11px]">
                        <thead className="bg-muted/30">
                          <tr>
                            <th className="text-left py-1 px-2 font-medium text-muted-foreground">{bn ? "সাইজ" : "Size"}</th>
                            {p.gsm.map((g) => (
                              <th key={g} className="text-right py-1 px-2 font-medium text-muted-foreground">{g}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {p.sizes.map((s, si) => (
                            <tr key={si} className="border-t border-border/40">
                              <td className="py-1 px-2 whitespace-nowrap font-mono tabular-nums">
                                {s.wIn}×{s.hIn}{s.label ? ` (${s.label})` : ""}
                              </td>
                              {p.gsm.map((g) => (
                                <td key={g} className="py-1 px-1">
                                  <input
                                    type="number"
                                    className={cn(cellInput, "w-16 text-right tabular-nums")}
                                    value={s.prices?.[g] ?? ""}
                                    placeholder="—"
                                    onChange={(e) => {
                                      const v = parseFloat(e.target.value);
                                      const nextSizes = [...p.sizes];
                                      const cur = { ...(nextSizes[si].prices ?? {}) };
                                      if (!Number.isFinite(v) || v <= 0) delete cur[g];
                                      else cur[g] = v;
                                      nextSizes[si] = { ...nextSizes[si], prices: cur };
                                      updatePaper(i, { sizes: nextSizes });
                                    }}
                                  />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      {bn
                        ? "খালি = এই সাইজ-GSM সেট নাই → বেস রেট থেকে এলাকা-অনুপাতে স্কেল হবে।"
                        : "Blank = not stocked at this size/GSM → falls back to area-scaled base rate."}
                    </p>
                  </div>
                )}

              </div>
            ))}
          </div>
        </div>
          </TabsContent>

          <TabsContent value="finish" className="space-y-5 mt-5">
        {/* Impression */}
        <div className="rounded-xl border border-border bg-surface/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">
            {bn ? "ইম্প্রেশন রেট (৳ / ১০০০ ছাপ)" : "Impression rate (৳ per 1000 impressions)"}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] font-medium text-muted-foreground">{bn ? "ছোট প্রেস (SORM / GTO)" : "Small press (SORM / GTO)"}</span>
              <input type="number" className={cn(inputCls, "mt-1")} value={rates.impression.small} onChange={(e) => update({ impression: { ...rates.impression, small: +e.target.value || 0 } })} />
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-muted-foreground">{bn ? "বড় প্রেস (Heidelberg 4-color)" : "Big press (Heidelberg 4-color)"}</span>
              <input type="number" className={cn(inputCls, "mt-1")} value={rates.impression.big} onChange={(e) => update({ impression: { ...rates.impression, big: +e.target.value || 0 } })} />
            </label>
          </div>
        </div>

        {/* Wastage & cutting */}
        <div className="rounded-xl border border-border bg-surface/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">{bn ? "কাটিং ও ওয়েস্টেজ" : "Cutting & Wastage"}</p>
          <div className="grid sm:grid-cols-3 gap-3">
            <label className="block">
              <span className="text-[11px] font-medium text-muted-foreground">{bn ? "কাটিং ৳ / ১০০ শিট" : "Cutting ৳ / 100 sheets"}</span>
              <input type="number" className={cn(inputCls, "mt-1")} value={rates.cutting} onChange={(e) => update({ cutting: +e.target.value || 0 })} />
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-muted-foreground">{bn ? "মেকরেডি ওয়েস্ট (শিট)" : "Makeready waste (sheets)"}</span>
              <input type="number" className={cn(inputCls, "mt-1")} value={rates.makereadyWastage} onChange={(e) => update({ makereadyWastage: +e.target.value || 0 })} />
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-muted-foreground">{bn ? "রান ওয়েস্ট %" : "Run waste %"}</span>
              <input type="number" step="0.1" className={cn(inputCls, "mt-1")} value={(rates.runWastagePct * 100).toFixed(1)} onChange={(e) => update({ runWastagePct: (+e.target.value || 0) / 100 })} />
            </label>
          </div>
        </div>

        {/* Finishing rates */}
        <div className="rounded-xl border border-border bg-surface/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">{bn ? "ফিনিশিং রেট" : "Finishing rates"}</p>
          <div className="grid sm:grid-cols-2 gap-3">
            {([
              ["laminationGloss", bn ? "ল্যামি গ্লস ৳/শিট" : "Lamination Gloss ৳/sheet"],
              ["laminationMatte", bn ? "ল্যামি ম্যাট ৳/শিট" : "Lamination Matte ৳/sheet"],
              ["uvFull", bn ? "ফুল UV ৳/শিট" : "Full UV ৳/sheet"],
              ["spotUv", bn ? "স্পট UV ৳/শিট" : "Spot UV ৳/sheet"],
              ["spotUvSetup", bn ? "স্পট UV সেটআপ ৳" : "Spot UV setup ৳"],
              ["foil", bn ? "ফয়েল ৳/শিট" : "Foil ৳/sheet"],
              ["foilSetup", bn ? "ফয়েল সেটআপ ৳" : "Foil setup ৳"],
              ["dieCut", bn ? "ডাই-কাট ৳/শিট" : "Die-Cut ৳/sheet"],
              ["dieCutSetup", bn ? "ডাই-কাট সেটআপ ৳" : "Die-Cut setup ৳"],
              ["packagingPer100", bn ? "প্যাকেজিং ৳/১০০ পিস" : "Packaging ৳/100 pcs"],
              ["carrying", bn ? "ক্যারিং ৳ (ফ্ল্যাট)" : "Carrying ৳ (flat)"],
            ] as const).map(([k, label]) => (
              <label key={k} className="block">
                <span className="text-[11px] font-medium text-muted-foreground">{label}</span>
                <input type="number" step="0.1" className={cn(inputCls, "mt-1")} value={rates.finishing[k]} onChange={(e) => update({ finishing: { ...rates.finishing, [k]: +e.target.value || 0 } })} />
              </label>
            ))}
          </div>
        </div>

        {/* Stage 8 — Job page finishing chips (per-piece / per-sheet / per-job) */}
        <JobFinishingRatesEditor bn={bn} />

        {/* Margins */}
        <div className="rounded-xl border border-border bg-surface/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">{bn ? "ডিফল্ট প্রফিট ও VAT" : "Default Profit & VAT"}</p>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] font-medium text-muted-foreground">{bn ? "প্রফিট %" : "Profit %"}</span>
              <input type="number" step="0.5" className={cn(inputCls, "mt-1")} value={rates.margins.defaultProfitPct} onChange={(e) => update({ margins: { ...rates.margins, defaultProfitPct: +e.target.value || 0 } })} />
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-muted-foreground">VAT %</span>
              <input type="number" step="0.5" className={cn(inputCls, "mt-1")} value={rates.margins.defaultVatPct} onChange={(e) => update({ margins: { ...rates.margins, defaultVatPct: +e.target.value || 0 } })} />
            </label>
          </div>
        </div>
          </TabsContent>

          <TabsContent value="presets" className="space-y-5 mt-5">
            <div className="rounded-xl border border-border bg-surface/60 p-4">
              <SectionHeader
                title={bn ? "প্রোডাক্ট প্রিসেট (Smart Advisor / Calculator)" : "Product Presets (Smart Advisor / Calculator)"}
                subtitle={bn ? "প্রতিটি প্রোডাক্টের নাম, ইমোজি, সাইজ-ভ্যারিয়েন্ট, ডিফল্ট কোয়ান্টিটি ও কাগজ এডিট করো।" : "Edit product name, emoji, size variants, default qty and paper for each preset."}
                onReset={resetPresetsLocal}
                onAdd={addPreset}
              />
              <div className="space-y-3">
                {presets.map((p, pi) => (
                  <div key={p.id} className="rounded-lg border border-border/60 bg-background/40 p-3">
                    <div className="flex items-start gap-2 mb-2">
                      <input className={cn(cellInput, "w-12 text-center text-lg")} value={p.emoji} onChange={(e) => updatePreset(pi, { emoji: e.target.value })} />
                      <div className="flex-1 grid grid-cols-2 gap-2">
                        <input className={cellInput} value={p.nameBn} onChange={(e) => updatePreset(pi, { nameBn: e.target.value })} placeholder={bn ? "বাংলা নাম" : "Bangla name"} />
                        <input className={cellInput} value={p.nameEn} onChange={(e) => updatePreset(pi, { nameEn: e.target.value })} placeholder="English name" />
                      </div>
                      <RowDelete onClick={() => deletePreset(pi)} />
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-2">
                      <label className="block">
                        <span className="text-[10px] text-muted-foreground">{bn ? "ডিফল্ট কোয়ান্টিটি" : "Default Qty"}</span>
                        <input type="number" className={cn(cellInput, "mt-0.5 w-full")} value={p.defaultQty} onChange={(e) => updatePreset(pi, { defaultQty: +e.target.value || 0 })} />
                      </label>
                      <label className="block">
                        <span className="text-[10px] text-muted-foreground">{bn ? "কাগজ" : "Paper"}</span>
                        <select className={cn(cellInput, "mt-0.5 w-full")} value={p.paper} onChange={(e) => updatePreset(pi, { paper: e.target.value as PaperKey })}>
                          {(Object.keys(PAPER_LABEL) as PaperKey[]).map((k) => (
                            <option key={k} value={k}>{bn ? PAPER_LABEL[k].bn : PAPER_LABEL[k].en}</option>
                          ))}
                        </select>
                      </label>
                      <label className="block">
                        <span className="text-[10px] text-muted-foreground">{bn ? "কালার" : "Colors"}</span>
                        <select className={cn(cellInput, "mt-0.5 w-full")} value={p.colors} onChange={(e) => updatePreset(pi, { colors: e.target.value as AdvisorPreset["colors"] })}>
                          {(["1/0","1/1","2/0","2/2","4/0","4/1","4/2","4/4"] as const).map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </label>
                      <label className="block">
                        <span className="text-[10px] text-muted-foreground">{bn ? "সাইড" : "Sides"}</span>
                        <select className={cn(cellInput, "mt-0.5 w-full")} value={p.sides} onChange={(e) => updatePreset(pi, { sides: e.target.value as AdvisorPreset["sides"] })}>
                          <option value="single">{bn ? "একপাশ" : "single"}</option>
                          <option value="both">{bn ? "দুইপাশ" : "both"}</option>
                        </select>
                      </label>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-semibold uppercase text-muted-foreground">{bn ? "সাইজ ভ্যারিয়েন্ট" : "Size Variants"}</span>
                        <button onClick={() => addVariant(pi)} className="inline-flex items-center gap-1 text-[10px] font-semibold text-primary hover:underline">
                          <Plus className="h-3 w-3" /> {bn ? "যোগ" : "Add"}
                        </button>
                      </div>
                      <div className="space-y-1">
                        {p.variants.map((v, vi) => (
                          <div key={v.id} className="flex items-center gap-1.5">
                            <input className={cn(cellInput, "flex-1")} value={v.label} onChange={(e) => updateVariant(pi, vi, { label: e.target.value })} placeholder={bn ? "লেবেল" : "label"} />
                            <input type="number" step="0.1" className={cn(cellInput, "w-16 tabular-nums")} value={v.wIn} onChange={(e) => updateVariant(pi, vi, { wIn: +e.target.value || 0 })} />
                            <span className="text-xs text-muted-foreground">×</span>
                            <input type="number" step="0.1" className={cn(cellInput, "w-16 tabular-nums")} value={v.hIn} onChange={(e) => updateVariant(pi, vi, { hIn: +e.target.value || 0 })} />
                            <button onClick={() => deleteVariant(pi, vi)} className="text-muted-foreground hover:text-destructive">
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <div className="flex items-center gap-3 sticky bottom-3 z-10 bg-background/95 backdrop-blur border border-border rounded-lg p-3 shadow-lg">
          <button onClick={save} className="inline-flex items-center gap-2 rounded-lg bg-gradient-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-95 transition">
            {saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            {saved ? (bn ? "সেভ হয়েছে" : "Saved") : bn ? "সেভ করো" : "Save all"}
          </button>
          <p className="text-xs text-muted-foreground">
            {bn ? "Browser এ save হবে — login লাগবে না।" : "Saved in your browser — no login needed."}
          </p>
        </div>
      </div>
    </div>
  );
}

// ── Stage 8 — Job-page finishing rates editor ─────────────────────────
import {
  DEFAULT_FINISHING_RATES,
  FINISHING_LABELS,
  FINISHING_ORDER,
  loadFinishingRates,
  saveFinishingRates,
  type FinishingRate,
  type FinishingBasis,
  type FinishingType,
} from "@/lib/job/finishing";
import { useEffect as useEffectFin, useState as useStateFin } from "react";
import { toast as toastFin } from "sonner";

function JobFinishingRatesEditor({ bn }: { bn: boolean }) {
  const [finRates, setFinRates] = useStateFin<FinishingRate[]>(() => loadFinishingRates());

  useEffectFin(() => {
    setFinRates(loadFinishingRates());
  }, []);

  const updateRow = (type: FinishingType, patch: Partial<Omit<FinishingRate, "type">>) => {
    setFinRates((prev) => prev.map((r) => (r.type === type ? { ...r, ...patch } : r)));
  };

  const saveAll = () => {
    saveFinishingRates(finRates);
    toastFin.success(bn ? "ফিনিশিং রেট সেভ হয়েছে" : "Finishing rates saved");
  };

  const resetAll = () => {
    setFinRates(DEFAULT_FINISHING_RATES);
  };

  const basisLabel = (b: FinishingBasis) =>
    b === "per_piece" ? (bn ? "পিস" : "Piece")
      : b === "per_sheet" ? (bn ? "শিট" : "Sheet")
      : bn ? "জব" : "Job";

  return (
    <div className="rounded-xl border border-border bg-surface/60 p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">
            {bn ? "জব পেজের ফিনিশিং চিপ রেট" : "Job page finishing chip rates"}
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            {bn ? "/job পেজের প্রতিটি জব-এ চিপ হিসেবে দেখা যাবে।" : "Used by the chip selector on the /job page."}
          </p>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={resetAll}
            className="rounded-md border border-border bg-background px-2.5 py-1 text-[11px] font-semibold hover:bg-muted"
          >
            {bn ? "ডিফল্ট" : "Defaults"}
          </button>
          <button
            type="button"
            onClick={saveAll}
            className="rounded-md bg-primary text-primary-foreground px-2.5 py-1 text-[11px] font-semibold hover:bg-primary/90"
          >
            {bn ? "সেভ" : "Save"}
          </button>
        </div>
      </div>
      <div className="overflow-x-auto rounded-md border border-border">
        <table className="w-full text-xs">
          <thead className="bg-muted/40">
            <tr className="text-[10px] uppercase tracking-wider text-muted-foreground">
              <th className="text-left px-2 py-1.5">{bn ? "নাম" : "Name"}</th>
              <th className="text-right px-2 py-1.5">{bn ? "রেট (৳)" : "Rate (৳)"}</th>
              <th className="text-center px-2 py-1.5">{bn ? "ভিত্তি" : "Basis"}</th>
            </tr>
          </thead>
          <tbody>
            {FINISHING_ORDER.map((type) => {
              const r = finRates.find((x) => x.type === type) ?? DEFAULT_FINISHING_RATES.find((d) => d.type === type)!;
              return (
                <tr key={type} className="border-t border-border/60">
                  <td className="px-2 py-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm">{FINISHING_LABELS[type].emoji}</span>
                      <span className="font-medium">{bn ? FINISHING_LABELS[type].bn : FINISHING_LABELS[type].en}</span>
                    </div>
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      type="number"
                      step="0.05"
                      value={r.rate}
                      onChange={(e) => updateRow(type, { rate: Number(e.target.value) || 0 })}
                      className="w-full rounded border border-border bg-background px-2 py-1 text-right text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary/40"
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <select
                      value={r.basis}
                      onChange={(e) => updateRow(type, { basis: e.target.value as FinishingBasis })}
                      className="w-full rounded border border-border bg-background px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
                    >
                      <option value="per_piece">{basisLabel("per_piece")}</option>
                      <option value="per_sheet">{basisLabel("per_sheet")}</option>
                      <option value="per_job">{basisLabel("per_job")}</option>
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
