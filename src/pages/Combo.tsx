import { useMemo, useState } from "react";
import { Layers, Plus, Trash2, Download, RefreshCw, AlertTriangle, Scissors, Info, Inbox, TrendingDown, Lightbulb, Settings2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useUnit } from "@/lib/useUnit";
import { UNIT_LABEL_SHORT, fromMm } from "@/lib/units";
import { cn } from "@/lib/utils";
import { calcCombo, JOB_COLORS, type ComboJob, type Stock, type Grain } from "@/lib/combo";
import { suggestLeftoverFills, compareCost } from "@/lib/combo/suggest";
import { usePendingTray } from "@/lib/brain/tray";
import { loadRates, PAPER_LABEL, type PaperKey } from "@/lib/brain/rates";
import UnitToggle from "@/components/UnitToggle";
import MmInput from "@/components/MmInput";
import jsPDF from "jspdf";

const Field = ({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) => (
  <label className="block">
    <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
    <div className="mt-1">{children}</div>
    {hint && <span className="block mt-0.5 text-[10px] text-muted-foreground/70">{hint}</span>}
  </label>
);

const inputCls = "w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition";

const defaultJob = (i: number): ComboJob => ({
  id: crypto.randomUUID(),
  name: `Job ${i}`,
  pieceW: 90,
  pieceH: 55,
  qty: 1000,
  bleed: 3,
  rotate: true,
  grain: "free",
  color: JOB_COLORS[(i - 1) % JOB_COLORS.length],
});

const defaultStock = (w: number, h: number, label?: string): Stock => ({
  id: crypto.randomUUID(),
  w, h, label,
});

export default function Combo() {
  const { lang } = useI18n();
  const bn = lang === "bn";

  const { unit } = useUnit();
  const uShort = UNIT_LABEL_SHORT[unit];

  const [stocks, setStocks] = useState<Stock[]>([
    defaultStock(584.2, 914.4, "23×36"),
  ]);
  const [gripper, setGripper] = useState(10);
  const [kerf, setKerf] = useState(3);
  const [jobs, setJobs] = useState<ComboJob[]>([
    { ...defaultJob(1), name: "Card", pieceW: 90, pieceH: 55, qty: 1000 },
    { ...defaultJob(2), name: "Sticker", pieceW: 50, pieceH: 50, qty: 500 },
    { ...defaultJob(3), name: "Label", pieceW: 70, pieceH: 30, qty: 2000 },
  ]);

  const [advanced, setAdvanced] = useState(false);
  const [comparePaper, setComparePaper] = useState<PaperKey>("art-card-300");
  const [platesPerJob, setPlatesPerJob] = useState(4);
  const rates = useMemo(() => loadRates(), []);
  const { tray } = usePendingTray();

  const result = useMemo(
    () => calcCombo({
      sheetW: stocks[0]?.w ?? 0,
      sheetH: stocks[0]?.h ?? 0,
      gripper,
      kerf,
      stocks,
      jobs,
    }, rates, comparePaper),
    [stocks, gripper, kerf, jobs, rates, comparePaper]
  );

  const [activeSheet, setActiveSheet] = useState(0);
  const [hoveredJobId, setHoveredJobId] = useState<string | null>(null);
  const sheetIdx = Math.min(activeSheet, Math.max(0, result.totalSheets - 1));

  // Leftover-fill candidates: tray jobs not already in combo.
  const trayCandidates = useMemo<ComboJob[]>(() => {
    const inCombo = new Set(jobs.map((j) => j.name));
    return tray
      .filter((t) => !inCombo.has(t.name))
      .map((t, i) => ({
        id: t.id,
        name: t.name,
        pieceW: t.pieceW,
        pieceH: t.pieceH,
        qty: t.qty,
        bleed: t.bleed,
        rotate: t.rotate,
        grain: "free" as Grain,
        color: JOB_COLORS[(jobs.length + i) % JOB_COLORS.length],
      }));
  }, [tray, jobs]);

  const suggestions = useMemo(
    () => suggestLeftoverFills(result, trayCandidates, gripper, kerf),
    [result, trayCandidates, gripper, kerf]
  );

  const compare = useMemo(
    () =>
      compareCost({
        jobs,
        comboResult: result,
        rates,
        paper: comparePaper,
        platesPerJob,
        gripper,
      }),
    [jobs, result, rates, comparePaper, platesPerJob, gripper]
  );

  const loadFromTray = () => {
    if (tray.length === 0) return;
    const fromTray: ComboJob[] = tray.map((t, i) => ({
      id: t.id,
      name: t.name,
      pieceW: t.pieceW,
      pieceH: t.pieceH,
      qty: t.qty,
      bleed: t.bleed,
      rotate: t.rotate,
      grain: "free" as Grain,
      color: JOB_COLORS[i % JOB_COLORS.length],
    }));
    setJobs(fromTray);
  };

  const addSuggestion = (candidate: ComboJob, qty: number) => {
    setJobs((j) => [
      ...j,
      {
        ...candidate,
        id: crypto.randomUUID(),
        qty,
        color: JOB_COLORS[j.length % JOB_COLORS.length],
      },
    ]);
  };

  const updateJob = (id: string, patch: Partial<ComboJob>) =>
    setJobs((j) => j.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const removeJob = (id: string) => setJobs((j) => j.filter((x) => x.id !== id));
  const addJob = () => setJobs((j) => [...j, defaultJob(j.length + 1)]);

  const addStock = () => setStocks((s) => [...s, defaultStock(500, 700, `Stock ${s.length + 1}`)]);
  const updateStock = (id: string, patch: Partial<Stock>) =>
    setStocks((s) => s.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const removeStock = (id: string) => setStocks((s) => s.length > 1 ? s.filter((x) => x.id !== id) : s);

  const reset = () => {
    setStocks([defaultStock(584.2, 914.4, "23×36")]);
    setGripper(10); setKerf(3);
    setJobs([
      { ...defaultJob(1), name: "Card", pieceW: 90, pieceH: 55, qty: 1000 },
      { ...defaultJob(2), name: "Sticker", pieceW: 50, pieceH: 50, qty: 500 },
      { ...defaultJob(3), name: "Label", pieceW: 70, pieceH: 30, qty: 2000 },
    ]);
  };

  const sheetW = result.chosenStock.w;
  const sheetH = result.chosenStock.h;

  const downloadPDF = () => {
    const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "landscape" });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const mmToPt = 2.83465;

    const renderSheetPage = (sheetNum: number) => {
      doc.setFont("helvetica", "bold"); doc.setFontSize(16);
      doc.text(`PressForma — Combo Imposition (Sheet ${sheetNum}/${result.totalSheets})`, 40, 36);
      doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(120, 120, 130);
      doc.text(new Date().toLocaleString(), pageW - 40, 36, { align: "right" });
      doc.setDrawColor(220, 220, 225); doc.line(40, 52, pageW - 40, 52);

      const W = sheetW * mmToPt;
      const H = sheetH * mmToPt;
      const maxW = pageW * 0.55 - 40;
      const maxH = pageH - 140;
      const scale = Math.min(maxW / W, maxH / H, 1);
      const w = W * scale, h = H * scale;
      const x = 40, y = 80;

      doc.setFillColor(255, 255, 255); doc.setDrawColor(40, 40, 50);
      doc.rect(x, y, w, h, "FD");
      doc.setFillColor(245, 230, 230);
      doc.rect(x, y, w, gripper * mmToPt * scale, "F");

      for (const r of result.perJob) {
        const hex = r.job.color.replace("#", "");
        const cr = parseInt(hex.substring(0, 2), 16);
        const cg = parseInt(hex.substring(2, 4), 16);
        const cb = parseInt(hex.substring(4, 6), 16);
        const lr = Math.round(cr + (255 - cr) * 0.7);
        const lg = Math.round(cg + (255 - cg) * 0.7);
        const lb = Math.round(cb + (255 - cb) * 0.7);
        doc.setDrawColor(cr, cg, cb);
        doc.setLineWidth(0.5);
        for (const rect of r.rects) {
          const rx = x + rect.x * mmToPt * scale;
          const ry = y + rect.y * mmToPt * scale;
          const rw = rect.w * mmToPt * scale;
          const rh = rect.h * mmToPt * scale;
          doc.setFillColor(lr, lg, lb);
          doc.rect(rx, ry, rw, rh, "FD");
        }
      }

      let sx = x + w + 30;
      let sy = 80;
      doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.setTextColor(20, 20, 30);
      doc.text("Summary", sx, sy); sy += 16;
      doc.setFont("helvetica", "normal"); doc.setFontSize(9);
      doc.text(`Stock: ${sheetW.toFixed(1)} × ${sheetH.toFixed(1)} mm`, sx, sy); sy += 12;
      doc.text(`Gripper: ${gripper} mm   Kerf: ${kerf} mm`, sx, sy); sy += 12;
      doc.text(`Total sheets: ${result.totalSheets}`, sx, sy); sy += 12;
      doc.text(`Utilization: ${result.utilizationPct.toFixed(1)}%`, sx, sy); sy += 12;
      doc.text(`Waste: ${result.wastePct.toFixed(1)}%`, sx, sy); sy += 18;

      doc.setFont("helvetica", "bold"); doc.text("Per job", sx, sy); sy += 14;
      doc.setFont("helvetica", "normal");
      for (const r of result.perJob) {
        doc.text(
          `${r.job.name}: ${r.upsPerSheet} ups · ${r.sheetsNeeded} sheets · +${r.surplus} surplus`,
          sx, sy
        );
        sy += 12;
      }
    };

    for (let i = 0; i < Math.max(1, result.totalSheets); i++) {
      if (i > 0) doc.addPage();
      renderSheetPage(i + 1);
    }

    // Cut sequence page
    if (result.cutSequence.cuts.length > 0) {
      doc.addPage();
      doc.setFont("helvetica", "bold"); doc.setFontSize(16); doc.setTextColor(20, 20, 30);
      doc.text("Cut Sequence", 40, 40);
      doc.setFont("helvetica", "normal"); doc.setFontSize(10);
      let yy = 70;
      for (const c of result.cutSequence.cuts) {
        if (yy > pageH - 40) { doc.addPage(); yy = 40; }
        doc.text(
          `${c.step}. ${c.axis === "horizontal" ? "Horizontal" : "Vertical"} cut at ${c.position.toFixed(1)} mm (length ${c.length.toFixed(0)} mm)`,
          40, yy
        );
        yy += 14;
      }
    }

    doc.setFontSize(8); doc.setTextColor(150, 150, 160);
    doc.text("PressForma · +8801349241386 · pressforma.app", pageW / 2, pageH - 24, { align: "center" });
    doc.save(`pressforma-combo-${Date.now()}.pdf`);
  };

  return (
    <div className={cn("container py-8 md:py-12", bn && "font-bn")}>
      <div className="flex items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
              {bn ? "সান প্রেস ক্যালকুলেটর" : "Sun Press Calculator"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {bn
                ? "১) কাজ যোগ করুন → ২) কাগজ বেছে নিন → ৩) Layout, কাটিং নির্দেশনা ও খরচ পেয়ে যান।"
                : "1) Add jobs → 2) Pick paper → 3) Get layout, cut sequence and cost compare."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <UnitToggle />
          <button
            onClick={loadFromTray}
            disabled={tray.length === 0}
            className="inline-flex items-center gap-1.5 rounded-md border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/20 transition disabled:opacity-40 disabled:cursor-not-allowed"
            title={bn ? "ট্রে থেকে সব job লোড" : "Load all tray jobs"}
          >
            <Inbox className="h-3.5 w-3.5" />
            {bn ? `ট্রে থেকে লোড (${tray.length})` : `Load from Tray (${tray.length})`}
          </button>
          <button
            onClick={() => setAdvanced((a) => !a)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition",
              advanced
                ? "border-accent/50 bg-accent/10 text-accent"
                : "border-border bg-surface text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            <Settings2 className="h-3.5 w-3.5" />
            {bn ? "অ্যাডভান্সড" : "Advanced"}
          </button>
          <button
            onClick={reset}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {bn ? "রিসেট" : "Reset"}
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-[460px_1fr] gap-6">
        {/* Inputs */}
        <div className="space-y-4 self-start">
          {/* Stocks */}
          <div className="rounded-xl border border-border bg-surface/60 p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                {bn ? "স্টক সাইজ" : "Stock sizes"}
              </p>
              <button
                onClick={addStock}
                className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-1 text-[11px] font-medium text-primary hover:bg-primary/20 transition"
              >
                <Plus className="h-3 w-3" /> {bn ? "যোগ" : "Add"}
              </button>
            </div>
            <p className="text-[10px] text-muted-foreground mb-2">
              {bn ? "একাধিক স্টক দিলে engine সবচেয়ে কম waste-এরটা বেছে নিবে।" : "Engine picks the lowest-waste stock automatically."}
            </p>
            <div className="space-y-2">
              {stocks.map((s) => {
                const isChosen = s.id === result.chosenStock.id || s.id + "-rot" === result.chosenStock.id;
                return (
                  <div key={s.id} className={cn(
                    "rounded-lg border p-2.5 space-y-2",
                    isChosen ? "border-primary/50 bg-primary/5" : "border-border bg-background/40"
                  )}>
                    <div className="flex items-center gap-2">
                      <input
                        className={cn(inputCls, "flex-1 text-xs")}
                        value={s.label ?? ""}
                        placeholder="Label"
                        onChange={(e) => updateStock(s.id, { label: e.target.value })}
                      />
                      {isChosen && (
                        <span className="text-[9px] font-mono uppercase tracking-wider text-primary">
                          {bn ? "নির্বাচিত" : "Chosen"}
                        </span>
                      )}
                      <button
                        onClick={() => removeStock(s.id)}
                        disabled={stocks.length <= 1}
                        className="grid h-6 w-6 place-items-center rounded-md border border-border text-muted-foreground hover:text-destructive hover:border-destructive/40 transition disabled:opacity-30 disabled:hover:text-muted-foreground disabled:hover:border-border"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Field label={bn ? `প্রস্থ (${uShort})` : `W (${uShort})`}>
                        <MmInput valueMm={s.w} onChangeMm={(v) => updateStock(s.id, { w: v })} />
                      </Field>
                      <Field label={bn ? `উচ্চতা (${uShort})` : `H (${uShort})`}>
                        <MmInput valueMm={s.h} onChangeMm={(v) => updateStock(s.id, { h: v })} />
                      </Field>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Field label={bn ? `গ্রিপার (${uShort})` : `Gripper (${uShort})`}>
                <MmInput valueMm={gripper} onChangeMm={setGripper} />
              </Field>
              <Field label={bn ? `ব্লেড পুরুত্ব (${uShort})` : `Kerf / blade (${uShort})`} hint={bn ? "কাটিং-এ যাবে" : "Lost per cut"}>
                <MmInput valueMm={kerf} onChangeMm={setKerf} />
              </Field>
            </div>
          </div>

          {/* Jobs */}
          <div className="rounded-xl border border-border bg-surface/60 p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                {bn ? "কাজসমূহ" : "Jobs"}
              </p>
              <button
                onClick={addJob}
                className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-1 text-[11px] font-medium text-primary hover:bg-primary/20 transition"
              >
                <Plus className="h-3 w-3" />
                {bn ? "জব যোগ" : "Add job"}
              </button>
            </div>
            <div className="space-y-3">
              {jobs.map((j) => (
                <div key={j.id} className="rounded-lg border border-border bg-background/40 p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-sm shrink-0" style={{ background: j.color }} />
                    <input
                      className={cn(inputCls, "flex-1")}
                      value={j.name}
                      onChange={(e) => updateJob(j.id, { name: e.target.value })}
                    />
                    <button
                      onClick={() => removeJob(j.id)}
                      className="grid h-7 w-7 place-items-center rounded-md border border-border text-muted-foreground hover:text-destructive hover:border-destructive/40 transition"
                      aria-label="remove"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    <Field label={bn ? `প্রস্থ (${uShort})` : `W (${uShort})`}>
                      <MmInput valueMm={j.pieceW} onChangeMm={(v) => updateJob(j.id, { pieceW: v })} />
                    </Field>
                    <Field label={bn ? `উচ্চতা (${uShort})` : `H (${uShort})`}>
                      <MmInput valueMm={j.pieceH} onChangeMm={(v) => updateJob(j.id, { pieceH: v })} />
                    </Field>
                    <Field label={bn ? "পরিমাণ" : "Qty"}>
                      <input type="number" className={inputCls} value={j.qty} onChange={(e) => updateJob(j.id, { qty: +e.target.value })} />
                    </Field>
                    <Field label={bn ? `ব্লিড (${uShort})` : `Bleed (${uShort})`}>
                      <MmInput valueMm={j.bleed} onChangeMm={(v) => updateJob(j.id, { bleed: v })} />
                    </Field>
                  </div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                      <input type="checkbox" checked={j.rotate} onChange={(e) => updateJob(j.id, { rotate: e.target.checked })} />
                      {bn ? "ঘোরানো allowed" : "Allow rotation"}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                        {bn ? "গ্রেইন" : "Grain"}
                      </span>
                      <select
                        className="rounded-md border border-border bg-surface px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
                        value={j.grain ?? "free"}
                        onChange={(e) => updateJob(j.id, { grain: e.target.value as Grain })}
                      >
                        <option value="free">{bn ? "ফ্রি" : "Free"}</option>
                        <option value="long">{bn ? "লম্বা" : "Long"}</option>
                        <option value="short">{bn ? "আড়াআড়ি" : "Short"}</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="rounded-xl border border-border bg-surface/60 p-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
            <StatBox label={bn ? "মোট শিট" : "Total sheets"} value={`${result.totalSheets}`} primary />
            <StatBox label={bn ? "ব্যবহার" : "Utilization"} value={`${result.utilizationPct.toFixed(1)}%`} />
            <StatBox label={bn ? "ওয়েস্ট" : "Waste"} value={`${result.wastePct.toFixed(1)}%`} />
            <StatBox
              label={bn ? "স্টক" : "Stock"}
              value={`${fromMm(sheetW, unit).toFixed(unit === "mm" ? 0 : 1)}×${fromMm(sheetH, unit).toFixed(unit === "mm" ? 0 : 1)}`}
            />
          </div>

          {/* Sheet tabs */}
          {result.totalSheets > 1 && (
            <div className="flex items-center gap-1.5 mb-3 flex-wrap">
              <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mr-2">
                {bn ? "শিট" : "Sheet"}:
              </span>
              {Array.from({ length: result.totalSheets }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => setActiveSheet(i)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium transition",
                    sheetIdx === i
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  )}
                >
                  {i + 1}
                </button>
              ))}
              <span className="text-[10px] text-muted-foreground ml-2">
                {bn ? "(একই plate সব শিটে)" : "(same plate on all sheets)"}
              </span>
            </div>
          )}

          <div className="rounded-lg border border-border bg-background/40 p-4 mb-4">
            <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-3">
              {bn ? "লে-আউট" : "Sheet layout"}
            </p>
            <ComboDiagram
              sheetW={sheetW}
              sheetH={sheetH}
              gripper={gripper}
              perJob={result.perJob}
            />
          </div>

          {/* Per-job table */}
          <div className="overflow-x-auto mb-4">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                  <th className="py-1.5">Job</th>
                  <th>{bn ? "ইউপস" : "Ups"}</th>
                  <th>{bn ? "শিট" : "Sheets"}</th>
                  <th>{bn ? "উদ্বৃত্ত" : "Surplus"}</th>
                  <th>{bn ? "ঘোরানো" : "Rot"}</th>
                </tr>
              </thead>
              <tbody>
                {result.perJob.map((r) => (
                  <tr key={r.job.id} className="border-t border-border/60">
                    <td className="py-2 flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-sm" style={{ background: r.job.color }} />
                      {r.job.name}
                    </td>
                    <td>{r.upsPerSheet}</td>
                    <td>{r.sheetsNeeded}</td>
                    <td className={r.surplus > 0 ? "text-accent" : ""}>+{r.surplus}</td>
                    <td className="text-xs text-muted-foreground">{r.rotated ? "✓" : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* === Big "Cost Compare" panel — primary insight === */}
          <div className="rounded-xl border-2 border-success/40 bg-gradient-to-br from-success/10 via-success/5 to-transparent p-4 mb-4">
            <div className="flex items-center gap-2 mb-3 flex-wrap">
              <TrendingDown className="h-5 w-5 text-success" />
              <p className="font-display text-base font-bold">
                {bn ? "কত টাকা বাঁচবে?" : "How much will combo save?"}
              </p>
              <div className="ml-auto flex items-center gap-2 flex-wrap">
                <select
                  className="rounded-md border border-border bg-surface px-2 py-1 text-xs"
                  value={comparePaper}
                  onChange={(e) => setComparePaper(e.target.value as PaperKey)}
                >
                  {Object.entries(PAPER_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>
                      {bn ? v.bn : v.en}
                    </option>
                  ))}
                </select>
                <select
                  className="rounded-md border border-border bg-surface px-2 py-1 text-xs"
                  value={platesPerJob}
                  onChange={(e) => setPlatesPerJob(+e.target.value)}
                >
                  <option value={1}>1 {bn ? "প্লেট/job" : "plate/job"}</option>
                  <option value={2}>2 {bn ? "প্লেট/job" : "plates/job"}</option>
                  <option value={4}>4 {bn ? "প্লেট/job (CMYK)" : "plates/job (CMYK)"}</option>
                </select>
              </div>
            </div>
            <div className="grid md:grid-cols-3 gap-3">
              <div className="rounded-lg border border-border bg-background/60 p-3">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                  {bn ? "আলাদা ছাপলে" : "If printed separately"}
                </p>
                <p className="font-display text-xl font-bold">
                  ৳{Math.round(compare.separate.total).toLocaleString()}
                </p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {compare.separate.totalPlates} {bn ? "প্লেট" : "plates"} · {compare.separate.totalSheets} {bn ? "শিট" : "sheets"}
                </p>
              </div>
              <div className="rounded-lg border border-primary/40 bg-primary/10 p-3">
                <p className="text-[10px] uppercase tracking-wider text-primary mb-1">
                  {bn ? "কম্বো করে ছাপলে" : "If printed as combo"}
                </p>
                <p className="font-display text-xl font-bold text-primary">
                  ৳{Math.round(compare.combo.total).toLocaleString()}
                </p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {compare.combo.plates} {bn ? "প্লেট" : "plates"} · {compare.combo.sheets} {bn ? "শিট" : "sheets"}
                </p>
              </div>
              <div className="rounded-lg border-2 border-success/50 bg-success/15 p-3 flex flex-col justify-center">
                <p className="text-[10px] uppercase tracking-wider text-success mb-1">
                  {bn ? "আপনি বাঁচাচ্ছেন" : "You save"}
                </p>
                <p className="font-display text-2xl font-bold text-success">
                  ৳{Math.round(Math.max(0, compare.savings)).toLocaleString()}
                </p>
                <p className="text-[11px] text-success/80 font-semibold mt-0.5">
                  {compare.savingsPct > 0 ? compare.savingsPct.toFixed(1) : "0"}% {bn ? "কম খরচ" : "less"}
                </p>
              </div>
            </div>
          </div>

          {/* === Leftover Fill Suggestion === */}
          {suggestions.length > 0 && (
            <div className="rounded-xl border-2 border-accent/40 bg-accent/5 p-4 mb-4">
              <div className="flex items-center gap-2 mb-2">
                <Lightbulb className="h-5 w-5 text-accent" />
                <p className="font-display text-base font-bold">
                  {bn ? "খালি জায়গায় আর কী ঢোকানো যাবে?" : "What else fits in the empty space?"}
                </p>
              </div>
              <p className="text-xs text-muted-foreground mb-3">
                {bn
                  ? "ট্রে-তে থাকা job থেকে suggestion (আনুমানিক, প্যাকিং-এর উপর নির্ভর করে)।"
                  : "Suggestions from your tray (approximate, depends on packing)."}
              </p>
              <div className="grid md:grid-cols-2 gap-2">
                {suggestions.slice(0, 6).map((s) => (
                  <div
                    key={s.job.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background/60 p-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold truncate">{s.job.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {s.job.pieceW}×{s.job.pieceH}mm · {bn ? "প্রতি শিটে" : "per sheet"} ~{s.fitsPerSheet} · {bn ? "মোট" : "total"} ~{s.totalFits}
                        {s.coverageOfQty >= 1 && (
                          <span className="ml-1 text-success font-semibold">
                            ({bn ? "পুরোটাই" : "all"} {s.job.qty})
                          </span>
                        )}
                      </p>
                    </div>
                    <button
                      onClick={() => addSuggestion(s.job, Math.min(s.totalFits, s.job.qty))}
                      className="shrink-0 rounded-md bg-accent px-2.5 py-1 text-[11px] font-semibold text-accent-foreground hover:opacity-90 transition"
                    >
                      {bn ? "যোগ" : "Add"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Cut sequence — Advanced only */}
          {advanced && result.cutSequence.cuts.length > 0 && (
            <div className="rounded-lg border border-border bg-background/40 p-4 mb-4">
              <div className="flex items-center gap-2 mb-3">
                <Scissors className="h-3.5 w-3.5 text-primary" />
                <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                  {bn ? "কাটার ক্রম" : "Cut sequence"}
                </p>
                <span className="text-[10px] text-muted-foreground/70">
                  ({result.cutSequence.horizontalCount} {bn ? "আড়াআড়ি" : "horiz"} + {result.cutSequence.verticalCount} {bn ? "লম্বা" : "vert"})
                </span>
              </div>
              <ol className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-1 text-xs text-foreground/80 max-h-48 overflow-y-auto">
                {result.cutSequence.cuts.map((c) => (
                  <li key={c.step} className="flex gap-2">
                    <span className="font-mono text-muted-foreground w-6">{c.step}.</span>
                    <span>
                      <span className={cn(
                        "inline-block w-12 text-[10px] font-mono uppercase",
                        c.axis === "horizontal" ? "text-accent" : "text-primary"
                      )}>
                        {c.axis === "horizontal" ? (bn ? "আড়া" : "Horiz") : (bn ? "লম্বা" : "Vert")}
                      </span>
                      @ {fromMm(c.position, unit).toFixed(unit === "mm" ? 1 : 2)} {uShort}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Unfitted */}
          {result.unfitted.length > 0 && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 flex gap-2 mb-4">
              <AlertTriangle className="h-4 w-4 shrink-0 text-destructive mt-0.5" />
              <div className="flex-1">
                <p className="text-xs font-semibold text-destructive mb-1">
                  {bn ? "ফিট হয়নি" : "Could not fit"}
                </p>
                <ul className="text-sm text-foreground/80 space-y-0.5">
                  {result.unfitted.map((u) => (
                    <li key={u.jobId}>
                      <span className="font-medium">{u.jobName}</span>
                      <span className="text-muted-foreground"> — {u.reason}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {result.warnings.length === 0 && result.unfitted.length === 0 && (
            <div className="rounded-lg border border-border bg-background/40 p-3 flex gap-2 mb-4">
              <Info className="h-4 w-4 shrink-0 text-muted-foreground mt-0.5" />
              <p className="text-xs text-muted-foreground">
                {bn
                  ? "সব job সফলভাবে ফিট হয়েছে। প্রিন্টিং-এর সময় একই plate সব শিটে ব্যবহার করুন।"
                  : "All jobs fit. Use the same plate on every sheet during printing."}
              </p>
            </div>
          )}

          <button
            onClick={downloadPDF}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-95 transition"
          >
            <Download className="h-4 w-4" />
            {bn ? "Combo Layout PDF" : "Download Combo PDF"}
          </button>
        </div>
      </div>
    </div>
  );
}

function StatBox({ label, value, primary }: { label: string; value: string; primary?: boolean }) {
  return (
    <div className={cn("rounded-lg border p-3.5", primary ? "border-primary/40 bg-primary/5" : "border-border bg-surface-2")}>
      <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={cn("mt-1 font-display text-lg font-bold tracking-tight", primary && "text-primary")}>{value}</p>
    </div>
  );
}

function ComboDiagram({
  sheetW, sheetH, gripper, perJob,
}: {
  sheetW: number;
  sheetH: number;
  gripper: number;
  perJob: ReturnType<typeof calcCombo>["perJob"];
}) {
  const maxW = 720, maxH = 420;
  if (sheetW <= 0 || sheetH <= 0) {
    return <p className="text-xs text-muted-foreground text-center py-12">No stock defined</p>;
  }
  const scale = Math.min(maxW / sheetW, maxH / sheetH);
  const w = sheetW * scale, h = sheetH * scale;
  return (
    <div className="flex justify-center">
      <svg width={w + 40} height={h + 30} viewBox={`0 0 ${w + 40} ${h + 30}`} className="max-w-full">
        <g transform="translate(20, 10)">
          <rect x={0} y={0} width={w} height={h} fill="hsl(var(--background))" stroke="hsl(var(--foreground) / 0.6)" strokeWidth={1} />
          <rect x={0} y={0} width={w} height={gripper * scale} fill="hsl(var(--waste) / 0.25)" />
          <text x={4} y={gripper * scale - 2} fontSize={8} fill="hsl(var(--muted-foreground))" fontFamily="JetBrains Mono">
            GRIPPER {gripper}mm
          </text>
          {perJob.map((r) =>
            r.rects.map((rect, i) => (
              <g key={`${r.job.id}-${i}`}>
                <rect
                  x={rect.x * scale}
                  y={rect.y * scale}
                  width={rect.w * scale}
                  height={rect.h * scale}
                  fill={r.job.color}
                  fillOpacity={0.3}
                  stroke={r.job.color}
                  strokeWidth={0.8}
                />
                {rect.w * scale > 40 && rect.h * scale > 20 && (
                  <text
                    x={rect.x * scale + (rect.w * scale) / 2}
                    y={rect.y * scale + (rect.h * scale) / 2}
                    fontSize={9}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="hsl(var(--foreground))"
                    fontFamily="JetBrains Mono"
                  >
                    {r.job.name}
                  </text>
                )}
              </g>
            ))
          )}
        </g>
      </svg>
    </div>
  );
}
