import { useMemo, useState } from "react";
import { BookOpen, Download, AlertTriangle, RefreshCw } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useUnit } from "@/lib/useUnit";
import { UNIT_LABEL_SHORT, formatU } from "@/lib/units";
import { cn } from "@/lib/utils";
import { PAPERS, BINDINGS, calcSpine, type Binding, type PaperKind, type SpineResult } from "@/lib/spine";
import UnitToggle from "@/components/UnitToggle";
import MmInput from "@/components/MmInput";
import SpineCostPanel from "@/components/spine/SpineCostPanel";
import jsPDF from "jspdf";
import NumField from "@/components/ui/NumField";

type FormState = {
  pages: number;
  paper: PaperKind;
  gsm: number;
  binding: Binding;
  safety: number;
  trimW: number;
  trimH: number;
  bleed: number;
  boardThickness: number;
};

const DEFAULT: FormState = {
  pages: 200,
  paper: "offset",
  gsm: 80,
  binding: "perfect",
  safety: 1,
  trimW: 148,
  trimH: 210,
  bleed: 3,
  boardThickness: 3,
};

const Field = ({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) => (
  <label className="block">
    <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
    <div className="mt-1.5">{children}</div>
    {hint && <span className="block mt-1 text-[11px] text-muted-foreground/70">{hint}</span>}
  </label>
);

const inputCls = "w-full rounded-md border border-border bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition";

export default function Spine() {
  const { t, lang } = useI18n();
  const { unit } = useUnit();
  const uShort = UNIT_LABEL_SHORT[unit];
  const bn = lang === "bn";
  const [form, setForm] = useState<FormState>(DEFAULT);
  const update = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));

  const paper = useMemo(() => PAPERS.find((p) => p.id === form.paper)!, [form.paper]);

  const result: SpineResult = useMemo(() => calcSpine({
    pages: form.pages, paper: form.paper, gsm: form.gsm, binding: form.binding,
    safety: form.safety, trimW: form.trimW, trimH: form.trimH, bleed: form.bleed,
    boardThickness: form.boardThickness,
  }), [form]);

  const downloadPDF = () => {
    const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "landscape" });
    doc.setFont("helvetica", "bold"); doc.setFontSize(16); doc.text("PressForma — Spine & Cover Dieline", 40, 36);
    doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(120, 120, 130);
    doc.text(new Date().toLocaleString(), doc.internal.pageSize.getWidth() - 40, 36, { align: "right" });
    doc.setDrawColor(220, 220, 225); doc.line(40, 52, doc.internal.pageSize.getWidth() - 40, 52);

    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const mmToPt = 2.83465;
    const W = result.coverWidthMM * mmToPt;
    const H = result.coverHeightMM * mmToPt;
    const maxW = pageW - 80;
    const maxH = pageH - 220;
    const scale = Math.min(maxW / W, maxH / H, 1);
    const w = W * scale, h = H * scale;
    const x = (pageW - w) / 2;
    const y = 80;

    const bleedPt = form.bleed * mmToPt * scale;
    const trimWpt = form.trimW * mmToPt * scale;
    const spinePt = result.spineMM * mmToPt * scale;

    // bleed area
    doc.setFillColor(252, 230, 230);
    doc.rect(x, y, w, h, "F");
    // cover area (front + spine + back)
    doc.setFillColor(255, 255, 255);
    doc.rect(x + bleedPt, y + bleedPt, w - 2 * bleedPt, h - 2 * bleedPt, "F");
    // spine band
    doc.setFillColor(232, 240, 252);
    doc.rect(x + bleedPt + trimWpt, y + bleedPt, spinePt, h - 2 * bleedPt, "F");

    // dielines
    doc.setDrawColor(40, 40, 50); doc.setLineWidth(1);
    doc.rect(x + bleedPt, y + bleedPt, w - 2 * bleedPt, h - 2 * bleedPt); // trim
    (doc as unknown as { setLineDashPattern: (p: number[], phase: number) => void }).setLineDashPattern([4, 3], 0);
    doc.line(x + bleedPt + trimWpt, y + bleedPt, x + bleedPt + trimWpt, y + h - bleedPt); // fold 1
    doc.line(x + bleedPt + trimWpt + spinePt, y + bleedPt, x + bleedPt + trimWpt + spinePt, y + h - bleedPt); // fold 2
    (doc as unknown as { setLineDashPattern: (p: number[], phase: number) => void }).setLineDashPattern([], 0);

    // labels
    doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.setTextColor(60, 60, 80);
    doc.text("BACK", x + bleedPt + trimWpt / 2, y + h / 2, { align: "center" });
    doc.text("SPINE", x + bleedPt + trimWpt + spinePt / 2, y + h / 2, { align: "center" });
    doc.text("FRONT", x + bleedPt + trimWpt + spinePt + trimWpt / 2, y + h / 2, { align: "center" });

    // dimensions
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(80, 80, 100);
    doc.text(`${form.trimW} mm`, x + bleedPt + trimWpt / 2, y + h + 14, { align: "center" });
    doc.text(`${result.spineMM.toFixed(2)} mm`, x + bleedPt + trimWpt + spinePt / 2, y + h + 14, { align: "center" });
    doc.text(`${form.trimW} mm`, x + bleedPt + trimWpt + spinePt + trimWpt / 2, y + h + 14, { align: "center" });
    doc.text(`Total: ${result.coverWidthMM.toFixed(2)} × ${result.coverHeightMM.toFixed(2)} mm (with ${form.bleed}mm bleed)`, pageW / 2, y + h + 30, { align: "center" });

    // spec block
    let sy = y + h + 60;
    doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.setTextColor(20, 20, 30);
    doc.text("Specification", 40, sy); sy += 14;
    doc.setFont("helvetica", "normal"); doc.setFontSize(9);
    const specs = [
      `Pages: ${form.pages}`,
      `Paper: ${paper.name_en} ${form.gsm} gsm (bulk ${paper.bulk.toFixed(5)} mm/gsm)`,
      `Binding: ${BINDINGS.find((b) => b.id === form.binding)!.name_en}`,
      `Spine: ${result.spineMM.toFixed(2)} mm (${result.spineIN.toFixed(3)} in)`,
      `Safety margin: ${form.safety} mm`,
    ];
    specs.forEach((s) => { doc.text(s, 40, sy); sy += 12; });

    doc.setFontSize(8); doc.setTextColor(150, 150, 160);
    doc.text("PressForma · +8801349241386 · pressforma.app", pageW / 2, pageH - 24, { align: "center" });

    doc.save(`pressforma-spine-${Date.now()}.pdf`);
  };

  return (
    <div className={cn("container py-8 md:py-12", bn && "font-bn")}>
      <div className="flex items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">{bn ? "স্পেইন ক্যালকুলেটর" : "Spine Calculator"}</h1>
            <p className="text-sm text-muted-foreground">{bn ? "বইয়ের spine width ও cover dimension exact হিসাব।" : "Exact book spine width and full cover dimensions."}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <UnitToggle />
          <button
            onClick={() => setForm(DEFAULT)}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {bn ? "রিসেট" : "Reset"}
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-[420px_1fr] gap-6">
        <div className="rounded-xl border border-border bg-surface/60 p-5 space-y-5 self-start">
          <Field label={bn ? "পেজ সংখ্যা (ভিতরের পাতা)" : "Inner pages"}>
            <NumField  min={4} className={inputCls} value={form.pages} onChange={(e) => update("pages", +e.target.value)} />
          </Field>

          <div className="grid grid-cols-[1fr_100px] gap-2">
            <Field label={bn ? "ভিতরের কাগজ" : "Inner paper"}>
              <select className={inputCls} value={form.paper} onChange={(e) => {
                const p = e.target.value as PaperKind;
                const opt = PAPERS.find((x) => x.id === p)!;
                setForm((f) => ({ ...f, paper: p, gsm: opt.gsmOptions[Math.floor(opt.gsmOptions.length / 2)] }));
              }}>
                {PAPERS.map((p) => <option key={p.id} value={p.id}>{bn ? p.name_bn : p.name_en}</option>)}
              </select>
            </Field>
            <Field label="GSM">
              <select className={inputCls} value={form.gsm} onChange={(e) => update("gsm", +e.target.value)}>
                {paper.gsmOptions.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </Field>
          </div>

          <Field label={bn ? "বাইন্ডিং" : "Binding"}>
            <select className={inputCls} value={form.binding} onChange={(e) => update("binding", e.target.value as Binding)}>
              {BINDINGS.map((b) => <option key={b.id} value={b.id}>{bn ? b.name_bn : b.name_en}</option>)}
            </select>
          </Field>

          <div className="pt-2 border-t border-border/60">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">{bn ? `কভার সাইজ (${uShort})` : `Cover trim (${uShort})`}</p>
            <div className="grid grid-cols-2 gap-2">
              <Field label={bn ? "প্রস্থ" : "Width"}>
                <MmInput valueMm={form.trimW} onChangeMm={(v) => update("trimW", v)} />
              </Field>
              <Field label={bn ? "উচ্চতা" : "Height"}>
                <MmInput valueMm={form.trimH} onChangeMm={(v) => update("trimH", v)} />
              </Field>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <Field label={bn ? "ব্লিড" : "Bleed"} hint={uShort}>
              <MmInput valueMm={form.bleed} onChangeMm={(v) => update("bleed", v)} />
            </Field>
            <Field label={bn ? "সেফটি" : "Safety"} hint={uShort}>
              <MmInput valueMm={form.safety} onChangeMm={(v) => update("safety", v)} />
            </Field>
            {form.binding === "hardcover" && (
              <Field label={bn ? "বোর্ড" : "Board"} hint={uShort}>
                <MmInput valueMm={form.boardThickness} onChangeMm={(v) => update("boardThickness", v)} />
              </Field>
            )}
          </div>
        </div>

        {/* RESULT */}
        <div className="rounded-xl border border-border bg-surface/60 p-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
            <StatBox label={bn ? "স্পেইন" : "Spine"} value={`${formatU(result.spineMM, unit, 2)} ${uShort}`} sub={unit === "in" ? undefined : `${result.spineIN.toFixed(3)} in`} primary />
            <StatBox label={bn ? "প্রতি শিট" : "Per sheet"} value={`${formatU(result.thicknessPerSheet, unit, 4)} ${uShort}`} sub={bn ? "১ পাতা" : "1 leaf"} />
            <StatBox label={bn ? "মোট কভার W" : "Cover W"} value={`${formatU(result.coverWidthMM, unit)} ${uShort}`} />
            <StatBox label={bn ? "মোট কভার H" : "Cover H"} value={`${formatU(result.coverHeightMM, unit)} ${uShort}`} />
          </div>

          {/* Visual cover diagram */}
          <div className="rounded-lg border border-border bg-background/40 p-4 overflow-x-auto mb-4">
            <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-3">
              {bn ? "কভার ডায়ারগ্রাম (flat layout)" : "Cover diagram (flat layout)"}
            </p>
            <CoverDiagram trimW={form.trimW} trimH={form.trimH} spineMM={result.spineMM} bleed={form.bleed} bn={bn} />
          </div>

          {result.warning && (
            <div className="rounded-lg border border-accent/40 bg-accent/5 p-3 flex gap-2 mb-4">
              <AlertTriangle className="h-4 w-4 shrink-0 text-accent mt-0.5" />
              <p className="text-sm text-muted-foreground">{result.warning}</p>
            </div>
          )}

          <button onClick={downloadPDF} className="inline-flex items-center gap-2 rounded-lg bg-gradient-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-95 transition">
            <Download className="h-4 w-4" />
            {bn ? "কভার Dieline PDF" : "Download Cover Dieline PDF"}
          </button>

          <SpineCostPanel
            pages={form.pages}
            trimWMm={form.trimW}
            trimHMm={form.trimH}
            binding={form.binding}
            bn={bn}
          />
        </div>
      </div>
    </div>
  );
}

