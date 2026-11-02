import { pdfCur } from "@/lib/currency";
// Digital print quotation → A4 PDF (Bangla-safe). One section per part (roll print + optional board pasting),
// then order-level extras, profit/VAT and the selling price. Presentation only.
import jsPDF from "jspdf";
import { drawText, splitText, ensureBnFont } from "@/lib/quotation/pdfText";
import { SHOP, loadShopHeader } from "@/lib/shopHeader";
import { lenText, type DigitalResult } from "./compute";

const BRAND: [number, number, number] = [107, 36, 247];
const INK: [number, number, number] = [24, 24, 34];
const MUTED: [number, number, number] = [110, 110, 128];
const SOFT: [number, number, number] = [244, 243, 252];
const LINE: [number, number, number] = [226, 226, 236];
const WHITE: [number, number, number] = [255, 255, 255];
const money = (n: number) => `${pdfCur()} ${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

export type DigitalPdfPart = {
  title: string; mediaName: string; widthFt: number; sellRate: number; r: DigitalResult;
  board?: { label: string; boards: number; cost: number; paste: number } | null; total: number;
};

export async function buildDigitalPDF(o: {
  jobName: string; customer: string; parts: DigitalPdfPart[];
  extras: { label: string; amount: number }[]; production: number; profit: string; vat: string; grand: number;
}): Promise<jsPDF> {
  await ensureBnFont();
  await loadShopHeader();
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth(), pageH = doc.internal.pageSize.getHeight();
  const m = 40, cw = pageW - m * 2, right = pageW - m - 12;
  const T = (t: string, x: number, y: number, op?: Parameters<typeof drawText>[4]) => drawText(doc, t, x, y, op);
  let y = 0;
  const ensure = (need: number) => { if (y + need > pageH - 60) { doc.addPage(); y = 56; } };
  const row = (label: string, amount: number | null, bold = false) => {
    const lines = splitText(doc, label, 380, { size: 9 });
    ensure(lines.length * 12 + 8);
    lines.forEach((ln, i) => T(ln, m + 10, y + i * 12, { size: 9, color: INK, bold }));
    if (amount !== null) T(money(amount), right, y, { size: 9, bold: true, color: INK, align: "right" });
    y += lines.length * 12 + 4;
  };

  doc.setFillColor(...BRAND); doc.rect(0, 0, pageW, 6, "F");
  T(SHOP.name, m, 40, { size: 15, bold: true, color: BRAND });
  T(`${SHOP.line}`, m, 54, { size: 8, color: MUTED });
  T("ডিজিটাল প্রিন্ট কোটেশন", pageW - m, 40, { size: 13, bold: true, color: BRAND, align: "right" });
  T(new Date().toLocaleDateString("en-GB"), pageW - m, 56, { size: 9, color: INK, align: "right" });
  y = 92;
  if (o.jobName) { T(`কাজ: ${o.jobName}`, m, y, { size: 11, bold: true, color: INK }); y += 16; }
  if (o.customer) { T(`কাস্টমার: ${o.customer}`, m, y, { size: 10, color: INK }); y += 20; }

  o.parts.forEach((p) => {
    ensure(60);
    doc.setFillColor(...BRAND); doc.roundedRect(m, y, cw, 22, 6, 6, "F");
    T(p.title, m + 10, y + 15, { size: 10, bold: true, color: WHITE });
    T(money(p.total), right, y + 15, { size: 10, bold: true, color: WHITE, align: "right" });
    y += 34;
    T(`মিডিয়া: ${p.mediaName} (${p.widthFt} ফুট রোল) · রেট ${money(p.sellRate)} / sq ft`, m + 10, y, { size: 8, color: MUTED }); y += 16;
    p.r.items.forEach((it, k) => row(`${k + 1}. ${it.name || "ডিজিটাল প্রিন্ট"} — ${lenText(it.wIn, true)} × ${lenText(it.hIn, true)} × ${it.qty} = ${it.sqft} sq ft${it.panels > 1 || it.segs > 1 ? " (জোড়া)" : ""}`, it.sell));
    if (p.board) {
      row(`বোর্ডে লাগানো: ${p.board.label} × ${p.board.boards} টা বোর্ড`, p.board.cost);
      if (p.board.paste) row("পেস্টিং মব্যাক টু ব্যাক", p.board.paste);
    }
    doc.setDrawColor(...LINE); doc.line(m + 6, y, pageW - m - 6, y); y += 12;
  });
  o.extras.forEach((e) => row(e.label || "অন্যান্য", e.amount));

  ensure(90);
  const pct = (s: string) => parseFloat(s) || 0;
  const lines: [string, number][] = [["মোট খরচ", o.production]];
  if (pct(o.profit)) lines.push([`লাভ ${pct(o.profit)}%`, Math.round(o.production * pct(o.profit)) / 100]);
  if (pct(o.vat)) lines.push([`ভ্যাট / বাড়তি ${pct(o.vat)}%`, Math.round((o.grand - o.production * (1 + pct(o.profit) / 100)) * 100) / 100]);
  const h = 28 + lines.length * 16;
  doc.setFillColor(...SOFT); doc.roundedRect(m, y, cw, h, 8, 8, "F");
  lines.forEach(([l, v], i) => { T(l, m + 16, y + 18 + i * 16, { size: 9, color: INK }); T(money(v), right - 4, y + 18 + i * 16, { size: 9, color: INK, align: "right" }); });
  T("বিক্রি দাম", m + 16, y + h - 10, { size: 11, bold: true, color: INK });
  T(money(o.grand), right - 4, y + h - 10, { size: 14, bold: true, color: BRAND, align: "right" });
  return doc;
}
