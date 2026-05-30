import { useState } from "react";
import { Settings as SettingsIcon, RotateCcw, Save, Check } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  loadRates,
  saveRates,
  resetRates,
  DEFAULT_RATES,
  PAPER_LABEL,
  type Rates,
  type PaperKey,
} from "@/lib/brain/rates";
import { PLATE_CLASSES, type PlateClassId } from "@/lib/brain/plateClasses";
import { PAPER_CATALOG } from "@/lib/brain/paperCatalog";


const inputCls =
  "w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition";

export default function Settings() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const [rates, setRates] = useState<Rates>(() => loadRates());
  const [saved, setSaved] = useState(false);

  const update = (patch: Partial<Rates>) => setRates((r) => ({ ...r, ...patch }));
  const updPaper = (k: PaperKey, v: number) =>
    setRates((r) => ({ ...r, paper: { ...r.paper, [k]: v } }));

  const save = () => {
    saveRates(rates);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };
  const reset = () => {
    resetRates();
    setRates(DEFAULT_RATES);
  };

  return (
    <div className={cn("container py-6 md:py-10 max-w-3xl", bn && "font-bn")}>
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
                ? "তোমার প্রেসের আসল রেট বসাও — Press Brain এই অনুযায়ী হিসাব করবে।"
                : "Set your real press rates — Press Brain will use these for every calculation."}
            </p>
          </div>
        </div>
        <button
          onClick={reset}
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {bn ? "ডিফল্ট" : "Reset"}
        </button>
      </div>

      <div className="space-y-5">
        {/* Paper rates */}
        <div className="rounded-xl border border-border bg-surface/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">
            {bn ? "কাগজের রেট (৳ / শিট 23×36)" : "Paper rates (৳ per 23×36 sheet)"}
          </p>
          <div className="grid sm:grid-cols-2 gap-3">
            {(Object.keys(PAPER_LABEL) as PaperKey[]).map((k) => (
              <label key={k} className="block">
                <span className="text-[11px] font-medium text-muted-foreground">
                  {bn ? PAPER_LABEL[k].bn : PAPER_LABEL[k].en}
                </span>
                <div className="mt-1 flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">৳</span>
                  <input
                    type="number"
                    className={inputCls}
                    value={rates.paper[k]}
                    onChange={(e) => updPaper(k, +e.target.value || 0)}
                  />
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
                <input
                  type="number"
                  className={cn(inputCls, "mt-1")}
                  value={rates.plate[s]}
                  onChange={(e) => update({ plate: { ...rates.plate, [s]: +e.target.value || 0 } })}
                />
              </label>
            ))}
          </div>
        </div>

        {/* Impression */}
        <div className="rounded-xl border border-border bg-surface/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">
            {bn ? "ইম্প্রেশন রেট (৳ / ১০০০ ছাপ)" : "Impression rate (৳ per 1000 impressions)"}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] font-medium text-muted-foreground">
                {bn ? "ছোট প্রেস (SORM / GTO)" : "Small press (SORM / GTO)"}
              </span>
              <input
                type="number"
                className={cn(inputCls, "mt-1")}
                value={rates.impression.small}
                onChange={(e) => update({ impression: { ...rates.impression, small: +e.target.value || 0 } })}
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-muted-foreground">
                {bn ? "বড় প্রেস (Heidelberg 4-color)" : "Big press (Heidelberg 4-color)"}
              </span>
              <input
                type="number"
                className={cn(inputCls, "mt-1")}
                value={rates.impression.big}
                onChange={(e) => update({ impression: { ...rates.impression, big: +e.target.value || 0 } })}
              />
            </label>
          </div>
        </div>

        {/* Wastage & cutting */}
        <div className="rounded-xl border border-border bg-surface/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">
            {bn ? "কাটিং ও ওয়েস্টেজ" : "Cutting & Wastage"}
          </p>
          <div className="grid sm:grid-cols-3 gap-3">
            <label className="block">
              <span className="text-[11px] font-medium text-muted-foreground">
                {bn ? "কাটিং ৳ / ১০০ শিট" : "Cutting ৳ / 100 sheets"}
              </span>
              <input
                type="number"
                className={cn(inputCls, "mt-1")}
                value={rates.cutting}
                onChange={(e) => update({ cutting: +e.target.value || 0 })}
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-muted-foreground">
                {bn ? "মেকরেডি ওয়েস্ট (শিট)" : "Makeready waste (sheets)"}
              </span>
              <input
                type="number"
                className={cn(inputCls, "mt-1")}
                value={rates.makereadyWastage}
                onChange={(e) => update({ makereadyWastage: +e.target.value || 0 })}
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-muted-foreground">
                {bn ? "রান ওয়েস্ট %" : "Run waste %"}
              </span>
              <input
                type="number"
                step="0.1"
                className={cn(inputCls, "mt-1")}
                value={(rates.runWastagePct * 100).toFixed(1)}
                onChange={(e) => update({ runWastagePct: (+e.target.value || 0) / 100 })}
              />
            </label>
          </div>
        </div>

        {/* Finishing rates */}
        <div className="rounded-xl border border-border bg-surface/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">
            {bn ? "ফিনিশিং রেট" : "Finishing rates"}
          </p>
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
                <input
                  type="number"
                  step="0.1"
                  className={cn(inputCls, "mt-1")}
                  value={rates.finishing[k]}
                  onChange={(e) =>
                    update({ finishing: { ...rates.finishing, [k]: +e.target.value || 0 } })
                  }
                />
              </label>
            ))}
          </div>
        </div>

        {/* Margins */}
        <div className="rounded-xl border border-border bg-surface/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">
            {bn ? "ডিফল্ট প্রফিট ও VAT" : "Default Profit & VAT"}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] font-medium text-muted-foreground">
                {bn ? "প্রফিট %" : "Profit %"}
              </span>
              <input
                type="number"
                step="0.5"
                className={cn(inputCls, "mt-1")}
                value={rates.margins.defaultProfitPct}
                onChange={(e) =>
                  update({ margins: { ...rates.margins, defaultProfitPct: +e.target.value || 0 } })
                }
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-muted-foreground">
                {bn ? "VAT %" : "VAT %"}
              </span>
              <input
                type="number"
                step="0.5"
                className={cn(inputCls, "mt-1")}
                value={rates.margins.defaultVatPct}
                onChange={(e) =>
                  update({ margins: { ...rates.margins, defaultVatPct: +e.target.value || 0 } })
                }
              />
            </label>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={save}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-95 transition"
          >
            {saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            {saved ? (bn ? "সেভ হয়েছে" : "Saved") : bn ? "সেভ করো" : "Save rates"}
          </button>
          <p className="text-xs text-muted-foreground">
            {bn
              ? "Browser এ save হবে — login লাগবে না।"
              : "Saved in your browser — no login needed."}
          </p>
        </div>
      </div>
    </div>
  );
}