function StatBox({ label, value, sub, primary }: { label: string; value: string; sub?: string; primary?: boolean }) {
  return (
    <div className={cn("rounded-lg border p-3.5", primary ? "border-primary/40 bg-primary/5" : "border-border bg-surface-2")}>
      <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={cn("mt-1 font-display text-lg font-bold tracking-tight", primary && "text-primary")}>{value}</p>
      {sub && <p className="mt-0.5 text-[11px] text-muted-foreground">{sub}</p>}
    </div>
  );
}

function CoverDiagram({ trimW, trimH, spineMM, bleed, bn }: { trimW: number; trimH: number; spineMM: number; bleed: number; bn: boolean }) {
  const totalW = 2 * trimW + spineMM + 2 * bleed;
  const totalH = trimH + 2 * bleed;
  const maxW = 720, maxH = 360;
  const scale = Math.min(maxW / totalW, maxH / totalH);
  const w = totalW * scale, h = totalH * scale;

  const b = bleed * scale;
  const tw = trimW * scale;
  const sp = spineMM * scale;

  return (
    <div className="flex justify-center">
      <svg width={w + 40} height={h + 50} viewBox={`0 0 ${w + 40} ${h + 50}`} className="max-w-full">
        <g transform="translate(20, 10)">
          {/* bleed area */}
          <rect x={0} y={0} width={w} height={h} fill="hsl(var(--waste) / 0.15)" />
          {/* trim white */}
          <rect x={b} y={b} width={w - 2 * b} height={h - 2 * b} fill="hsl(var(--background))" stroke="hsl(var(--foreground) / 0.5)" strokeWidth={0.8} />
          {/* spine */}
          <rect x={b + tw} y={b} width={sp} height={h - 2 * b} fill="hsl(var(--primary) / 0.15)" stroke="hsl(var(--primary))" strokeWidth={0.8} strokeDasharray="4 3" />
          {/* labels */}
          <text x={b + tw / 2} y={h / 2} fontSize={11} textAnchor="middle" dominantBaseline="middle" fill="hsl(var(--foreground))" fontFamily="JetBrains Mono">BACK</text>
          <text x={b + tw + sp / 2} y={h / 2} fontSize={Math.max(7, Math.min(sp * 0.4, 10))} textAnchor="middle" dominantBaseline="middle" fill="hsl(var(--primary))" fontFamily="JetBrains Mono" transform={sp < 20 ? `rotate(-90 ${b + tw + sp / 2} ${h / 2})` : ""}>SPINE</text>
          <text x={b + tw + sp + tw / 2} y={h / 2} fontSize={11} textAnchor="middle" dominantBaseline="middle" fill="hsl(var(--foreground))" fontFamily="JetBrains Mono">FRONT</text>
          {/* dimension labels below */}
          <text x={b + tw / 2} y={h + 16} fontSize={9} textAnchor="middle" fill="hsl(var(--muted-foreground))" fontFamily="JetBrains Mono">{trimW}mm</text>
          <text x={b + tw + sp / 2} y={h + 16} fontSize={9} textAnchor="middle" fill="hsl(var(--primary))" fontFamily="JetBrains Mono">{spineMM.toFixed(1)}mm</text>
          <text x={b + tw + sp + tw / 2} y={h + 16} fontSize={9} textAnchor="middle" fill="hsl(var(--muted-foreground))" fontFamily="JetBrains Mono">{trimW}mm</text>
          <text x={w / 2} y={h + 32} fontSize={9} textAnchor="middle" fill="hsl(var(--muted-foreground))" fontFamily="JetBrains Mono">
            {bn ? "মোট" : "Total"}: {totalW.toFixed(1)} × {totalH.toFixed(1)} mm
          </text>
        </g>
      </svg>
    </div>
  );
}
