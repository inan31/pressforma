import { useMemo, useState } from "react";
import { Calculator as CalcIcon, Download, FileText, RotateCw, AlertTriangle } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  PRODUCTS, SHEETS, MACHINES, PAPER_TYPES,
  impose, type ImposeResult,
} from "@/lib/imposition";
import jsPDF from "jspdf";

type FormState = {
  productId: string;
  unit: "in" | "cm";
  cutW: number; cutH: number;
  qty: number;
  paperTypeId: string;
  gsm: number;
  sheetId: string;
  customSheetW: number; customSheetH: number;
  machineId: string;
  color: "1+0" | "4+0" | "4+4";
  gripper: number;
  bleed: number;
};

function defaultsFor(productId: string): Partial<FormState> {
  const p = PRODUCTS.find((x) => x.id === productId)!;
  return {
    cutW: p.defaultCut[0],
    cutH: p.defaultCut[1],
    sheetId: p.defaultSheet,
    bleed: p.bleed,
  };
}

const Field = ({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) => (
  <label className="block">
    <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
    <div className="mt-1.5">{children}</div>
    {hint && <span className="block mt-1 text-[11px] text-muted-foreground/70">{hint}</span>}
  </label>
);

const inputCls = "w-full rounded-md border border-border bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition";

export default function Calculator() {
  const { t, lang } = useI18n();
  const bn = lang === "bn";

  const [form, setForm] = useState<FormState>(() => ({
    productId: "visiting-card",
    unit: "in",
    cutW: 3.5,
    cutH: 2,
    qty: 1000,
    paperTypeId: "art-card",
    gsm: 300,
    sheetId: "22x28",
    customSheetW: 22, customSheetH: 28,
    machineId: "gto52",
    color: "4+0",
    gripper: 0.5,
    bleed: 0.08,
  }));

  const [result, setResult] = useState<ImposeResult | null>(null);

  const update = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));

  const onProductChange = (id: string) => {
    const d = defaultsFor(id);
    setForm((f) => ({ ...f, productId: id, ...d } as FormState));
  };

  const sheet = useMemo(() => {
    if (form.sheetId === "custom") return { id: "custom", label: "Custom", w: form.customSheetW, h: form.customSheetH };
    return SHEETS.find((s) => s.id === form.sheetId)!;
  }, [form.sheetId, form.customSheetW, form.customSheetH]);

  const onCalculate = () => {
    const product = PRODUCTS.find((p) => p.id === form.productId)!;
    // convert to inches
    const toIn = (v: number) => (form.unit === "in" ? v : v * 0.393701);
    const r = impose({
      cutW: toIn(form.cutW),
      cutH: toIn(form.cutH),
      qty: form.qty,
      bleed: form.bleed,
      sheetW: sheet.w,
      sheetH: sheet.h,
      sheetId: sheet.id,
      gripper: form.gripper,
      mode: product.mode,
    });
    setResult(r);
  };

  const downloadJobCardPDF = () => {
    if (!result) return;
    const product = PRODUCTS.find((p) => p.id === form.productId)!;
    const machine = MACHINES.find((m) => m.id === form.machineId)!;
    const paper = PAPER_TYPES.find((p) => p.id === form.paperTypeId)!;
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const pad = 40;
    let y = pad;
    doc.setFont("helvetica", "bold"); doc.setFontSize(20);
    doc.text("PressForma — Job Card", pad, y); y += 22;
    doc.setFont("helvetica", "normal"); doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()}`, pad, y); y += 24;

    const lines: [string, string][] = [
      ["Product", `${product.name_en}`],
      ["Cut size", `${form.cutW} × ${form.cutH} ${form.unit}`],
      ["Quantity", `${form.qty} pcs`],
      ["Paper", `${paper.name_en} ${form.gsm}gsm`],
      ["Sheet size", `${sheet.w} × ${sheet.h} in`],
      ["Plate size", `${result.plateW.toFixed(2)} × ${result.plateH.toFixed(2)} in`],
      ["Machine", `${machine.name} (${machine.printArea[0]}×${machine.printArea[1]} in)`],
      ["Color", form.color],
      ["Gripper", `${form.gripper} in`],
      ["Bleed", `${form.bleed} in / side`],
      ["", ""],
      ["Pieces per sheet", `${result.perSheet} (${result.cols} × ${result.rows})`],
      ["Orientation", result.rotated ? "Landscape (rotated)" : "Portrait"],
      ["Total sheets needed", `${result.totalSheets}`],
      ["Wastage", `${result.wastagePct.toFixed(1)} %`],
    ];
    doc.setFontSize(11);
    lines.forEach(([k, v]) => {
      if (!k && !v) { y += 8; return; }
      doc.setFont("helvetica", "bold"); doc.text(k, pad, y);
      doc.setFont("helvetica", "normal"); doc.text(v, pad + 160, y);
      y += 16;
    });

    // Mini layout diagram
    y += 12;
    doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.text("Layout:", pad, y); y += 12;
    const maxW = 500, maxH = 320;
    const scale = Math.min(maxW / result.plateW, maxH / result.plateH);
    const W = result.plateW * scale, H = result.plateH * scale;
    doc.setDrawColor(40, 40, 40); doc.setLineWidth(1);
    doc.rect(pad, y, W, H);
    doc.setFillColor(245, 158, 11); doc.setDrawColor(245, 158, 11);
    doc.rect(pad, y + H - result.gripper * scale, W, result.gripper * scale, "F");
    doc.setFillColor(6, 182, 212); doc.setDrawColor(6, 182, 212);
    result.placements.forEach((p) => {
      doc.rect(pad + p.x * scale, y + p.y * scale, p.w * scale, p.h * scale, "F");
    });
    doc.setDrawColor(20, 20, 20); doc.setFillColor(0, 0, 0, 0);
    result.placements.forEach((p) => {
      doc.setDrawColor(255, 255, 255);
      doc.rect(pad + p.x * scale, y + p.y * scale, p.w * scale, p.h * scale);
    });

    doc.save(`pressforma-jobcard-${Date.now()}.pdf`);
  };

  return (
    <div className={cn("container py-8 md:py-12", bn && "font-bn")}>
      <div className="flex items-center gap-3 mb-6">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
          <CalcIcon className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">{t("calc.title")}</h1>
          <p className="text-sm text-muted-foreground">{bn ? "প্রোডাক্ট, কাগজ ও মেশিন বাছো — সেরা ইম্পোজিশন পাও।" : "Pick product, paper, machine — get the best imposition."}</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-[420px_1fr] gap-6">
        {/* INPUT */}
        <div className="rounded-xl border border-border bg-surface/60 p-5 space-y-5 self-start">
          <Field label={t("calc.product")}>
            <select className={inputCls} value={form.productId} onChange={(e) => onProductChange(e.target.value)}>
              {PRODUCTS.map((p) => <option key={p.id} value={p.id}>{bn ? p.name_bn : p.name_en}</option>)}
            </select>
          </Field>

          <div className="grid grid-cols-[1fr_1fr_88px] gap-2">
            <Field label={t("calc.width")}>
              <input type="number" step="0.1" className={inputCls} value={form.cutW} onChange={(e) => update("cutW", +e.target.value)} />
            </Field>
            <Field label={t("calc.height")}>
              <input type="number" step="0.1" className={inputCls} value={form.cutH} onChange={(e) => update("cutH", +e.target.value)} />
            </Field>
            <Field label={t("calc.unit")}>
              <select className={inputCls} value={form.unit} onChange={(e) => update("unit", e.target.value as "in" | "cm")}>
                <option value="in">in</option><option value="cm">cm</option>
              </select>
            </Field>
          </div>

          <Field label={t("calc.qty")}>
            <input type="number" min={1} className={inputCls} value={form.qty} onChange={(e) => update("qty", +e.target.value)} />
          </Field>

          <div className="pt-2 border-t border-border/60">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">{t("calc.paper")}</p>
            <div className="grid grid-cols-[1fr_88px] gap-2">
              <Field label={t("calc.paperType")}>
                <select className={inputCls} value={form.paperTypeId} onChange={(e) => update("paperTypeId", e.target.value)}>
                  {PAPER_TYPES.map((p) => <option key={p.id} value={p.id}>{bn ? p.name_bn : p.name_en}</option>)}
                </select>
              </Field>
              <Field label={t("calc.gsm")}>
                <input type="number" className={inputCls} value={form.gsm} onChange={(e) => update("gsm", +e.target.value)} />
              </Field>
            </div>
            <div className="mt-3">
              <Field label={t("calc.sheet")}>
                <select className={inputCls} value={form.sheetId} onChange={(e) => update("sheetId", e.target.value)}>
                  {SHEETS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  <option value="custom">{t("calc.custom")}</option>
                </select>
              </Field>
              {form.sheetId === "custom" && (
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <input type="number" step="0.1" className={inputCls} value={form.customSheetW} onChange={(e) => update("customSheetW", +e.target.value)} placeholder="W in" />
                  <input type="number" step="0.1" className={inputCls} value={form.customSheetH} onChange={(e) => update("customSheetH", +e.target.value)} placeholder="H in" />
                </div>
              )}
            </div>
          </div>

          <div className="pt-2 border-t border-border/60">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">{t("calc.machine")}</p>
            <Field label={t("calc.machine")}>
              <select className={inputCls} value={form.machineId} onChange={(e) => update("machineId", e.target.value)}>
                {MACHINES.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.printArea[0]}×{m.printArea[1]}″)</option>)}
              </select>
            </Field>
            <div className="grid grid-cols-3 gap-2 mt-3">
              <Field label={t("calc.color")}>
                <select className={inputCls} value={form.color} onChange={(e) => update("color", e.target.value as FormState["color"])}>
                  <option>1+0</option><option>4+0</option><option>4+4</option>
                </select>
              </Field>
              <Field label={t("calc.gripper") + " (in)"}>
                <input type="number" step="0.1" className={inputCls} value={form.gripper} onChange={(e) => update("gripper", +e.target.value)} />
              </Field>
              <Field label={t("calc.bleed") + " (in)"}>
                <input type="number" step="0.01" className={inputCls} value={form.bleed} onChange={(e) => update("bleed", +e.target.value)} />
              </Field>
            </div>
          </div>

          <button
            onClick={onCalculate}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-[0_8px_24px_-8px_hsl(var(--primary)/0.6)] hover:shadow-[0_12px_36px_-8px_hsl(var(--primary)/0.8)] transition"
          >
            <CalcIcon className="h-4 w-4" />
            {t("calc.calc")}
          </button>
        </div>

        {/* RESULT */}
        <div className="rounded-xl border border-border bg-surface/60 p-5 min-h-[400px]">
          {!result ? (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-center text-muted-foreground">
              <div className="h-14 w-14 rounded-full border border-dashed border-border grid place-items-center mb-3">
                <CalcIcon className="h-6 w-6 opacity-40" />
              </div>
              <p className="text-sm max-w-xs">{t("result.placeholder")}</p>
            </div>
          ) : (
            <ResultView form={form} result={result} onDownload={downloadJobCardPDF} bn={bn} />
          )}
        </div>
      </div>
    </div>
  );
}

function ResultView({ form, result, onDownload, bn }: { form: FormState; result: ImposeResult; onDownload: () => void; bn: boolean }) {
  const { t } = useI18n();
  const isWasteHigh = result.wastagePct > 25;

  // SVG sizing
  const maxW = 720, maxH = 520;
  const scale = Math.min(maxW / result.plateW, maxH / result.plateH);
  const svgW = result.plateW * scale;
  const svgH = result.plateH * scale;

  const stats = [
    { k: t("result.piecesPerSheet"), v: `${result.perSheet}`, sub: `${result.cols} × ${result.rows}` },
    { k: t("result.totalSheets"), v: `${result.totalSheets}`, sub: `${form.qty} pcs` },
    { k: t("result.wastage"), v: `${result.wastagePct.toFixed(1)}%`, sub: undefined, danger: isWasteHigh },
    { k: t("result.plate"), v: `${result.plateW.toFixed(2)}″ × ${result.plateH.toFixed(2)}″`, sub: result.rotated ? t("result.landscape") : t("result.portrait") },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {stats.map((s) => (
          <div key={s.k} className={cn(
            "rounded-lg border border-border bg-surface-2 p-3.5",
            s.danger && "border-waste/50 bg-waste/5"
          )}>
            <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{s.k}</p>
            <p className={cn("mt-1 font-display text-xl font-bold tracking-tight", s.danger ? "text-waste" : "text-foreground")}>
              {s.v}
            </p>
            {s.sub && <p className="mt-0.5 text-[11px] text-muted-foreground">{s.sub}</p>}
          </div>
        ))}
      </div>

      {/* Visual layout */}
      <div className="rounded-lg border border-border bg-background/40 p-4 overflow-x-auto">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">{t("result.layout")}</p>
          <div className="flex items-center gap-3 text-[11px]">
            <Legend color="hsl(var(--piece))" label={bn ? "পিস" : "Piece"} />
            <Legend color="hsl(var(--accent))" label={bn ? "গ্রিপার" : "Gripper"} />
            <Legend color="hsl(var(--waste))" label={bn ? "ওয়েস্টেজ" : "Waste"} dashed />
          </div>
        </div>
        <div className="flex justify-center">
          <svg width={svgW} height={svgH} viewBox={`0 0 ${result.plateW} ${result.plateH}`} className="max-w-full">
            {/* waste background */}
            <rect x={0} y={0} width={result.plateW} height={result.plateH} fill="hsl(var(--waste) / 0.08)" />
            {/* plate border */}
            <rect x={0} y={0} width={result.plateW} height={result.plateH} fill="none" stroke="hsl(var(--foreground) / 0.7)" strokeWidth={0.04} />
            {/* gripper */}
            <rect x={0} y={result.plateH - result.gripper} width={result.plateW} height={result.gripper} fill="hsl(var(--accent) / 0.25)" stroke="hsl(var(--accent))" strokeWidth={0.02} strokeDasharray="0.15 0.1" />
            {/* pieces */}
            {result.placements.map((p, i) => (
              <g key={i}>
                <rect x={p.x} y={p.y} width={p.w} height={p.h} fill="hsl(var(--piece) / 0.85)" stroke="hsl(var(--background))" strokeWidth={0.025} />
                <text x={p.x + p.w / 2} y={p.y + p.h / 2} fontSize={Math.min(p.w, p.h) * 0.22} textAnchor="middle" dominantBaseline="middle" fill="white" fontFamily="JetBrains Mono" opacity={0.85}>
                  {i + 1}
                </text>
              </g>
            ))}
            {/* dimension labels */}
            <text x={result.plateW / 2} y={-0.05} fontSize={0.25} textAnchor="middle" fill="hsl(var(--muted-foreground))" fontFamily="JetBrains Mono">
              {result.plateW.toFixed(2)}″
            </text>
          </svg>
        </div>
      </div>

      {/* Suggestion */}
      {isWasteHigh && (
        <div className="rounded-lg border border-accent/40 bg-accent/5 p-4 flex gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-accent mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold text-accent">{bn ? "ওয়েস্টেজ বেশি!" : "High wastage detected"}</p>
            <p className="text-muted-foreground mt-1">
              {bn
                ? `${result.wastagePct.toFixed(1)}% ওয়েস্টেজ — অন্য একটা ছোট job combo করলে খরচ কমাতে পারবা। (Combo suggestion engine আসছে Phase 3 এ।)`
                : `${result.wastagePct.toFixed(1)}% waste — adding a smaller combo job could reduce cost. (Combo engine coming in Phase 3.)`}
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button onClick={onDownload} className="inline-flex items-center gap-2 rounded-lg bg-gradient-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-95 transition">
          <Download className="h-4 w-4" />
          {t("result.downloadJob")}
        </button>
        <button onClick={onDownload} className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium hover:bg-muted transition">
          <FileText className="h-4 w-4" />
          {t("result.downloadLayout")}
        </button>
        {result.rotated && (
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2.5 text-xs text-muted-foreground">
            <RotateCw className="h-3.5 w-3.5" />
            {bn ? "পিস ৯০° ঘুরিয়ে fit করা হয়েছে" : "Pieces rotated 90° for best fit"}
          </span>
        )}
      </div>
    </div>
  );
}

function Legend({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
      <span className="h-2.5 w-4 rounded-sm" style={{ background: dashed ? `repeating-linear-gradient(45deg, ${color}, ${color} 2px, transparent 2px, transparent 4px)` : color }} />
      {label}
    </span>
  );
}
