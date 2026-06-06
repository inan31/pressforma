import { useMemo, useState } from "react";
import { Grid3x3, Download, AlertTriangle, RefreshCw } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useUnit } from "@/lib/useUnit";
import { UNIT_LABEL_SHORT, formatU } from "@/lib/units";
import { cn } from "@/lib/utils";
import { FORMAS, calcForma, type FormaType, type FormaResult } from "@/lib/forma";
import UnitToggle from "@/components/UnitToggle";
import MmInput from "@/components/MmInput";
import FormaCostPanel from "@/components/forma/FormaCostPanel";
import jsPDF from "jspdf";
import NumField from "@/components/ui/NumField";

type FormState = {
  type: FormaType;
  totalPages: number;
  pageW: number;
  pageH: number;
  sheetW: number;
  sheetH: number;
  bleed: number;
  gutter: number;
  gripper: number;
};

const DEFAULT: FormState = {
  type: "16-b2b",
  totalPages: 64,
  pageW: 148, pageH: 210,    // A5 mm
  sheetW: 711, sheetH: 559,  // 28 × 22 in in mm
  bleed: 3, gutter: 6, gripper: 12,
};

const Field = ({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) => (
  <label className="block">
    <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
    <div className="mt-1.5">{children}</div>
    {hint && <span className="block mt-1 text-[11px] text-muted-foreground/70">{hint}</span>}
  </label>
);

const inputCls = "w-full rounded-md border border-border bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition";

export default function Forma() {
  const { lang } = useI18n();
  const { unit } = useUnit();
  const uShort = UNIT_LABEL_SHORT[unit];
  const bn = lang === "bn";
  const [form, setForm] = useState<FormState>(DEFAULT);
  const update = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));

  const result: FormaResult = useMemo(() => calcForma(form), [form]);

  const downloadPDF = () => {
    const doc = new jsPDF({ unit: "pt", format: "a3", orientation: "landscape" });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();

    const drawSide = (label: string, grid: number[][], pageIdx: number) => {
      if (pageIdx > 0) doc.addPage();
      doc.setFont("helvetica", "bold"); doc.setFontSize(16); doc.setTextColor(20, 20, 30);
      doc.text(`PressForma — Forma · ${result.option.name_en}`, 40, 36);
      doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(110, 110, 130);
      doc.text(`${label} side · ${form.totalPages} pages · ${result.signatures} signature${result.signatures > 1 ? "s" : ""}`, 40, 52);
      doc.setFontSize(9);
      doc.text(new Date().toLocaleString(), pageW - 40, 36, { align: "right" });
      doc.setDrawColor(220, 220, 225); doc.line(40, 62, pageW - 40, 62);

      const mmToPt = 2.83465;
      const sw = form.sheetW * mmToPt;
      const sh = form.sheetH * mmToPt;
      const maxW = pageW - 80;
      const maxH = pageH - 160;
      const scale = Math.min(maxW / sw, maxH / sh);
      const SW = sw * scale, SH = sh * scale;
      const x0 = (pageW - SW) / 2;
      const y0 = 80;

      // sheet bg
      doc.setFillColor(252, 230, 230);
      doc.rect(x0, y0, SW, SH, "F");
      // gripper
      const gpt = form.gripper * mmToPt * scale;
      doc.setFillColor(254, 235, 200);
      doc.rect(x0, y0 + SH - gpt, SW, gpt, "F");

      // page grid
      const opt = result.option;
      const pw = (form.pageW + 2 * form.bleed) * mmToPt * scale;
      const ph = (form.pageH + 2 * form.bleed) * mmToPt * scale;
      const gut = form.gutter * mmToPt * scale;
      const totalW = opt.cols * pw + (opt.cols - 1) * gut;
      const totalH = opt.rows * ph + (opt.rows - 1) * gut;
      const usableH = SH - gpt;
      const gx = x0 + (SW - totalW) / 2;
      const gy = y0 + (usableH - totalH) / 2;

      for (let r = 0; r < opt.rows; r++) {
        for (let c = 0; c < opt.cols; c++) {
          const px = gx + c * (pw + gut);
          const py = gy + r * (ph + gut);
          const pg = grid[r]?.[c] ?? 0;
          doc.setFillColor(pg === 0 ? 235 : 8, pg === 0 ? 235 : 145, pg === 0 ? 240 : 178);
          doc.rect(px, py, pw, ph, "F");
          doc.setDrawColor(255, 255, 255); doc.setLineWidth(0.4);
          doc.rect(px, py, pw, ph);
          // page number
          const fs = Math.max(8, Math.min(pw, ph) * 0.18);
          doc.setFont("helvetica", "bold"); doc.setFontSize(fs);
          doc.setTextColor(255, 255, 255);
          doc.text(pg === 0 ? "—" : `${pg}`, px + pw / 2, py + ph / 2 + fs / 3, { align: "center" });
        }
      }

      // sheet border
      doc.setDrawColor(40, 40, 50); doc.setLineWidth(1);
      doc.rect(x0, y0, SW, SH);

      // dimensions
      doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(60, 60, 80);
      doc.text(`Sheet: ${form.sheetW} × ${form.sheetH} mm`, pageW / 2, y0 + SH + 18, { align: "center" });
      doc.text(`Gripper: ${form.gripper} mm`, pageW / 2, y0 + SH + 32, { align: "center" });

      doc.setFontSize(8); doc.setTextColor(150, 150, 160);
      doc.text("PressForma · +8801349241386 · pressforma.app", pageW / 2, pageH - 24, { align: "center" });
    };

    drawSide("FRONT", result.pages.front, 0);
    drawSide("BACK", result.pages.back, 1);

    doc.save(`pressforma-forma-${result.option.id}-${Date.now()}.pdf`);
  };

  return (
    <div className={cn("container py-8 md:py-12", bn && "font-bn")}>
      <div className="flex items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
            <Grid3x3 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">{bn ? "ফর্মা জেনারেটর" : "Forma Generator"}</h1>
            <p className="text-sm text-muted-foreground">{bn ? "পেজ পেয়ারিং automatic — front + back imposition।" : "Auto page-pairing — front + back imposition layout."}</p>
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
          <Field label={bn ? "ফর্মা টাইপ" : "Forma type"}>
            <select className={inputCls} value={form.type} onChange={(e) => update("type", e.target.value as FormaType)}>
              {FORMAS.map((f) => <option key={f.id} value={f.id}>{bn ? f.name_bn : f.name_en} ({f.pagesPerSheet}p)</option>)}
            </select>
            <span className="block mt-2 text-[11px] text-muted-foreground/80">
              {bn ? result.option.description_bn : result.option.description_en}
            </span>
          </Field>

          <Field label={bn ? "মোট পেজ" : "Total pages"}>
            <NumField  min={4} step={result.option.pagesPerSheet} className={inputCls} value={form.totalPages} onChange={(e) => update("totalPages", +e.target.value)} />
          </Field>

          <div className="pt-2 border-t border-border/60">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">{bn ? `পেজ সাইজ (${uShort})` : `Page trim (${uShort})`}</p>
            <div className="grid grid-cols-2 gap-2">
              <Field label={bn ? "প্রস্থ" : "Width"}>
                <MmInput valueMm={form.pageW} onChangeMm={(v) => update("pageW", v)} />
              </Field>
              <Field label={bn ? "উচ্চতা" : "Height"}>
                <MmInput valueMm={form.pageH} onChangeMm={(v) => update("pageH", v)} />
              </Field>
            </div>
          </div>

          <div className="pt-2 border-t border-border/60">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">{bn ? `শিট সাইজ (${uShort})` : `Sheet size (${uShort})`}</p>
            <div className="grid grid-cols-2 gap-2">
              <Field label={bn ? "প্রস্থ" : "Width"}>
                <MmInput valueMm={form.sheetW} onChangeMm={(v) => update("sheetW", v)} />
              </Field>
              <Field label={bn ? "উচ্চতা" : "Height"}>
                <MmInput valueMm={form.sheetH} onChangeMm={(v) => update("sheetH", v)} />
              </Field>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <Field label={bn ? "ব্লিড" : "Bleed"} hint={uShort}>
              <MmInput valueMm={form.bleed} onChangeMm={(v) => update("bleed", v)} />
            </Field>
            <Field label={bn ? "গাটার" : "Gutter"} hint={uShort}>
              <MmInput valueMm={form.gutter} onChangeMm={(v) => update("gutter", v)} />
            </Field>
            <Field label={bn ? "গ্রিপার" : "Gripper"} hint={uShort}>
              <MmInput valueMm={form.gripper} onChangeMm={(v) => update("gripper", v)} />
            </Field>
          </div>
        </div>

        {/* RESULT */}
        <div className="rounded-xl border border-border bg-surface/60 p-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
            <StatBox label={bn ? "সিগনেচার" : "Signatures"} value={`${result.signatures}`} primary />
            <StatBox label={bn ? "পেজ / শিট" : "Pages / sheet"} value={`${result.option.pagesPerSheet}`} sub={`${result.option.cols}×${result.option.rows}`} />
            <StatBox label={bn ? "ব্ল্যাঙ্ক পেজ" : "Blank pages"} value={`${result.blankPages}`} />
            <StatBox label={bn ? "Imposed সাইজ" : "Imposed size"} value={`${formatU(result.imposedW, unit)}×${formatU(result.imposedH, unit)}`} sub={uShort} />
          </div>

          {!result.fitsSheet && (
            <div className="rounded-lg border border-waste/40 bg-waste/5 p-3 flex gap-2 mb-4">
              <AlertTriangle className="h-4 w-4 shrink-0 text-waste mt-0.5" />
              <p className="text-sm text-waste">{bn ? "শিটে fit হচ্ছে না — বড় শিট বা ছোট পেজ সাইজ দরকার।" : "Doesn't fit the sheet — try a larger sheet or smaller page size."}</p>
            </div>
          )}

          {/* Front + Back */}
          <div className="grid md:grid-cols-2 gap-4 mb-4">
            <SideView title={bn ? "ফ্রন্ট" : "Front"} grid={result.pages.front} opt={result.option} sheetW={form.sheetW} sheetH={form.sheetH} gripper={form.gripper} />
            <SideView title={bn ? "ব্যাক" : "Back"} grid={result.pages.back} opt={result.option} sheetW={form.sheetW} sheetH={form.sheetH} gripper={form.gripper} />
          </div>

          <button onClick={downloadPDF} className="inline-flex items-center gap-2 rounded-lg bg-gradient-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-95 transition">
            <Download className="h-4 w-4" />
            {bn ? "Forma PDF (Front + Back)" : "Download Forma PDF (Front + Back)"}
          </button>

          <FormaCostPanel
            signatures={result.signatures}
            sheetWMm={form.sheetW}
            sheetHMm={form.sheetH}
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

function SideView({ title, grid, opt, sheetW, sheetH, gripper }: {
  title: string; grid: number[][]; opt: { cols: number; rows: number }; sheetW: number; sheetH: number; gripper: number;
}) {
  const maxW = 360, maxH = 240;
  const scale = Math.min(maxW / sheetW, maxH / sheetH);
  const SW = sheetW * scale, SH = sheetH * scale;
  const gH = gripper * scale;

  // cells laid out in grid area (centered, simple)
  const cellW = (SW - 20) / opt.cols;
  const cellH = (SH - gH - 20) / opt.rows;

  return (
    <div className="rounded-lg border border-border bg-background/40 p-3">
      <p className="text-xs font-mono uppercase tracking-wider text-primary mb-2">{title}</p>
      <div className="flex justify-center">
        <svg width={SW} height={SH} viewBox={`0 0 ${SW} ${SH}`}>
          <rect x={0} y={0} width={SW} height={SH} fill="hsl(var(--waste) / 0.1)" stroke="hsl(var(--foreground) / 0.4)" strokeWidth={0.5} />
          <rect x={0} y={SH - gH} width={SW} height={gH} fill="hsl(var(--accent) / 0.25)" />
          {grid.map((row, r) =>
            row.map((pg, c) => {
              const x = 10 + c * cellW;
              const y = 10 + r * cellH;
              return (
                <g key={`${r}-${c}`}>
                  <rect x={x} y={y} width={cellW - 2} height={cellH - 2} fill={pg === 0 ? "hsl(var(--muted))" : "hsl(var(--piece) / 0.85)"} stroke="hsl(var(--background))" strokeWidth={0.8} />
                  <text x={x + (cellW - 2) / 2} y={y + (cellH - 2) / 2} fontSize={Math.min(cellW, cellH) * 0.3} textAnchor="middle" dominantBaseline="middle" fill="white" fontFamily="JetBrains Mono" fontWeight="bold">
                    {pg === 0 ? "—" : pg}
                  </text>
                </g>
              );
            })
          )}
        </svg>
      </div>
    </div>
  );
}
