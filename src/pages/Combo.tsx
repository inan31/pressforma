import { useMemo, useState } from "react";
import { Layers, Plus, Trash2, Download, RefreshCw, AlertTriangle } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useUnit } from "@/lib/useUnit";
import { UNIT_LABEL_SHORT, formatU } from "@/lib/units";
import { cn } from "@/lib/utils";
import { calcCombo, JOB_COLORS, type ComboJob } from "@/lib/combo";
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
  color: JOB_COLORS[(i - 1) % JOB_COLORS.length],
});

export default function Combo() {
  const { lang } = useI18n();
  const bn = lang === "bn";

  const [sheetW, setSheetW] = useState(584.2);
  const [sheetH, setSheetH] = useState(914.4);
  const [gripper, setGripper] = useState(10);
  const [jobs, setJobs] = useState<ComboJob[]>([
    { ...defaultJob(1), name: "Card", pieceW: 90, pieceH: 55, qty: 1000 },
    { ...defaultJob(2), name: "Sticker", pieceW: 50, pieceH: 50, qty: 500 },
    { ...defaultJob(3), name: "Label", pieceW: 70, pieceH: 30, qty: 2000 },
  ]);

  const result = useMemo(
    () => calcCombo({ sheetW, sheetH, gripper, jobs }),
    [sheetW, sheetH, gripper, jobs]
  );

  const updateJob = (id: string, patch: Partial<ComboJob>) =>
    setJobs((j) => j.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const removeJob = (id: string) => setJobs((j) => j.filter((x) => x.id !== id));
  const addJob = () => setJobs((j) => [...j, defaultJob(j.length + 1)]);
  const reset = () => {
    setSheetW(584.2); setSheetH(914.4); setGripper(10);
    setJobs([
      { ...defaultJob(1), name: "Card", pieceW: 90, pieceH: 55, qty: 1000 },
      { ...defaultJob(2), name: "Sticker", pieceW: 50, pieceH: 50, qty: 500 },
      { ...defaultJob(3), name: "Label", pieceW: 70, pieceH: 30, qty: 2000 },
    ]);
  };

  const downloadPDF = () => {
    const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "landscape" });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    doc.setFont("helvetica", "bold"); doc.setFontSize(16);
    doc.text("PressForma — Combo Imposition", 40, 36);
    doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(120, 120, 130);
    doc.text(new Date().toLocaleString(), pageW - 40, 36, { align: "right" });
    doc.setDrawColor(220, 220, 225); doc.line(40, 52, pageW - 40, 52);

    const mmToPt = 2.83465;
    const W = sheetW * mmToPt;
    const H = sheetH * mmToPt;
    const maxW = pageW * 0.55 - 40;
    const maxH = pageH - 140;
    const scale = Math.min(maxW / W, maxH / H, 1);
    const w = W * scale, h = H * scale;
    const x = 40, y = 80;

    // sheet
    doc.setFillColor(255, 255, 255); doc.setDrawColor(40, 40, 50);
    doc.rect(x, y, w, h, "FD");
    // gripper band
    doc.setFillColor(245, 230, 230);
    doc.rect(x, y, w, gripper * mmToPt * scale, "F");

    for (const r of result.perJob) {
      const hex = r.job.color.replace("#", "");
      const cr = parseInt(hex.substring(0, 2), 16);
      const cg = parseInt(hex.substring(2, 4), 16);
      const cb = parseInt(hex.substring(4, 6), 16);
      // lightened fill (mix toward white)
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

    // summary panel
    let sx = x + w + 30;
    let sy = 80;
    doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.setTextColor(20, 20, 30);
    doc.text("Summary", sx, sy); sy += 16;
    doc.setFont("helvetica", "normal"); doc.setFontSize(9);
    doc.text(`Sheet: ${sheetW} × ${sheetH} mm`, sx, sy); sy += 12;
    doc.text(`Gripper: ${gripper} mm`, sx, sy); sy += 12;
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
              {bn ? "কম্বো ক্যালকুলেটর" : "Combo Calculator"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {bn
                ? "একাধিক job এক শিটে ফেলে কাগজ বাঁচাও।"
                : "Pack multiple jobs on one sheet to save paper."}
            </p>
          </div>
        </div>
        <button
          onClick={reset}
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {bn ? "রিসেট" : "Reset"}
        </button>
      </div>

      <div className="grid lg:grid-cols-[440px_1fr] gap-6">
        {/* Inputs */}
        <div className="space-y-4 self-start">
          <div className="rounded-xl border border-border bg-surface/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">
              {bn ? "শিট" : "Sheet"}
            </p>
            <div className="grid grid-cols-3 gap-2">
              <Field label={bn ? "প্রস্থ" : "Width"} hint="mm">
                <input type="number" className={inputCls} value={sheetW} onChange={(e) => setSheetW(+e.target.value)} />
              </Field>
              <Field label={bn ? "উচ্চতা" : "Height"} hint="mm">
                <input type="number" className={inputCls} value={sheetH} onChange={(e) => setSheetH(+e.target.value)} />
              </Field>
              <Field label={bn ? "গ্রিপার" : "Gripper"} hint="mm">
                <input type="number" className={inputCls} value={gripper} onChange={(e) => setGripper(+e.target.value)} />
              </Field>
            </div>
          </div>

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
                    <Field label={bn ? "প্রস্থ" : "W"}>
                      <input type="number" className={inputCls} value={j.pieceW} onChange={(e) => updateJob(j.id, { pieceW: +e.target.value })} />
                    </Field>
                    <Field label={bn ? "উচ্চতা" : "H"}>
                      <input type="number" className={inputCls} value={j.pieceH} onChange={(e) => updateJob(j.id, { pieceH: +e.target.value })} />
                    </Field>
                    <Field label={bn ? "পরিমাণ" : "Qty"}>
                      <input type="number" className={inputCls} value={j.qty} onChange={(e) => updateJob(j.id, { qty: +e.target.value })} />
                    </Field>
                    <Field label={bn ? "ব্লিড" : "Bleed"}>
                      <input type="number" className={inputCls} value={j.bleed} onChange={(e) => updateJob(j.id, { bleed: +e.target.value })} />
                    </Field>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                    <input type="checkbox" checked={j.rotate} onChange={(e) => updateJob(j.id, { rotate: e.target.checked })} />
                    {bn ? "ঘোরানো allowed" : "Allow rotation"}
                  </label>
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
            <StatBox label={bn ? "জব" : "Jobs"} value={`${result.perJob.length}`} />
          </div>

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

          {result.warnings.length > 0 && (
            <div className="rounded-lg border border-accent/40 bg-accent/5 p-3 flex gap-2 mb-4">
              <AlertTriangle className="h-4 w-4 shrink-0 text-accent mt-0.5" />
              <ul className="text-sm text-muted-foreground space-y-0.5">
                {result.warnings.map((w, i) => <li key={i}>• {w}</li>)}
              </ul>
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
