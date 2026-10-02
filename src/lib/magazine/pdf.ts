// Draws the magazine forma (front + back, pages joined) into a jsPDF page.
import type jsPDF from "jspdf";
import { drawText } from "@/lib/quotation/pdfText";
import type { MagPlan } from "./forma";

const INK: [number, number, number] = [24, 24, 34];
const MUTED: [number, number, number] = [110, 110, 128];
const BRAND: [number, number, number] = [107, 36, 247];

/** Returns height used. */
export function drawFormaPdf(doc: jsPDF, plan: MagPlan, copies: number, x: number, y: number, w: number): number {
  const T = (t: string, tx: number, ty: number, o?: Parameters<typeof drawText>[4]) => drawText(doc, t, tx, ty, o);
  let cy = y;
  const machines = [...new Set(plan.lines.map((l) => l.machineName ? `${l.machineName} ${l.machineW}x${l.machineH}` : `${l.machineW}x${l.machineH}`))];
  T(`বেছে নেওয়া ফর্মা ভাগ: ${plan.label}   ·   মেশিন: ${machines.join(" + ")}`, x, cy + 10, { size: 9.5, bold: true, color: BRAND });
  cy += 20;
  T(`প্রেস শিট ${plan.pressSheets.toLocaleString("en-US")}  ·  সামনে-পিছনে মোট ছাপ ${plan.realImpressions.toLocaleString("en-US")}  ·  প্লেট ${plan.plates.toLocaleString("en-US")}  ·  কিনতে হবে ${plan.fullSheets.toLocaleString("en-US")} ফুল শিট (${plan.reams.toFixed(2)} রিম)`, x, cy + 8, { size: 8.5, color: INK });
  cy += 18;
  for (const l of plan.lines) {
    const b = l.block;
    const boxW = (w - 30) / 2;
    const s = Math.min(boxW / b.w, 90 / b.h);
    const bw = b.w * s, bh = b.h * s;
    T(`${l.size} পৃষ্ঠার ফর্মা × ${l.count}  —  মেশিন ${l.machineName ?? ""} ${l.machineW}x${l.machineH}  —  ফুল শিট ${l.piece.cutsX}x${l.piece.cutsY} = ${l.piece.parts} ভাগ, মেশিনের টুকরা ${l.piece.pieceW} x ${l.piece.pieceH}`, x, cy + 8, { size: 8.5, color: INK });
    cy += 16;
    ["সামনে", "পিছনে"].forEach((t, k) => {
      const ox = x + k * (boxW + 30) + (boxW - bw) / 2;
      T(t, ox + bw / 2, cy + 8, { size: 8, bold: true, color: MUTED, align: "center" });
      doc.setDrawColor(...INK);
      doc.setLineWidth(0.5);
      for (let r = 0; r < b.rows; r++) for (let c = 0; c < b.cols; c++) {
        doc.setFillColor(243, 240, 254);
        doc.rect(ox + c * b.cellW * s, cy + 14 + r * b.cellH * s, b.cellW * s, b.cellH * s, "FD");
      }
      doc.setLineWidth(1.4);
      doc.rect(ox, cy + 14, bw, bh);
      doc.setLineWidth(0.5);
    });
    cy += 14 + bh + 8;
    T(`প্লেট ${l.plates}টা  ·  ${l.count} x ${copies} = ${l.pressSheets.toLocaleString("en-US")} শিট  ·  ছাপ ${l.realImpressions.toLocaleString("en-US")} (সামনে + পিছনে)  ·  ফুল শিট ${l.fullSheets.toLocaleString("en-US")}  ·  ৳${l.total.toLocaleString("en-US")}`, x, cy + 8, { size: 8.5, color: INK });
    cy += 22;
  }
  return cy - y;
}
