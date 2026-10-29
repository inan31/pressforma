import SheetPlan from "@/components/press/SheetPlan";
import { useI18n } from "@/lib/i18n";
// Pasting: short cut sentence + optional "লেআউট দেখুন" picture for an other-paper/board layer. Presentation only.
import { useState } from "react";
import type { PasteFit, PastePrint } from "@/lib/press/segment";

const f = (n: number) => String(Math.round(n * 100) / 100);

export default function PasteFitView({ fit, name, sheets }: { fit: PasteFit; name?: string; sheets: number }) {
  const [open, setOpen] = useState(false);
  const { sheetW: W, sheetH: H, pieceW: pw, pieceH: ph, across, down, perSheet } = fit;
  const k = Math.min(260 / W, 200 / H);
  return (
    <div className="mt-1 rounded-md border border-dashed border-border bg-muted/30 p-2 text-xs">
      <p>{name ? `${name}: ` : ""}{f(W)}×{f(H)} শিট থেকে {f(pw)}×{f(ph)} মাপের {perSheet} টা ({across}×{down}) হয় — মোট {sheets} শিট লাগবে।</p>
      <button type="button" data-ro-ok className="mt-1 font-semibold text-primary underline" onClick={() => setOpen((o) => !o)}>{open ? "লেআউট বন্ধ করুন" : "লেআউট দেখুন"}</button>
      {open && (
        <svg width={W * k + 2} height={H * k + 2} className="mt-2 block max-w-full">
          <rect x={1} y={1} width={W * k} height={H * k} className="fill-background stroke-foreground" strokeWidth={1.5} />
          {Array.from({ length: across * down }, (_, i) => {
            const c = i % across, r = Math.floor(i / across);
            return <rect key={i} x={1 + c * pw * k} y={1 + r * ph * k} width={pw * k} height={ph * k} className="fill-primary/20 stroke-primary" strokeWidth={1} />;
          })}
        </svg>
      )}
    </div>
  );
}

/** Printed paste layer: cut, machine and plates — layout hidden until tapped (presentation only). */
export function PastePrintView({ p, name }: { p: PastePrint; name?: string }) {
  const bn = useI18n().lang !== "en";
  return (
    <div className="mt-1 space-y-2 rounded-md border border-dashed border-border bg-muted/30 p-2 text-xs">
      <p>{name ? `${name}: ` : ""}{f(p.sheetW)}×{f(p.sheetH)} ফুল শিট {p.cutsX}×{p.cutsY} = {p.cutsX * p.cutsY} ভাগ, প্রতি ভাগ {f(p.pieceW)}×{f(p.pieceH)} — মেশিন {f(p.machineW)}×{f(p.machineH)}, প্রতি ভাগে {p.ups}টা। মেশিনে {p.pressSheets} শিট, {p.reused ? "উপরের প্লেটেই ছাপা" : `প্লেট ${p.plates}টা`}।</p>
      {p.plan && p.sheetW > 0 && p.sheetH > 0 && (
        <SheetPlan sheetW={p.sheetW} sheetH={p.sheetH} cutsX={p.cutsX} cutsY={p.cutsY} pieceW={p.pieceW} pieceH={p.pieceH}
          cols={p.plan.cols} rows={p.plan.rows} stripCols={p.plan.stripCols} stripRows={p.plan.stripRows}
          prodW={p.plan.prodW} prodH={p.plan.prodH} rotated={p.plan.rotated} gripper={p.plan.gripper} margin={p.plan.margin} gap={p.plan.gap}
          machineW={p.machineW} machineH={p.machineH} upsPerPiece={p.ups} wastePct={p.plan.wastePct} bn={bn} mode="single" />
      )}
    </div>
  );
}
