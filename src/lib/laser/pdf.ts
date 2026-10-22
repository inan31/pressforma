import { pdfCur } from "@/lib/currency";
// Colour laser / book quotation → A4 PDF (Bangla-safe). Presentation only.
import jsPDF from "jspdf";
import { drawText, splitText, ensureBnFont } from "@/lib/quotation/pdfText";
import { SHOP, loadShopHeader } from "@/lib/shopHeader";
import { inchFmt, type DrawingPlan, type Fmt } from "./geometry";
import { txPdf } from "@/lib/autoTx";

const BRAND: [number, number, number] = [107, 36, 247];
const INK: [number, number, number] = [24, 24, 34];
const MUTED: [number, number, number] = [110, 110, 128];
const SOFT: [number, number, number] = [244, 243, 252];
const LINE: [number, number, number] = [226, 226, 236];
const WHITE: [number, number, number] = [255, 255, 255];
const money = (n: number) => `${pdfCur()} ${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

export type PdfRow = { text: string; qty: string; amount: number; note?: string };

export async function buildLaserPDF(o: { title: string; jobName: string; customer: string; rows: PdfRow[]; grand: number; showCost: boolean; costNote?: string; production: number; layouts?: DrawingPlan[]; fmt?: Fmt }): Promise<jsPDF> {
  const fmt = o.fmt ?? inchFmt;
  const L = txPdf;
  const TONES: [number, number, number][] = [[107, 36, 247], [214, 31, 128], [17, 94, 207], [20, 113, 74], [245, 158, 11], [210, 26, 54], [117, 36, 205], [40, 140, 90]];
  await ensureBnFont();
  await loadShopHeader();
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth(), pageH = doc.internal.pageSize.getHeight();
  const m = 40, cw = pageW - m * 2, right = pageW - m - 12;
  const T = (t: string, x: number, y: number, op?: Parameters<typeof drawText>[4]) => drawText(doc, t, x, y, op);
  let y = 0;
  const ensure = (need: number) => { if (y + need > pageH - 60) { doc.addPage(); y = 56; } };
  doc.setFillColor(...BRAND); doc.rect(0, 0, pageW, 6, "F");
  T(SHOP.name, m, 40, { size: 15, bold: true, color: BRAND });
  T(`${SHOP.line}`, m, 54, { size: 8, color: MUTED });
  T(o.showCost ? `${o.title} — ${L("দোকানের হিসাব")}` : o.title, pageW - m, 40, { size: 13, bold: true, color: BRAND, align: "right" });
  T(new Date().toLocaleDateString("en-GB"), pageW - m, 56, { size: 9, color: INK, align: "right" });
  y = 92;
  if (o.jobName) { T(`${L("কাজ")}: ${o.jobName}`, m, y, { size: 11, bold: true, color: INK }); y += 16; }
  if (o.customer) { T(`${L("কাস্টমার")}: ${o.customer}`, m, y, { size: 10, color: INK }); y += 20; }
  doc.setFillColor(...BRAND); doc.roundedRect(m, y, cw, 22, 6, 6, "F");
  T(L("বিবরণ"), m + 10, y + 15, { size: 9, bold: true, color: WHITE });
  T(L("পরিমাণ"), m + 360, y + 15, { size: 9, bold: true, color: WHITE, align: "right" });
  T(L("টাকা"), right, y + 15, { size: 9, bold: true, color: WHITE, align: "right" });
  y += 34;
  o.rows.forEach((r, k) => {
    const lines = splitText(doc, `${k + 1}. ${r.text}`, 290, { size: 9 });
    const notes = o.showCost && r.note ? splitText(doc, r.note, 290, { size: 8 }) : [];
    ensure((lines.length + notes.length) * 12 + 12);
    lines.forEach((ln, i) => T(ln, m + 10, y + i * 12, { size: 9, color: INK }));
    notes.forEach((ln, i) => T(ln, m + 10, y + (lines.length + i) * 12, { size: 8, color: MUTED }));
    T(r.qty, m + 360, y, { size: 9, color: INK, align: "right" });
    T(money(r.amount), right, y, { size: 9, bold: true, color: INK, align: "right" });
    y += (lines.length + notes.length) * 12 + 6;
    doc.setDrawColor(...LINE); doc.line(m + 6, y - 2, pageW - m - 6, y - 2); y += 8;
  });
  ensure(80);
  const h = o.showCost ? 66 : 44;
  doc.setFillColor(...SOFT); doc.roundedRect(m, y, cw, h, 8, 8, "F");
  T(L("সর্বমোট"), m + 16, y + 27, { size: 11, bold: true, color: INK });
  T(money(o.grand), right - 4, y + 27, { size: 14, bold: true, color: BRAND, align: "right" });
  if (o.showCost) T(`${L("উৎপাদন খরচ")} ${money(o.production)}${o.costNote ? ` · ${o.costNote}` : ""}`, m + 16, y + 50, { size: 8, color: MUTED });
  if (false && o.showCost && o.layouts?.length) { // no layout drawing in PDF
    doc.addPage(); y = 50; T(L("লেআউট"), m, y, { size: 15, bold: true, color: BRAND }); y += 25;
    for (const plan of o.layouts) {
      if (!(plan.W > 0 && plan.H > 0)) continue;
      const scale = Math.min(260 / plan.W, 260 / plan.H), W = plan.W * scale, H = plan.H * scale;
      const legend = plan.legend ?? [];
      const notes = splitText(doc, plan.note, cw, { size: 8 });
      ensure(H + 65 + (notes.length + legend.length) * 12);
      T(plan.title, m, y, { size: 10, bold: true, color: INK }); y += 17;
      T(`${L("শিট")} ${fmt(plan.W)} × ${fmt(plan.H)}`, m, y, { size: 8, color: MUTED }); y += 12;
      doc.setDrawColor(...INK); doc.setFillColor(...WHITE); doc.rect(m, y, W, H, "FD");
      for (const c of plan.cells) {
        const x = m + c.x * scale, cy = y + c.y * scale, w = c.w * scale, h = c.h * scale;
        if (c.tone !== undefined) { const t = TONES[c.tone % TONES.length]; doc.setDrawColor(...t); if (c.empty) { doc.setFillColor(...WHITE); doc.setLineDashPattern([2, 2], 0); } else doc.setFillColor(t[0] + (255 - t[0]) * 0.75, t[1] + (255 - t[1]) * 0.75, t[2] + (255 - t[2]) * 0.75); doc.rect(x, cy, w, h, "FD"); doc.setLineDashPattern([], 0); }
        else { doc.setDrawColor(...(c.color === false ? MUTED : BRAND)); doc.setFillColor(...(c.page === null ? WHITE : SOFT)); doc.rect(x, cy, w, h, "FD"); }
        if (c.label && w > 12 && h > 12) T(c.label, x + w / 2, cy + h / 2 + 3, { size: Math.min(9, Math.max(5, Math.min(w, h) / 5)), align: "center", color: INK });
        if (c.fold) { doc.setDrawColor(210, 35, 55); doc.setLineDashPattern([3, 2], 0); doc.line(c.turned ? x : x + w, c.turned ? cy + h : cy, x + w, cy + h); doc.setLineDashPattern([], 0); }
      }
      y += H + 14;
      legend.forEach((g) => { const t = TONES[g.tone % TONES.length]; doc.setFillColor(t[0] + (255 - t[0]) * 0.5, t[1] + (255 - t[1]) * 0.5, t[2] + (255 - t[2]) * 0.5); doc.rect(m, y - 7, 8, 8, "F"); T(g.label, m + 13, y, { size: 8, color: INK }); y += 12; });
      notes.forEach(ln => { T(ln, m, y, { size: 8, color: MUTED }); y += 12; }); y += 20;
    }
  }
  return doc;
}
