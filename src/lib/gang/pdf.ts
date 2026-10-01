// Gang layout → A4 PDF: sheet drawing, job list, cost, per-job share.
import jsPDF from "jspdf";
import { drawText, ensureBnFont } from "@/lib/quotation/pdfText";
import { BRAND_NAME, BRAND_PHONE, BRAND_ADDRESS } from "@/lib/quotation";
import { num, fmt, type GangState, type GangResult } from "./compute";
import type { AutoState, AutoPlan, GroupPlan } from "./autoplan";

const BRAND: [number, number, number] = [107, 36, 247];
const INK: [number, number, number] = [24, 24, 34];
const MUTED: [number, number, number] = [110, 110, 128];
const LINE: [number, number, number] = [210, 210, 222];
const PALETTE: [number, number, number][] = [
  [196, 181, 253], [253, 214, 140], [153, 226, 240], [249, 168, 212],
  [167, 230, 190], [252, 165, 165], [165, 196, 252], [205, 230, 150],
];
const money = (n: number) => `Tk ${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

export async function buildGangPDF(s: GangState, r: GangResult): Promise<jsPDF> {
  await ensureBnFont();
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const m = 40;
  const cw = pageW - m * 2;
  const T = (t: string, x: number, y: number, o?: Parameters<typeof drawText>[4]) => drawText(doc, t, x, y, o);

  doc.setFillColor(...BRAND); doc.rect(0, 0, pageW, 6, "F");
  T(BRAND_NAME, m, 40, { size: 15, bold: true, color: BRAND });
  T(`${BRAND_ADDRESS}  |  ${BRAND_PHONE}`, m, 54, { size: 8, color: MUTED });
  T("গ্যাং লেআউট", pageW - m, 40, { size: 13, bold: true, color: INK, align: "right" });
  T(new Date().toLocaleDateString("en-GB"), pageW - m, 54, { size: 8, color: MUTED, align: "right" });
  let y = 80;
  if (s.name || s.customer) { T([s.name, s.customer].filter(Boolean).join("  —  "), m, y, { size: 11, bold: true, color: INK }); y += 18; }
  T(`শিট ${s.sheetW}×${s.sheetH}"${r.press.cut ? ` → মেশিনে ${r.press.parts} ভাগ (${Math.round(r.press.w*100)/100}×${Math.round(r.press.h*100)/100}")` : ""}   ·   রান (কতবার ছাপা): ${r.runs}   ·   ফুল শিট: ${r.fullSheets}   ·   ব্যবহার ${r.layout ? r.layout.util.toFixed(0) : 0}%`, m, y, { size: 9, color: MUTED });
  y += 14;

  // Sheet drawing
  const SW = r.press.w, SH = r.press.h;
  if (SW > 0 && SH > 0 && r.layout) {
    const maxH = 330;
    const k = Math.min(cw / SW, maxH / SH);
    const ox = m + (cw - SW * k) / 2, oy = y;
    doc.setDrawColor(...INK); doc.setLineWidth(1); doc.rect(ox, oy, SW * k, SH * k);
    if (num(s.gripper) > 0) { doc.setFillColor(235, 235, 240); doc.rect(ox, oy, SW * k, num(s.gripper) * k, "F"); }
    doc.setLineWidth(0.5);
    for (const f of r.layout.free) {
      doc.setDrawColor(...LINE); doc.setLineDashPattern([3, 2], 0);
      doc.rect(ox + (r.area.x + f.x) * k, oy + (r.area.y + f.y) * k, f.w * k, f.h * k);
      doc.setLineDashPattern([], 0);
      if (f.w * k > 40 && f.h * k > 14) T(`খালি ${fmt(f.w)}×${fmt(f.h)}`, ox + (r.area.x + f.x + f.w / 2) * k, oy + (r.area.y + f.y + f.h / 2) * k, { size: 7, color: MUTED, align: "center" });
    }
    const idx = new Map(r.rows.map((row, i) => [row.item.id, i]));
    for (const p of r.layout.placed) {
      const c = PALETTE[(idx.get(p.itemId) ?? 0) % PALETTE.length];
      const x = ox + (r.area.x + p.x) * k, yy = oy + (r.area.y + p.y) * k;
      doc.setFillColor(...c); doc.setDrawColor(...INK);
      doc.rect(x, yy, p.w * k, p.h * k, "FD");
      const row = r.rows[idx.get(p.itemId) ?? 0];
      if (p.w * k > 30) {
        T(row?.item.name || "—", x + (p.w * k) / 2, yy + (p.h * k) / 2 - 2, { size: 7, bold: true, color: INK, align: "center" });
        T(`${fmt(p.w)}×${fmt(p.h)}`, x + (p.w * k) / 2, yy + (p.h * k) / 2 + 8, { size: 6, color: MUTED, align: "center" });
      }
    }
    y = oy + SH * k + 22;
  }

  // Job table
  const cols = [m, m + 190, m + 270, m + 330, m + 380, m + 440];
  doc.setFillColor(244, 243, 252); doc.rect(m, y - 11, cw, 16, "F");
  ["কাজ", "সাইজ", "দরকার", "ঘর", "পাবেন", "প্রতি পিস"].forEach((h, i) => T(h, cols[i] + 4, y, { size: 8, bold: true, color: INK }));
  y += 16;
  for (const row of r.rows) {
    if (!row.need && !row.ups) continue;
    const sh = r.cost.shares.find((x) => x.itemId === row.item.id);
    const vals = [row.item.name || "—", `${fmt(row.w)}×${fmt(row.h)}`, String(row.need), String(row.ups), String(row.get), sh ? money(sh.perPiece) : "-"];
    vals.forEach((v, i) => T(v, cols[i] + 4, y, { size: 8, color: INK }));
    doc.setDrawColor(...LINE); doc.line(m, y + 5, m + cw, y + 5);
    y += 16;
  }

  // Cost
  y += 10;
  const costRows: [string, number][] = [
    [`কাগজ (${r.fullSheets} × ${s.paperPrice || 0})`, r.cost.paper],
    [`প্লেট (${s.plates || 0} × ${s.plateRate || 0})`, r.cost.plate],
    [`ছাপা`, r.cost.printing],
    ...s.lines.map((l) => [l.label || "অন্যান্য", num(l.amount)] as [string, number]),
  ];
  for (const [l, v] of costRows) {
    if (!v) continue;
    T(l, m + 260, y, { size: 9, color: MUTED });
    T(money(v), m + cw, y, { size: 9, color: INK, align: "right" });
    y += 14;
  }
  doc.setFillColor(...BRAND); doc.rect(m + 250, y - 6, cw - 250, 22, "F");
  T("মোট", m + 260, y + 9, { size: 11, bold: true, color: [255, 255, 255] });
  T(money(r.cost.total), m + cw - 8, y + 9, { size: 11, bold: true, color: [255, 255, 255], align: "right" });
  return doc;
}
