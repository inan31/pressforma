import { pdfCur } from "@/lib/currency";
import { pdfCur } from "@/lib/currency";
// Digital print quotation / cost sheet → A4 PDF (Bangla-safe), brand style like the cost pad.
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

export async function buildDigitalPDF(o: {
  jobName: string; customer: string; mediaName: string; widthFt: number; sellRate: number;
  r: DigitalResult; extras: { label: string; amount: number }[]; grand: number;
  showCost: boolean; mediaCost: number;
}): Promise<jsPDF> {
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
  T("ডিজিটাল প্রিন্ট কোটেশন", pageW - m, 40, { size: 13, bold: true, color: BRAND, align: "right" });
  T(new Date().toLocaleDateString("en-GB"), pageW - m, 56, { size: 9, color: INK, align: "right" });
  y = 92;
  if (o.jobName) { T(`কাজ: ${o.jobName}`, m, y, { size: 11, bold: true, color: INK }); y += 16; }
  if (o.customer) { T(`কাস্টমার: ${o.customer}`, m, y, { size: 10, color: INK }); y += 16; }
  T(`মিডিয়া: ${o.mediaName} (${o.widthFt} ফুট রোল) · রেট ${money(o.sellRate)} / sq ft`, m, y, { size: 9, color: MUTED }); y += 20;

  const cols = { size: m + 230, qty: m + 300, sq: m + 380 };
  doc.setFillColor(...BRAND); doc.roundedRect(m, y, cw, 22, 6, 6, "F");
  T("বিবরণ", m + 10, y + 15, { size: 9, bold: true, color: WHITE });
  T("পিস", cols.qty, y + 15, { size: 9, bold: true, color: WHITE, align: "right" });
  T("sq ft", cols.sq, y + 15, { size: 9, bold: true, color: WHITE, align: "right" });
  T("টাকা", right, y + 15, { size: 9, bold: true, color: WHITE, align: "right" });
  y += 34;
  o.r.items.forEach((it, k) => {
    const name = `${k + 1}. ${it.name || "ডিজিটাল প্রিন্ট"} — ${lenText(it.wIn, true)} × ${lenText(it.hIn, true)}${it.panels > 1 ? ` (${it.panels} টুকরা জোড়া)` : ""}${it.segs > 1 ? ` (লম্বায় ${it.segs} টুকরা জোড়া)` : ""}`;
    const lines = splitText(doc, name, 300, { size: 9 });
    ensure(lines.length * 12 + 10);
    lines.forEach((ln, i) => T(ln, m + 10, y + i * 12, { size: 9, color: INK }));
    T(String(it.qty), cols.qty, y, { size: 9, color: INK, align: "right" });
    T(String(it.sqft), cols.sq, y, { size: 9, color: INK, align: "right" });
    T(money(it.sell), right, y, { size: 9, bold: true, color: INK, align: "right" });
    y += lines.length * 12 + 6;
    doc.setDrawColor(...LINE); doc.line(m + 6, y - 2, pageW - m - 6, y - 2); y += 8;
  });
  o.extras.forEach((e) => { ensure(18); T(e.label || "অন্যান্য", m + 10, y, { size: 9, color: INK }); T(money(e.amount), right, y, { size: 9, bold: true, color: INK, align: "right" }); y += 18; });

  ensure(80);
  const h = o.showCost ? 70 : 48;
  doc.setFillColor(...SOFT); doc.roundedRect(m, y, cw, h, 8, 8, "F");
  T(`মোট ${o.r.totalSqft} sq ft`, m + 16, y + 20, { size: 10, color: INK });
  T("সর্বমোট", m + 16, y + 38, { size: 11, bold: true, color: INK });
  T(money(o.grand), right - 4, y + 38, { size: 14, bold: true, color: BRAND, align: "right" });
  if (o.showCost) T(`মিডিয়া লাগবে ${o.r.usedLengthFt} ফুট (${o.r.mediaSqft} sq ft) · মিডিয়া খরচ ${money(o.mediaCost)} · নষ্ট ${o.r.wastePct}%`, m + 16, y + 58, { size: 8, color: MUTED });
  return doc;
}
