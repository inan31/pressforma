// Draws the magazine forma (front + back, pages joined) into a jsPDF page.
import { txPdf, pdfBn } from "@/lib/autoTx";
import type jsPDF from "jspdf";
import { drawText } from "@/lib/quotation/pdfText";
import type { MagPlan } from "./forma";
import { trimOffText, trimPaperNote } from "./forma";
import { formatIn, readUnit, UNIT_LABEL_SHORT } from "@/lib/units";
import { formaImposition, formaStyleLabel, isSamePlateStyle, samePlateImposition, type FormaStyle, type ImpositionSide } from "./imposition";

const INK: [number, number, number] = [24, 24, 34];
const MUTED: [number, number, number] = [110, 110, 128];
const BRAND: [number, number, number] = [107, 36, 247];

/** Returns height used. */
export function drawFormaPdf(doc: jsPDF, plan: MagPlan, copies: number, x: number, y: number, w: number, style: FormaStyle = "back-to-back"): number {
  const un = readUnit(); const U = UNIT_LABEL_SHORT[un]; const f = (n: number) => formatIn(n, un);
  const T = (t: string, tx: number, ty: number, o?: Parameters<typeof drawText>[4]) => drawText(doc, txPdf(t), tx, ty, o);
  let cy = y;
  const machines = [...new Set(plan.lines.map((l) => l.machineName ? `${l.machineName} ${f(l.machineW)}x${f(l.machineH)} ${U}` : `${f(l.machineW)}x${f(l.machineH)} ${U}`))];
  T(`বেছে নেওয়া ফর্মা ভাগ: ${plan.label}   ·   মেশিন: ${machines.join(" + ")}`, x, cy + 10, { size: 9.5, bold: true, color: BRAND });
  cy += 20;
  T(`প্রেস শিট ${plan.pressSheets.toLocaleString("en-US")}  ·  সামনে-পিছনে মোট ছাপা ${plan.realImpressions.toLocaleString("en-US")}  ·  প্লেট ${plan.plates.toLocaleString("en-US")}  ·  কিনতে হবে ${plan.fullSheets.toLocaleString("en-US")} ফুল শিট (${plan.reams.toFixed(2)} রিম)`, x, cy + 8, { size: 8.5, color: INK });
  cy += 18;
  if (style !== "back-to-back" && style !== "auto") {
    const methodInfo = style === "b2b-16"
      ? "একই প্লেট, উপর-নিচে উল্টে দ্বিতীয় ছাপ (দুই কিনারায় গ্রিপার)"
      : isSamePlateStyle(style)
        ? "একই প্লেট, একই গ্রিপার রেখে বাম-ডানে উল্টে দ্বিতীয় ছাপ"
        : "সামনে ও পিছনের আলাদা প্লেট-সেট";
    T(`${formaStyleLabel(style)} · ${methodInfo}`, x, cy + 8, { size: 8.5, bold: true, color: BRAND });
    cy += 14;
  }
  if (plan.lines.some((l) => l.piece.trimmed)) { T(trimPaperNote(pdfBn()), x, cy + 8, { size: 8, color: MUTED }); cy += 12; }
  let pageStart = 1;
  for (const l of plan.lines) {
    const ls: FormaStyle = l.style ?? (style === "auto" ? "back-to-back" : style);
    const b = l.block;
    const boxW = (w - 30) / 2;
    const s = Math.min(boxW / b.w, 64 / b.h);
    const bw = b.w * s, bh = b.h * s;
    T(`${l.size} পৃষ্ঠার ফর্মা × ${l.count}  —  মেশিন ${l.machineName ?? ""} ${f(l.machineW)}x${f(l.machineH)} ${U}  —  ফুল শিট ${l.piece.cutsX}x${l.piece.cutsY} = ${l.piece.parts} ভাগ${l.piece.trimmed ? `, পোলারে ${trimOffText(l.piece.rawW ?? 0, l.piece.rawH ?? 0, l.piece.pieceW, l.piece.pieceH, pdfBn(), un)}` : ""}, মেশিনের টুকরো ${f(l.piece.pieceW)} x ${f(l.piece.pieceH)} ${U}`, x, cy + 8, { size: 8.5, color: INK });
    cy += 16;
    for (let formaNo = 0; formaNo < l.count; formaNo++) {
      const startPage = pageStart + formaNo * l.size;
      const imposed = formaImposition(l.size, startPage, ls);
      const samePlate = isSamePlateStyle(ls) && (l.size === 8 || l.size === 16)
        ? samePlateImposition(l.size, startPage)
        : undefined;
      T(`পৃষ্ঠা ${startPage}-${startPage + l.size - 1}${ls !== "back-to-back" ? ` · ${formaStyleLabel(ls)}${ls === "b2b-16" ? " (একই প্লেট, উপর-নিচে উল্টে, 2-Gripper, মাঝে কেটে 2 কপি)" : isSamePlateStyle(ls) ? " (একই প্লেট, পাশে উল্টে, মাঝে কেটে 2 কপি)" : " (আলাদা প্লেট)"}` : ""}`, x, cy + 8, { size: 7.5, bold: true, color: MUTED });
      cy += 11;
      (["front", "back"] as const).forEach((side, k) => {
        const ox = x + k * (boxW + 30) + (boxW - bw) / 2;
        T(samePlate ? (side === "front" ? "একই প্লেটের সেটআপ" : "কাগজ ঘুরিয়ে দ্বিতীয় ছাপ") : side === "front" ? "সামনে" : "পিছনে", ox + bw / 2, cy + 8, { size: 8, bold: true, color: MUTED, align: "center" });
        drawSide(doc, samePlate ? (side === "front" ? samePlate.plate : samePlate.turned) : imposed[side], ox, cy + 14, b.cellW * s, b.cellH * s, ls === "jury-8-8" && l.size === 16);
        doc.setDrawColor(...INK);
        doc.setLineWidth(1.2);
        doc.rect(ox, cy + 14, bw, bh);
      });
      cy += 14 + bh + 8;
    }
    pageStart += l.size * l.count;
    const div = (l.piece.ups ?? 1) * (isSamePlateStyle(ls) ? 2 : 1);
    T(`প্লেট ${l.plates}টা  ·  ${l.count} x ${copies}${div > 1 ? ` ÷ ${div}` : ""} = ${l.pressSheets.toLocaleString("en-US")} শিট  ·  ছাপ ${l.realImpressions.toLocaleString("en-US")} (সামনে + পিছনে)  ·  ফুল শিট ${l.fullSheets.toLocaleString("en-US")}  ·  ৳${l.total.toLocaleString("en-US")}`, x, cy + 8, { size: 8.5, color: INK });
    cy += 22;
  }
  return cy - y;
}

