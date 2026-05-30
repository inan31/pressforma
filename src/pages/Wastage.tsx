import { useMemo, useState } from "react";
import { Sparkles, Download, RefreshCw, Trophy } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useUnit } from "@/lib/useUnit";
import { UNIT_LABEL_SHORT, formatU } from "@/lib/units";
import { cn } from "@/lib/utils";
import { PRESET_SHEETS, calcWastage, type SheetPreset } from "@/lib/wastage";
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

export default function Wastage() {
  const { lang } = useI18n();
  const { unit } = useUnit();
  const uShort = UNIT_LABEL_SHORT[unit];
  const bn = lang === "bn";
  const [pieceW, setPieceW] = useState(210);
  const [pieceH, setPieceH] = useState(297);
  const [bleed, setBleed] = useState(3);
  const [gripper, setGripper] = useState(10);
  const [qty, setQty] = useState(5000);
  const [gsm, setGsm] = useState(80);
  const [enabled, setEnabled] = useState<Record<string, boolean>>(
    Object.fromEntries(PRESET_SHEETS.map((s) => [s.id, true]))
  );
  const [customs, setCustoms] = useState<SheetPreset[]>([]);
  const [draftW, setDraftW] = useState(450);
  const [draftH, setDraftH] = useState(640);

  const activeSheets = useMemo(
    () => [...PRESET_SHEETS.filter((s) => enabled[s.id]), ...customs],
    [enabled, customs]
  );

  const result = useMemo(
    () => calcWastage({ pieceW, pieceH, bleed, gripper, qty, sheets: activeSheets, gsm }),
    [pieceW, pieceH, bleed, gripper, qty, activeSheets, gsm]
  );

  const reset = () => {
    setPieceW(210); setPieceH(297); setBleed(3); setGripper(10); setQty(5000); setGsm(80);
    setEnabled(Object.fromEntries(PRESET_SHEETS.map((s) => [s.id, true])));
    setCustoms([]);
  };

  const addCustom = () => {
    if (!draftW || !draftH) return;
    setCustoms((c) => [
      ...c,
      { id: `c-${Date.now()}`, label: `${draftW} × ${draftH} mm (custom)`, wMM: draftW, hMM: draftH },
    ]);
  };

  const downloadPDF = () => {
    const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "portrait" });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    doc.setFont("helvetica", "bold"); doc.setFontSize(16);
    doc.text("PressForma — Wastage Comparison", 40, 40);
    doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(120, 120, 130);
    doc.text(new Date().toLocaleString(), pageW - 40, 40, { align: "right" });
    doc.setDrawColor(220, 220, 225); doc.line(40, 54, pageW - 40, 54);

    let y = 80;
    doc.setFontSize(10); doc.setTextColor(20, 20, 30);
    doc.text(`Piece: ${pieceW} × ${pieceH} mm  ·  Bleed ${bleed}mm  ·  Gripper ${gripper}mm  ·  Qty ${qty}  ·  ${gsm} gsm`, 40, y);
    y += 22;

    doc.setFont("helvetica", "bold"); doc.setFontSize(11);
    doc.text("Ranked sheet sizes (best first)", 40, y); y += 16;

    doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(80, 80, 100);
    const headers = ["#", "Sheet", "Ups", "Sheets", "Waste%", "Total m²", "Kg"];
    const cols = [40, 70, 230, 280, 340, 400, 470];
    headers.forEach((h, i) => doc.text(h, cols[i], y));
    y += 6;
    doc.setDrawColor(200, 200, 210); doc.line(40, y, pageW - 40, y); y += 12;

    doc.setFont("helvetica", "normal"); doc.setTextColor(20, 20, 30);
    result.options.forEach((o, idx) => {
      if (y > pageH - 60) return;
      const row = [
        `${idx + 1}`,
        o.sheet.label,
        o.fits ? `${o.upsPerSheet}${o.rotated ? " ↻" : ""}` : "—",
        o.fits ? `${o.sheetsNeeded}` : "—",
        o.fits ? `${o.wastePct.toFixed(1)}%` : "—",
        o.fits ? o.totalAreaM2.toFixed(2) : "—",
        o.kgUsed !== undefined ? o.kgUsed.toFixed(2) : "—",
      ];
      row.forEach((v, i) => doc.text(v, cols[i], y));
      y += 14;
    });

    if (result.best && result.savingsKg !== undefined && result.savingsKg > 0) {
      y += 10;
      doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.setTextColor(20, 100, 60);
      doc.text(`Best choice: ${result.best.sheet.label} — saves ~${result.savingsKg.toFixed(2)} kg paper`, 40, y);
    }

    doc.setFontSize(8); doc.setTextColor(150, 150, 160);
    doc.text("PressForma · +8801349241386 · pressforma.app", pageW / 2, pageH - 24, { align: "center" });
    doc.save(`pressforma-wastage-${Date.now()}.pdf`);
  };

  return (
    <div className={cn("container py-8 md:py-12", bn && "font-bn")}>
      <div className="flex items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
              {bn ? "স্মার্ট ওয়েস্টেজ" : "Smart Wastage Reducer"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {bn
                ? "তোমার job এর জন্য সবচেয়ে কম waste দেয় এমন শিট সাইজ বের করো।"
                : "Find the sheet size with the least paper waste for your job."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <UnitToggle />
          <button
            onClick={reset}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {bn ? "রিসেট" : "Reset"}
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-[420px_1fr] gap-6">
        <div className="space-y-4 self-start">
          <div className="rounded-xl border border-border bg-surface/60 p-4 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              {bn ? "পিস" : "Piece"}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Field label={bn ? "প্রস্থ" : "Width"} hint={uShort}>
                <MmInput valueMm={pieceW} onChangeMm={setPieceW} />
              </Field>
              <Field label={bn ? "উচ্চতা" : "Height"} hint={uShort}>
                <MmInput valueMm={pieceH} onChangeMm={setPieceH} />
              </Field>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Field label={bn ? "ব্লিড" : "Bleed"} hint={uShort}>
                <MmInput valueMm={bleed} onChangeMm={setBleed} />
              </Field>
              <Field label={bn ? "গ্রিপার" : "Gripper"} hint={uShort}>
                <MmInput valueMm={gripper} onChangeMm={setGripper} />
              </Field>
              <Field label={bn ? "GSM" : "GSM"}>
                <input type="number" className={inputCls} value={gsm} onChange={(e) => setGsm(+e.target.value)} />
              </Field>
            </div>
            <Field label={bn ? "পরিমাণ" : "Quantity"}>
              <input type="number" className={inputCls} value={qty} onChange={(e) => setQty(+e.target.value)} />
            </Field>
          </div>

          <div className="rounded-xl border border-border bg-surface/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">
              {bn ? "শিট সাইজ (compare)" : "Sheet sizes to compare"}
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {PRESET_SHEETS.map((s) => (
                <label key={s.id} className="flex items-center gap-2 text-xs cursor-pointer rounded-md px-2 py-1.5 hover:bg-muted/50">
                  <input
                    type="checkbox"
                    checked={!!enabled[s.id]}
                    onChange={(e) => setEnabled((p) => ({ ...p, [s.id]: e.target.checked }))}
                  />
                  {s.label}
                </label>
              ))}
            </div>

            <div className="mt-3 pt-3 border-t border-border/60">
              <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-2">
                {bn ? "কাস্টম যোগ" : "Add custom"}
              </p>
              <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
                <MmInput valueMm={draftW} onChangeMm={setDraftW} placeholder={`W ${uShort}`} />
                <MmInput valueMm={draftH} onChangeMm={setDraftH} placeholder={`H ${uShort}`} />
                <button onClick={addCustom} className="rounded-md bg-primary/10 px-3 text-xs font-medium text-primary hover:bg-primary/20 transition">
                  {bn ? "যোগ" : "Add"}
                </button>
              </div>
              {customs.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {customs.map((c) => (
                    <li key={c.id} className="flex items-center justify-between text-xs">
                      <span>{c.label}</span>
                      <button
                        className="text-muted-foreground hover:text-destructive transition"
                        onClick={() => setCustoms((arr) => arr.filter((x) => x.id !== c.id))}
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="rounded-xl border border-border bg-surface/60 p-5">
          {result.best && (
            <div className="rounded-lg border border-primary/40 bg-primary/5 p-4 mb-5 flex items-start gap-3">
              <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground shrink-0">
                <Trophy className="h-4.5 w-4.5" />
              </div>
              <div className="flex-1">
                <p className="text-[10px] font-mono uppercase tracking-wider text-primary mb-1">
                  {bn ? "সেরা বাছাই" : "Best choice"}
                </p>
                <p className="font-display text-xl font-bold tracking-tight">
                  {result.best.sheet.label}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  {result.best.upsPerSheet} ups · {result.best.sheetsNeeded} {bn ? "শিট" : "sheets"} · {result.best.wastePct.toFixed(1)}% {bn ? "ওয়েস্ট" : "waste"}
                  {result.best.kgUsed !== undefined && ` · ${result.best.kgUsed.toFixed(2)} kg`}
                </p>
                {result.savingsKg !== undefined && result.savingsKg > 0.01 && (
                  <p className="text-sm font-semibold text-primary mt-2">
                    {bn ? `সবচেয়ে খারাপ অপশনের চেয়ে ~${result.savingsKg.toFixed(2)} kg কম কাগজ লাগবে।` : `Saves ~${result.savingsKg.toFixed(2)} kg paper vs worst option.`}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                  <th className="py-2">#</th>
                  <th>{bn ? "শিট" : "Sheet"}</th>
                  <th>Ups</th>
                  <th>{bn ? "শিট লাগবে" : "Sheets"}</th>
                  <th>{bn ? "ওয়েস্ট" : "Waste"}</th>
                  <th>m²</th>
                  <th>kg</th>
                </tr>
              </thead>
              <tbody>
                {result.options.map((o, idx) => (
                  <tr
                    key={o.sheet.id}
                    className={cn(
                      "border-t border-border/60",
                      idx === 0 && o.fits && "bg-primary/5"
                    )}
                  >
                    <td className="py-2 font-mono text-xs">{idx + 1}</td>
                    <td className="font-medium">{o.sheet.label}</td>
                    <td>{o.fits ? <>{o.upsPerSheet}{o.rotated && <span className="text-primary"> ↻</span>}</> : <span className="text-muted-foreground">—</span>}</td>
                    <td>{o.fits ? o.sheetsNeeded : "—"}</td>
                    <td className={cn(o.fits && o.wastePct < 20 && "text-primary", o.fits && o.wastePct > 40 && "text-destructive")}>
                      {o.fits ? `${o.wastePct.toFixed(1)}%` : "—"}
                    </td>
                    <td className="text-muted-foreground">{o.fits ? o.totalAreaM2.toFixed(2) : "—"}</td>
                    <td className="text-muted-foreground">{o.kgUsed !== undefined ? o.kgUsed.toFixed(2) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {result.best && (
            <div className="mt-5 rounded-lg border border-border bg-background/40 p-4">
              <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-3">
                {bn ? "সেরা বাছাই preview" : "Best option preview"}
              </p>
              <BestPreview
                sheetW={result.best.sheet.wMM}
                sheetH={result.best.sheet.hMM}
                gripper={gripper}
                cols={result.best.cols}
                rows={result.best.rows}
                pieceW={(result.best.rotated ? pieceH : pieceW) + bleed * 2}
                pieceH={(result.best.rotated ? pieceW : pieceH) + bleed * 2}
              />
            </div>
          )}

          <button
            onClick={downloadPDF}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-gradient-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-95 transition"
          >
            <Download className="h-4 w-4" />
            {bn ? "তুলনা PDF" : "Download Comparison PDF"}
          </button>
        </div>
      </div>
    </div>
  );
}

function BestPreview({
  sheetW, sheetH, gripper, cols, rows, pieceW, pieceH,
}: {
  sheetW: number; sheetH: number; gripper: number;
  cols: number; rows: number; pieceW: number; pieceH: number;
}) {
  const maxW = 600, maxH = 380;
  const scale = Math.min(maxW / sheetW, maxH / sheetH);
  const w = sheetW * scale, h = sheetH * scale;
  const pw = pieceW * scale, ph = pieceH * scale;
  const gy = gripper * scale;
  return (
    <div className="flex justify-center">
      <svg width={w + 30} height={h + 25} viewBox={`0 0 ${w + 30} ${h + 25}`} className="max-w-full">
        <g transform="translate(15, 10)">
          <rect x={0} y={0} width={w} height={h} fill="hsl(var(--background))" stroke="hsl(var(--foreground) / 0.6)" strokeWidth={1} />
          <rect x={0} y={0} width={w} height={gy} fill="hsl(var(--waste) / 0.25)" />
          {Array.from({ length: rows }).map((_, r) =>
            Array.from({ length: cols }).map((_, c) => (
              <rect
                key={`${r}-${c}`}
                x={c * pw}
                y={gy + r * ph}
                width={pw}
                height={ph}
                fill="hsl(var(--primary) / 0.18)"
                stroke="hsl(var(--primary))"
                strokeWidth={0.6}
              />
            ))
          )}
          <text x={w / 2} y={h + 14} fontSize={9} textAnchor="middle" fill="hsl(var(--muted-foreground))" fontFamily="JetBrains Mono">
            {cols} × {rows} = {cols * rows} ups · {formatU(sheetW, "mm", 0)} × {formatU(sheetH, "mm", 0)} mm
          </text>
        </g>
      </svg>
    </div>
  );
}
