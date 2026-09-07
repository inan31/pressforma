// Job cost sheet → A4 PDF (Bangla-safe, no quotation page involved).
import jsPDF from "jspdf";
import { drawText, splitText, ensureBnFont } from "@/lib/quotation/pdfText";
import { BRAND_NAME, BRAND_PHONE, BRAND_ADDRESS } from "@/lib/quotation";
import { cutPlanSentence, type CostResult } from "./engine";

export type JobPdfInput = {
  bn: boolean;
  jobName: string;
  qty: number;
  prodW: number;
  prodH: number;
  sheetW: number;
  sheetH: number;
  sheetPrice: number;
  machineW: number;
  machineH: number;
  pieceW: number;
  pieceH: number;
  parts: number;
  cutsX: number;
  cutsY: number;
  upsPerPiece: number;
  upsPerSheet: number;
  cost: CostResult;
};

const BRAND: [number, number, number] = [107, 36, 247];
const INK: [number, number, number] = [24, 24, 34];
const MUTED: [number, number, number] = [110, 110, 128];
const SOFT: [number, number, number] = [244, 243, 252];
const LINE: [number, number, number] = [226, 226, 236];
const WHITE: [number, number, number] = [255, 255, 255];

const money = (n: number) =>
  `Tk ${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

export async function buildJobPDF(i: JobPdfInput): Promise<jsPDF> {
  await ensureBnFont();
  const bn = i.bn;
  const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "portrait" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 40;
  const contentW = pageW - margin * 2;
  const T = (t: string, x: number, y: number, o?: Parameters<typeof drawText>[4]) =>
    drawText(doc, t, x, y, o);

  // Header
  doc.setFillColor(...BRAND);
  doc.rect(0, 0, pageW, 6, "F");
  T(BRAND_NAME, margin, 40, { size: 15, bold: true, color: BRAND });
  T(`${BRAND_ADDRESS}  |  ${BRAND_PHONE}`, margin, 54, { size: 8, color: MUTED });

  doc.setFillColor(...SOFT);
  doc.roundedRect(pageW - margin - 190, 24, 190, 52, 8, 8, "F");
  T(bn ? "কস্ট শিট" : "COST SHEET", pageW - margin - 14, 44, {
    size: 13, bold: true, color: BRAND, align: "right",
  });
  T(new Date().toLocaleDateString("en-GB"), pageW - margin - 14, 62, {
    size: 9, bold: true, color: INK, align: "right",
  });

  let y = 96;

  // Job summary card
  const rows: [string, string][] = [
    [bn ? "কাজ" : "Job", i.jobName || (bn ? "প্রিন্টিং জব" : "Printing job")],
    [bn ? "কোয়ান্টিটি" : "Quantity", `${i.qty}`],
    [bn ? "প্রোডাক্ট সাইজ" : "Product size", `${i.prodW} x ${i.prodH} in`],
    [bn ? "শিট" : "Sheet", `${i.sheetW} x ${i.sheetH} in  @ ${money(i.sheetPrice)}`],
    [bn ? "প্রিন্ট এরিয়া" : "Print area", `${i.machineW} x ${i.machineH} in`],
    [bn ? "টুকরা" : "Cut piece", `${i.parts} x (${i.pieceW} x ${i.pieceH} in)`],
  ];
  const boxH = 26 + rows.length * 14 + 8;
  doc.setDrawColor(...LINE);
  doc.setFillColor(252, 252, 255);
  doc.roundedRect(margin, y, contentW, boxH, 8, 8, "FD");
  T(bn ? "কাজের তথ্য" : "JOB DETAILS", margin + 16, y + 18, {
    size: 8, bold: true, color: BRAND,
  });
  let ry = y + 36;
  rows.forEach(([k, v]) => {
    T(k, margin + 16, ry, { size: 8.5, color: MUTED });
    T(v, margin + 130, ry, { size: 9, color: INK });
    ry += 14;
  });
  y += boxH + 16;

  // Plan strip
  const stats: [string, string][] = [
    [bn ? "প্রতি কাটা শিটে প্রোডাক্ট" : "Products per cut sheet", `${i.upsPerPiece}`],
    [bn ? "এক ফুল শিটে মোট প্রোডাক্ট" : "Products per full sheet", `${i.upsPerSheet}`],
    [bn ? "বাজারের ফুল শিট লাগবে" : "Full sheets needed", `${i.cost.totalSheets}`],
    [bn ? "মেশিনে মোট ছাপবে" : "Total press sheets", `${i.cost.cutPieces}`],
  ];
  const cw = contentW / stats.length;
  doc.setFillColor(...SOFT);
  doc.roundedRect(margin, y, contentW, 42, 8, 8, "F");
  stats.forEach(([k, v], idx) => {
    const cx = margin + cw * idx + cw / 2;
    T(k, cx, y + 16, { size: 7.5, color: MUTED, align: "center" });
    T(v, cx, y + 33, { size: 12, bold: true, color: INK, align: "center" });
  });
  y += 42 + 14;

  // Plain-language cutting instruction
  const cutLine = cutPlanSentence(
    i.sheetW, i.sheetH,
    {
      cutsX: i.cutsX, cutsY: i.cutsY, parts: i.parts,
      pieceW: i.pieceW, pieceH: i.pieceH,
      upsPerPiece: i.upsPerPiece, upsPerSheet: i.upsPerSheet,
    },
    bn, true,
  );
  const cutLines = splitText(doc, cutLine, contentW - 32, { size: 9, bold: true });
  const cutH = 20 + cutLines.length * 12;
  doc.setDrawColor(...BRAND);
  doc.setFillColor(250, 249, 255);
  doc.roundedRect(margin, y, contentW, cutH, 8, 8, "FD");
  T(bn ? "কাটার নির্দেশ" : "CUTTING INSTRUCTION", margin + 16, y + 14, {
    size: 7.5, bold: true, color: BRAND,
  });
  cutLines.forEach((ln, k) =>
    T(ln, margin + 16, y + 28 + k * 12, { size: 9, bold: true, color: INK }),
  );
  y += cutH + 18;



  // Steps table
  const amtRight = pageW - margin - 12;
  const drawHead = () => {
    doc.setFillColor(...BRAND);
    doc.roundedRect(margin, y, contentW, 24, 6, 6, "F");
    doc.rect(margin, y + 12, contentW, 12, "F");
    T("#", margin + 12, y + 16, { size: 8, bold: true, color: WHITE });
    T(bn ? "বিবরণ" : "DESCRIPTION", margin + 30, y + 16, { size: 8, bold: true, color: WHITE });
    T(bn ? "হিসাব" : "FORMULA", margin + 230, y + 16, { size: 8, bold: true, color: WHITE });
    T(bn ? "টাকা" : "AMOUNT", amtRight, y + 16, { size: 8, bold: true, color: WHITE, align: "right" });
    y += 24;
  };
  drawHead();

  i.cost.steps.forEach((s, idx) => {
    const label = bn ? s.labelBn : s.labelEn;
    const nameLines = splitText(doc, label, 190, { size: 9 });
    const formLines = splitText(doc, s.formula, 190, { size: 8.5 });
    const rowH = Math.max(22, Math.max(nameLines.length, formLines.length) * 12 + 10);
    if (y + rowH > pageH - 150) {
      doc.addPage();
      y = 56;
      drawHead();
    }
    if (idx % 2 === 1) {
      doc.setFillColor(249, 249, 253);
      doc.rect(margin, y, contentW, rowH, "F");
    }
    T(`${idx + 1}`, margin + 12, y + 14, { size: 8.5, color: MUTED });
    nameLines.forEach((ln, k) => T(ln, margin + 30, y + 14 + k * 12, { size: 9, color: INK }));
    formLines.forEach((ln, k) =>
      T(ln, margin + 230, y + 14 + k * 12, { size: 8.5, color: MUTED }),
    );
    T(s.isMoney ? money(s.value) : `${s.value}`, amtRight, y + 14, {
      size: 9, bold: true, color: INK, align: "right",
    });
    doc.setDrawColor(238, 238, 246);
    doc.line(margin + 6, y + rowH, pageW - margin - 6, y + rowH);
    y += rowH;
  });

  y += 18;

  // Totals
  const totW = 264;
  const totX = pageW - margin - totW;
  const totH = 74;
  if (y + totH > pageH - 90) {
    doc.addPage();
    y = 56;
  }
  doc.setFillColor(...SOFT);
  doc.roundedRect(totX, y, totW, totH, 8, 8, "F");
  doc.setFillColor(...BRAND);
  doc.roundedRect(totX + 6, y + 8, totW - 12, 34, 7, 7, "F");
  T(bn ? "সর্বমোট" : "GRAND TOTAL", totX + 16, y + 30, { size: 9.5, bold: true, color: WHITE });
  T(money(i.cost.grandTotal), totX + totW - 16, y + 30, {
    size: 12, bold: true, color: WHITE, align: "right",
  });
  T(bn ? "প্রতি পিস" : "Per piece", totX + 16, y + 60, { size: 9, color: MUTED });
  T(money(i.cost.perPiece), totX + totW - 16, y + 60, {
    size: 10, bold: true, color: INK, align: "right",
  });

  // Footer
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFillColor(...BRAND);
    doc.rect(0, pageH - 20, pageW, 20, "F");
    T(`${BRAND_NAME} | ${BRAND_PHONE}`, margin, pageH - 7, { size: 7.5, color: WHITE });
    T(`Page ${p} / ${pages}`, pageW - margin, pageH - 7, {
      size: 7.5, color: WHITE, align: "right",
    });
  }

  return doc;
}
