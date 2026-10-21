import { pdfCur } from "@/lib/currency";
import { pdfCur } from "@/lib/currency";
// Blank cost pad → A4 PDF (Bangla-safe), same brand styling as the job cost sheet.
import { txPdf } from "@/lib/autoTx";
import jsPDF from "jspdf";
import { drawText, splitText, ensureBnFont } from "@/lib/quotation/pdfText";
import { SHOP, loadShopHeader } from "@/lib/shopHeader";
import { lineAmount, sheetTotals, num, isLineEmpty, type BlankSheet } from "./blank";

const BRAND: [number, number, number] = [107, 36, 247];
const INK: [number, number, number] = [24, 24, 34];
const MUTED: [number, number, number] = [110, 110, 128];
const SOFT: [number, number, number] = [244, 243, 252];
const LINE: [number, number, number] = [226, 226, 236];
const WHITE: [number, number, number] = [255, 255, 255];

const money = (n: number) =>
  `${pdfCur()} ${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

export async function buildBlankPDF(opts: {
  bn: boolean;
  title: string;
  sheets: BlankSheet[];
}): Promise<jsPDF> {
  await ensureBnFont();
  await loadShopHeader();
  const { bn, sheets } = opts;
  const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "portrait" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 40;
  const contentW = pageW - margin * 2;
  const T = (t: string, x: number, y: number, o?: Parameters<typeof drawText>[4]) =>
    drawText(doc, txPdf(t), x, y, o);

  doc.setFillColor(...BRAND);
  doc.rect(0, 0, pageW, 6, "F");
  T(SHOP.name, margin, 40, { size: 15, bold: true, color: BRAND });
  T(`${SHOP.line}`, margin, 54, { size: 8, color: MUTED });

  doc.setFillColor(...SOFT);
  doc.roundedRect(pageW - margin - 190, 24, 190, 52, 8, 8, "F");
  T(bn ? "হিসাব" : "COST PAD", pageW - margin - 14, 44, {
    size: 13, bold: true, color: BRAND, align: "right",
  });
  T(new Date().toLocaleDateString("en-GB"), pageW - margin - 14, 62, {
    size: 9, bold: true, color: INK, align: "right",
  });

  let y = 96;
  T(opts.title || (bn ? "হিসাব" : "Cost pad"), margin, y, { size: 12, bold: true, color: INK });
  y += 18;

  const colAmt = pageW - margin - 12;
  const boxCols = [margin + 230, margin + 290, margin + 350, margin + 410];

  const ensure = (need: number) => {
    if (y + need > pageH - 70) {
      doc.addPage();
      y = 56;
    }
  };

  let grand = 0;

  sheets.forEach((sh, sIdx) => {
    const t = sheetTotals(sh);
    grand += t.total;

    ensure(90);
    doc.setFillColor(...BRAND);
    doc.roundedRect(margin, y, contentW, 22, 6, 6, "F");
    T(`${sIdx + 1}. ${sh.name || (bn ? "হিসাব" : "Sheet")}`, margin + 12, y + 15, {
      size: 10, bold: true, color: WHITE,
    });
    y += 30;

    T(bn ? "বিবরণ" : "Description", margin + 12, y, { size: 8, color: MUTED });
    boxCols.forEach((cx, i) =>
      T(`${i + 1}`, cx, y, { size: 8, color: MUTED, align: "right" })
    );
    T(bn ? "টাকা" : "Amount", colAmt, y, { size: 8, color: MUTED, align: "right" });
    y += 6;
    doc.setDrawColor(...LINE);
    doc.line(margin + 6, y, pageW - margin - 6, y);
    y += 14;

    sh.lines.forEach((l) => {
      if (isLineEmpty(l)) return;
      const nameLines = splitText(doc, l.label || "—", 200, { size: 9 });
      const rowH = Math.max(16, nameLines.length * 12);
      ensure(rowH + 10);
      nameLines.forEach((ln, k) => T(ln, margin + 12, y + k * 12, { size: 9, color: INK }));
      [l.a, l.b, l.c, l.d].forEach((v, i) =>
        T((v ?? "").trim() === "" ? "—" : `${num(v)}`, boxCols[i], y, { size: 9, color: INK, align: "right" })
      );
      T(money(lineAmount(l)), colAmt, y, { size: 9, bold: true, color: INK, align: "right" });
      y += rowH + 4;
    });

    y += 6;
    ensure(90);
    doc.setFillColor(...SOFT);
    const detailsHeight = 42 + (t.markupAmount ? 16 : 0) + (t.extraAmount ? 16 : 0) + (t.perPiece !== null ? 16 : 0);
    doc.roundedRect(margin, y, contentW, detailsHeight, 8, 8, "F");
    T(bn ? "সাবটোটাল" : "Subtotal", margin + 16, y + 20, { size: 9, color: MUTED });
    T(money(t.subtotal), colAmt - 4, y + 20, { size: 10, bold: true, color: INK, align: "right" });
    let ly = y + 38;
    if (t.markupAmount) {
      T(`${bn ? "লাভ" : "Markup"} ${num(sh.markupPct)}%`, margin + 16, ly, { size: 9, color: MUTED });
      T(money(t.markupAmount), colAmt - 4, ly, { size: 9, bold: true, color: INK, align: "right" });
      ly += 16;
    }
    if (t.extraAmount) {
      T(`${bn ? "ভ্যাট / বাড়তি" : "VAT / extra"} ${num(sh.extraPct ?? "")}%`, margin + 16, ly, { size: 9, color: MUTED });
      T(money(t.extraAmount), colAmt - 4, ly, { size: 9, bold: true, color: INK, align: "right" });
      ly += 16;
    }
    if (t.perPiece !== null) {
      T(`${bn ? "প্রতি পিস" : "Per piece"} (${num(sh.pieces)})`, margin + 16, ly, { size: 9, color: MUTED });
      T(money(t.perPiece), colAmt - 4, ly, { size: 9, bold: true, color: INK, align: "right" });
    }
    y += detailsHeight + 8;

    T(bn ? "মোট" : "Total", margin + 16, y + 12, { size: 9.5, bold: true, color: BRAND });
    T(money(t.total), colAmt - 4, y + 12, { size: 11, bold: true, color: BRAND, align: "right" });
    y += 30;
  });

  if (sheets.length > 1) {
    ensure(56);
    doc.setFillColor(...BRAND);
    doc.roundedRect(margin, y, contentW, 40, 8, 8, "F");
    T(bn ? "সর্বমোট" : "GRAND TOTAL", margin + 20, y + 25, { size: 10, bold: true, color: WHITE });
    T(money(grand), pageW - margin - 20, y + 25, { size: 13, bold: true, color: WHITE, align: "right" });
  }

  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFillColor(...BRAND);
    doc.rect(0, pageH - 20, pageW, 20, "F");
    T(`${SHOP.name} | ${SHOP.phone}`, margin, pageH - 7, { size: 7.5, color: WHITE });
    T(`Page ${p} / ${pages}`, pageW - margin, pageH - 7, { size: 7.5, color: WHITE, align: "right" });
  }

  return doc;
}
