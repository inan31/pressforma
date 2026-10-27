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
  const [open, setOpen] = useState(false);
  const W = p.sheetW, H = p.sheetH;
  const k = W > 0 && H > 0 ? Math.min(260 / W, 200 / H) : 0;
  return (
    <div className="mt-1 rounded-md border border-dashed border-border bg-muted/30 p-2 text-xs">
      <p>{name ? `${name}: ` : ""}{f(W)}×{f(H)} ফুল শিট {p.cutsX}×{p.cutsY} = {p.cutsX * p.cutsY} ভাগ, প্রতি ভাগ {f(p.pieceW)}×{f(p.pieceH)} — মেশিন {f(p.machineW)}×{f(p.machineH)}, প্রতি ভাগে {p.ups}টা। মেশিনে {p.pressSheets} শিট, {p.reused ? "উপরের প্লেটেই ছাপা" : `প্লেট ${p.plates}টা`}।</p>
      <button type="button" data-ro-ok className="mt-1 font-semibold text-primary underline" onClick={() => setOpen((o) => !o)}>{open ? "লেআউট বন্ধ করুন" : "লেআউট দেখুন"}</button>
      {open && k > 0 && (
        <svg width={W * k + 2} height={H * k + 2} className="mt-2 block max-w-full">
          <rect x={1} y={1} width={W * k} height={H * k} className="fill-background stroke-foreground" strokeWidth={1.5} />
          {Array.from({ length: p.cutsX * p.cutsY }, (_, i) => {
            const c = i % p.cutsX, r = Math.floor(i / p.cutsX);
            return <rect key={i} x={1 + c * p.pieceW * k} y={1 + r * p.pieceH * k} width={p.pieceW * k} height={p.pieceH * k} className="fill-primary/20 stroke-primary" strokeWidth={1} />;
          })}
        </svg>
      )}
    </div>
  );
}
