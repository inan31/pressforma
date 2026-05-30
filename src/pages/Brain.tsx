import { useMemo, useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Brain as BrainIcon, Settings as SettingsIcon, Save, Lightbulb, TrendingDown, Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useUnit } from "@/lib/useUnit";
import { UNIT_LABEL_SHORT } from "@/lib/units";
import { cn } from "@/lib/utils";
import MmInput from "@/components/MmInput";
import UnitToggle from "@/components/UnitToggle";
import ScenarioTable from "@/components/ScenarioTable";
import PendingTray from "@/components/PendingTray";
import { loadRates, PAPER_LABEL, type PaperKey } from "@/lib/brain/rates";
import { generateScenarios, findCheapest, type BrainJob, type Colors, type Sides } from "@/lib/brain/scenarios";
import { usePendingTray, findBatchMatches } from "@/lib/brain/tray";

const inputCls =
  "w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition";

const Field = ({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) => (
  <label className="block">
    <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
    <div className="mt-1">{children}</div>
    {hint && <span className="block mt-0.5 text-[10px] text-muted-foreground/70">{hint}</span>}
  </label>
);

const LAST_JOB_KEY = "pf.brain.lastJob";

function loadLastJob(): BrainJob {
  try {
    const raw = localStorage.getItem(LAST_JOB_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return {
    id: crypto.randomUUID(),
    name: "Visiting Card",
    pieceW: 90, pieceH: 55, qty: 1000, bleed: 3,
    paper: "art-card-300", colors: "4/0", sides: "single", rotate: true,
  };
}

export default function Brain() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const { unit } = useUnit();
  const uShort = UNIT_LABEL_SHORT[unit];

  const [job, setJob] = useState<BrainJob>(loadLastJob);
  const [selectedId, setSelectedId] = useState<string>("A");
  const rates = useMemo(() => loadRates(), []);
  const { add, tray } = usePendingTray();

  // persist last job
  useEffect(() => {
    localStorage.setItem(LAST_JOB_KEY, JSON.stringify(job));
  }, [job]);

  const scenarios = useMemo(() => generateScenarios(job, rates), [job, rates]);
  const cheapest = useMemo(() => findCheapest(scenarios), [scenarios]);
  const baseline = scenarios.find((s) => s.id === "A")?.cost.total ?? 0;
  const selected = scenarios.find((s) => s.id === selectedId) ?? scenarios[0];
  const matches = useMemo(() => findBatchMatches(job, tray), [job, tray]);

  const update = (p: Partial<BrainJob>) => setJob((j) => ({ ...j, ...p }));

  const saveToTray = () => {
    add({ ...job, id: job.id });
  };

  const savings = cheapest ? baseline - cheapest.cost.total : 0;

  return (
    <div className={cn("container py-6 md:py-10", bn && "font-bn")}>
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-6 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-primary text-primary-foreground shadow-[0_0_24px_hsl(var(--primary)/0.4)]">
            <BrainIcon className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
                {bn ? "প্রেস ব্রেইন" : "Press Brain"}
              </h1>
              <span className="rounded-full bg-gradient-primary px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-primary-foreground">
                NEW
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              {bn
                ? "একজন অভিজ্ঞ pressman যেভাবে চিন্তা করে — সব option দেখাও, cheapest টা বের করো।"
                : "Thinks like a senior press operator — compare every option, find the cheapest."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <UnitToggle />
          <Link
            to="/settings"
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition"
          >
            <SettingsIcon className="h-3.5 w-3.5" />
            {bn ? "রেট" : "Rates"}
          </Link>
        </div>
      </div>

      <div className="grid lg:grid-cols-[380px_1fr] gap-5">
        {/* Inputs + Tray */}
        <div className="space-y-4 self-start">
          <div className="rounded-xl border border-border bg-surface/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">
              {bn ? "জব ডিটেইল" : "Job Details"}
            </p>
            <div className="space-y-3">
              <Field label={bn ? "নাম" : "Job name"}>
                <input className={inputCls} value={job.name} onChange={(e) => update({ name: e.target.value })} />
              </Field>
              <div className="grid grid-cols-3 gap-2">
                <Field label={bn ? "প্রস্থ" : "Width"} hint={uShort}>
                  <MmInput valueMm={job.pieceW} onChangeMm={(v) => update({ pieceW: v })} />
                </Field>
                <Field label={bn ? "উচ্চতা" : "Height"} hint={uShort}>
                  <MmInput valueMm={job.pieceH} onChangeMm={(v) => update({ pieceH: v })} />
                </Field>
                <Field label={bn ? "ব্লিড" : "Bleed"} hint={uShort}>
                  <MmInput valueMm={job.bleed} onChangeMm={(v) => update({ bleed: v })} />
                </Field>
              </div>
              <Field label={bn ? "পরিমাণ (পিস)" : "Quantity (pieces)"}>
                <input
                  type="number"
                  className={inputCls}
                  value={job.qty}
                  onChange={(e) => update({ qty: Math.max(1, +e.target.value || 0) })}
                />
              </Field>
              <Field label={bn ? "কাগজ" : "Paper"}>
                <select
                  className={inputCls}
                  value={job.paper}
                  onChange={(e) => update({ paper: e.target.value as PaperKey })}
                >
                  {Object.entries(PAPER_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>
                      {bn ? v.bn : v.en} — ৳{rates.paper[k as PaperKey]}/sheet
                    </option>
                  ))}
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label={bn ? "কালার" : "Colors"}>
                  <select
                    className={inputCls}
                    value={job.colors}
                    onChange={(e) => update({ colors: e.target.value as Colors })}
                  >
                    <option value="1/0">1/0 (single color)</option>
                    <option value="2/0">2/0</option>
                    <option value="4/0">4/0 (CMYK)</option>
                    <option value="1/1">1/1</option>
                    <option value="2/2">2/2</option>
                    <option value="4/4">4/4 (CMYK both sides)</option>
                  </select>
                </Field>
                <Field label={bn ? "সাইড" : "Sides"}>
                  <select
                    className={inputCls}
                    value={job.sides}
                    onChange={(e) => update({ sides: e.target.value as Sides })}
                  >
                    <option value="single">{bn ? "এক পিঠ" : "Single side"}</option>
                    <option value="both">{bn ? "দুই পিঠ" : "Both sides"}</option>
                  </select>
                </Field>
              </div>
              <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={job.rotate}
                  onChange={(e) => update({ rotate: e.target.checked })}
                />
                {bn ? "ঘোরানো allowed (90° rotation)" : "Allow 90° rotation"}
              </label>

              <button
                onClick={saveToTray}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-primary/40 bg-primary/5 px-3 py-2 text-sm font-semibold text-primary hover:bg-primary/10 transition"
              >
                <Save className="h-4 w-4" />
                {bn ? "ট্রে তে save করো" : "Save to Pending Tray"}
              </button>
            </div>
          </div>

          <PendingTray bn={bn} currentPaper={job.paper} />
        </div>

        {/* Results */}
        <div className="space-y-4">
          {/* Headline */}
          {cheapest && (
            <div className="rounded-xl border-2 border-warning/40 bg-gradient-to-br from-warning/10 via-warning/5 to-transparent p-4">
              <div className="flex items-start gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-lg bg-warning/20 text-warning shrink-0">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-warning mb-0.5">
                    {bn ? "সবচেয়ে সস্তা option" : "Cheapest option"}
                  </p>
                  <p className="font-display text-lg font-bold leading-tight">
                    {cheapest.rank} · {cheapest.title}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">{cheapest.strategy}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-display text-2xl font-bold text-warning">
                    ৳{Math.round(cheapest.cost.total).toLocaleString()}
                  </p>
                  {savings > 0 && (
                    <p className="text-[11px] text-success font-semibold flex items-center gap-1 justify-end">
                      <TrendingDown className="h-3 w-3" />
                      ৳{Math.round(savings).toLocaleString()} {bn ? "সঞ্চয়" : "saved"}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Batch suggestions */}
          {matches.length > 0 && (
            <div className="rounded-xl border border-success/40 bg-success/5 p-4">
              <div className="flex items-center gap-2 mb-2">
                <Lightbulb className="h-4 w-4 text-success" />
                <p className="text-xs font-semibold uppercase tracking-wider text-success">
                  {bn ? "ব্যাচ সুযোগ" : "Batch opportunity"}
                </p>
              </div>
              <ul className="space-y-1.5 text-sm">
                {matches.slice(0, 3).map((m) => (
                  <li key={m.job.id} className="flex items-center justify-between gap-2">
                    <span>
                      <strong className="text-foreground">"{m.job.name}"</strong>
                      <span className="text-muted-foreground"> — {bn ? "একই কাগজ" : "same paper"}{m.sameColors ? `, ${bn ? "একই কালার" : "same colors"}` : ""}</span>
                    </span>
                    {m.estimatedSaving > 0 && (
                      <span className="text-success font-mono text-xs font-bold">
                        ~৳{m.estimatedSaving} {bn ? "সঞ্চয়" : "save"}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              <p className="text-[10px] text-muted-foreground mt-2">
                {bn
                  ? "একই কাগজে batch করলে plate ও paper cost share হবে।"
                  : "Batching on the same paper shares plate & paper cost."}
              </p>
            </div>
          )}

          {/* Scenario table */}
          <div className="rounded-xl border border-border bg-surface/60 p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                {bn ? `${scenarios.length} টি বিকল্প` : `${scenarios.length} alternatives`}
              </p>
              <p className="text-[10px] text-muted-foreground">
                {bn ? "ক্লিক করে select করো" : "Click a row to inspect"}
              </p>
            </div>
            <ScenarioTable
              scenarios={scenarios}
              cheapestId={cheapest?.id ?? null}
              baselineTotal={baseline}
              selectedId={selectedId}
              onSelect={setSelectedId}
              bn={bn}
            />
          </div>

          {/* Selected detail */}
          {selected && (
            <div className="rounded-xl border border-border bg-surface/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">
                {bn ? "নির্বাচিত বিকল্প" : "Selected scenario"} — {selected.rank}
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                <Stat label={bn ? "শিট সাইজ" : "Sheet"} value={selected.sheet.label} />
                <Stat label="Ups" value={`${selected.ups}${selected.rotated ? " ↻" : ""}`} />
                <Stat label={bn ? "প্লেট" : "Plates"} value={`${selected.cost.plates}`} />
                <Stat label={bn ? "ইম্প্রেশন" : "Impressions"} value={`${selected.cost.totalImpressions}`} />
                <Stat label={bn ? "শিট চালাবে" : "Sheets to run"} value={`${selected.sheetsToRun}`} />
                <Stat label={bn ? "23×36 লাগবে" : "Full sheets to buy"} value={`${selected.fullSheetsConsumed}`} />
                <Stat label={bn ? "প্রতি পিস" : "Per piece"} value={`৳${selected.cost.perPiece.toFixed(2)}`} />
                <Stat label={bn ? "মোট" : "Total"} value={`৳${Math.round(selected.cost.total).toLocaleString()}`} primary />
              </div>
              {selected.notes.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  <strong>{bn ? "নোট: " : "Notes: "}</strong>
                  {selected.notes.join(" · ")}
                </p>
              )}
              {selected.warnings.length > 0 && (
                <p className="text-xs text-warning mt-1">
                  <strong>{bn ? "সতর্কতা: " : "Warning: "}</strong>
                  {selected.warnings.join(" · ")}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, primary }: { label: string; value: string; primary?: boolean }) {
  return (
    <div className={cn("rounded-lg border p-2.5", primary ? "border-primary/40 bg-primary/5" : "border-border bg-surface-2")}>
      <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground truncate">{label}</p>
      <p className={cn("mt-0.5 font-display text-sm font-bold tracking-tight", primary && "text-primary")}>{value}</p>
    </div>
  );
}