function drawSide(doc: jsPDF, side: ImpositionSide, x: number, y: number, cellW: number, cellH: number, jury: boolean) {
  const cols = side[0]?.length ?? 0;
  side.forEach((row, r) => row.forEach((cell, c) => {
    const cx = x + c * cellW;
    const cy = y + r * cellH;
    doc.setDrawColor(...INK);
    doc.setFillColor(243, 240, 254);
    doc.setLineWidth(0.45);
    doc.rect(cx, cy, cellW, cellH, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(...INK);
    doc.text(String(cell.page), cx + cellW / 2, cy + cellH * 0.45, { align: "center" });
    drawArrow(doc, cx + cellW / 2, cy + cellH * 0.7, Math.min(cellW, cellH) * 0.22, cell.head);
  }));
  if (jury && cols > 1) {
    const splitX = x + Math.floor(cols / 2) * cellW;
    doc.setDrawColor(...BRAND);
    doc.setLineWidth(2);
    doc.setLineDashPattern([3, 2], 0);
    doc.line(splitX, y, splitX, y + side.length * cellH);
    doc.setLineDashPattern([], 0);
  }
}

function drawArrow(doc: jsPDF, x: number, y: number, len: number, head: "up" | "down" | "left" | "right") {
  const dx = head === "left" ? -len : head === "right" ? len : 0;
  const dy = head === "up" ? -len : head === "down" ? len : 0;
  const ex = x + dx;
  const ey = y + dy;
  doc.setDrawColor(...BRAND);
  doc.setLineWidth(0.8);
  doc.line(x, y, ex, ey);
  if (dx === 0) {
    doc.line(ex, ey, ex - len * 0.22, ey - Math.sign(dy) * len * 0.25);
    doc.line(ex, ey, ex + len * 0.22, ey - Math.sign(dy) * len * 0.25);
  } else {
    doc.line(ex, ey, ex - Math.sign(dx) * len * 0.25, ey - len * 0.22);
    doc.line(ex, ey, ex - Math.sign(dx) * len * 0.25, ey + len * 0.22);
  }
}
