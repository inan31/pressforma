// Phase 3 — Cut-plan PDF export using jsPDF.
// Renders an A4 landscape page with: header (job info), sheet diagram
// with placements + numbered cut lines, cut sequence list, per-product
// summary table, Printingsun footer.

import jsPDF from "jspdf";
import { analyzeCutting, type CutLine } from "./cuttingAnalyzer";
import { placementSize, type Placement, type ProductDef, type SheetState } from "./types";

type Opts = {
  state: SheetState;
  sheetW: number;
  sheetH: number;
  gripper: number;
  paperLabel: string;
  jobName?: string;
};

export function exportCutPlanPdf(opts: Opts): void {
  const { state, sheetW, sheetH, gripper, paperLabel, jobName } = opts;
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth(); // 297
  const pageH = doc.internal.pageSize.getHeight(); // 210

  const margin = 10;

  // ── Header ────────────────────────────────────────────────────
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("Sun Printing & Packaging", margin, margin + 4);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("Cutting Plan", margin, margin + 9);

  const headerLines = [
    `Date: ${new Date().toLocaleString()}`,
    `Paper: ${paperLabel} (${sheetW}" × ${sheetH}")`,
    `Gripper: ${gripper}"`,
    `Pieces on sheet: ${state.placements.length}`,
    jobName ? `Job: ${jobName}` : "",
  ].filter(Boolean);
  doc.setFontSize(9);
  headerLines.forEach((l, i) => doc.text(l, pageW - margin, margin + 4 + i * 4, { align: "right" }));

  // ── Diagram ───────────────────────────────────────────────────
  // Left half of page, scaled to fit
  const diagramX = margin;
  const diagramY = margin + 18;
  const diagramMaxW = pageW * 0.55 - margin;
  const diagramMaxH = pageH - diagramY - margin - 8;
  const scale = Math.min(diagramMaxW / sheetW, diagramMaxH / sheetH);
  const dW = sheetW * scale;
  const dH = sheetH * scale;

  // Sheet boundary
  doc.setDrawColor(120);
  doc.setLineWidth(0.3);
  doc.rect(diagramX, diagramY, dW, dH);

  // Gripper
  if (gripper > 0) {
    doc.setFillColor(255, 230, 200);
    doc.rect(diagramX, diagramY, dW, gripper * scale, "F");
    doc.setDrawColor(245, 130, 50);
    doc.setLineDashPattern([1.5, 1], 0);
    doc.line(diagramX, diagramY + gripper * scale, diagramX + dW, diagramY + gripper * scale);
    doc.setLineDashPattern([], 0);
    doc.setFontSize(6);
    doc.setTextColor(150, 70, 20);
    doc.text("GRIPPER", diagramX + 1, diagramY + gripper * scale - 0.5);
    doc.setTextColor(0);
  }

  // Placements
  doc.setFontSize(6);
  for (const pl of state.placements) {
    const prod = state.products.find((p) => p.id === pl.productId);
    if (!prod) continue;
    const sz = placementSize(prod, pl.rotation, 0);
    const x = diagramX + pl.x * scale;
    const y = diagramY + pl.y * scale;
    const w = sz.w * scale;
    const h = sz.h * scale;
    const [r, g, b] = hexToRgb(prod.color);
    doc.setFillColor(r, g, b);
    doc.setDrawColor(40);
    doc.setLineWidth(0.15);
    doc.rect(x, y, w, h, "FD");
    if (w > 8 && h > 4) {
      doc.setTextColor(255);
      doc.text(prod.name.slice(0, 10), x + w / 2, y + h / 2 + 1, { align: "center" });
    }
  }
  doc.setTextColor(0);

  // Cut lines on diagram (numbered)
  const cuttingResult = analyzeCutting(state.placements, state.products, sheetW, sheetH, gripper);
  if (cuttingResult.ok && cuttingResult.cuts.length > 0) {
    doc.setDrawColor(14, 165, 233);
    doc.setLineWidth(0.4);
    doc.setLineDashPattern([2, 1.5], 0);
    for (const c of cuttingResult.cuts) {
      if (c.orientation === "h") {
        const y = diagramY + c.pos * scale;
        doc.line(diagramX + c.from * scale, y, diagramX + c.to * scale, y);
      } else {
        const x = diagramX + c.pos * scale;
        doc.line(x, diagramY + c.from * scale, x, diagramY + c.to * scale);
      }
    }
    doc.setLineDashPattern([], 0);
    // numbered badges
    doc.setFillColor(14, 165, 233);
    doc.setTextColor(255);
    doc.setFontSize(7);
    for (const c of cuttingResult.cuts) {
      const cx = c.orientation === "v" ? diagramX + c.pos * scale : diagramX + c.from * scale + 5;
      const cy = c.orientation === "h" ? diagramY + c.pos * scale : diagramY + c.from * scale + 5;
      doc.circle(cx, cy, 2, "F");
      doc.text(String(c.order), cx, cy + 0.8, { align: "center" });
    }
    doc.setTextColor(0);
  }

  // ── Right column ─────────────────────────────────────────────
  const rightX = pageW * 0.6;
  let rowY = diagramY;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Cut Sequence", rightX, rowY);
  rowY += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  if (cuttingResult.ok && cuttingResult.cuts.length > 0) {
    for (const c of cuttingResult.cuts) {
      const desc = c.orientation === "h"
        ? `${c.order}. Horizontal @ ${c.pos.toFixed(2)}"`
        : `${c.order}. Vertical @ ${c.pos.toFixed(2)}"`;
      doc.text(desc, rightX, rowY);
      rowY += 3.8;
      if (rowY > pageH - margin - 30) break;
    }
  } else if (state.placements.length > 1) {
    doc.setTextColor(180, 80, 0);
    doc.text("Non-guillotine layout — manual cutting required.", rightX, rowY);
    doc.setTextColor(0);
    rowY += 5;
  }

  // Per-product summary
  rowY += 5;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Products", rightX, rowY);
  rowY += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  const upsBy = new Map<string, number>();
  for (const p of state.placements) upsBy.set(p.productId, (upsBy.get(p.productId) ?? 0) + 1);
  for (const prod of state.products) {
    const ups = upsBy.get(prod.id) ?? 0;
    const sheets = ups > 0 && prod.qtyNeeded > 0 ? Math.ceil(prod.qtyNeeded / ups) : 0;
    const line = `• ${prod.name} — ${prod.pieceW}×${prod.pieceH}" · ${ups} ups${prod.qtyNeeded ? ` · need ${prod.qtyNeeded} → ${sheets} sheets` : ""}`;
    const wrapped = doc.splitTextToSize(line, pageW - rightX - margin);
    doc.text(wrapped, rightX, rowY);
    rowY += wrapped.length * 3.8;
    if (rowY > pageH - margin - 8) break;
  }

  // Footer
  doc.setFontSize(7);
  doc.setTextColor(120);
  doc.text("Printingsun • +8801349241386 • Mirpur Road, Dhaka", pageW / 2, pageH - 4, { align: "center" });

  // ── Page 2: Operator Cutting Guide ────────────────────────────
  if (cuttingResult.ok && cuttingResult.cuts.length > 0) {
    doc.addPage("a4", "landscape");
    doc.setTextColor(0);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("Operator Cutting Guide / কাটিং গাইড", margin, margin + 4);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(
      `Sheet: ${paperLabel} (${sheetW}" × ${sheetH}") · All measurements from TOP-LEFT corner`,
      margin, margin + 9,
    );

    // Color legend
    let lx = margin;
    let ly = margin + 16;
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("Product colors:", lx, ly);
    ly += 4;
    doc.setFont("helvetica", "normal");
    for (const prod of state.products) {
      const [r, g, b] = hexToRgb(prod.color);
      doc.setFillColor(r, g, b);
      doc.rect(lx, ly - 2.5, 3, 3, "F");
      doc.setDrawColor(40);
      doc.rect(lx, ly - 2.5, 3, 3);
      doc.text(`${prod.name}  ${prod.pieceW}×${prod.pieceH}"`, lx + 4, ly);
      ly += 4.5;
      if (ly > pageH - margin - 6) { ly = margin + 16; lx += 70; }
    }

    // Cutting steps table — absolute from top-left
    const tableX = pageW * 0.4;
    let ty = margin + 16;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("Cutting sequence (absolute from top-left edge):", tableX, ty);
    ty += 6;

    // Headers
    doc.setFontSize(8);
    doc.setFillColor(230, 230, 230);
    doc.rect(tableX, ty - 3.5, pageW - tableX - margin, 5, "F");
    doc.text("#", tableX + 2, ty);
    doc.text("Direction", tableX + 10, ty);
    doc.text("Position from edge", tableX + 40, ty);
    doc.text("Span", tableX + 85, ty);
    doc.text("Note", tableX + 115, ty);
    ty += 5;
    doc.setFont("helvetica", "normal");

    for (const c of cuttingResult.cuts) {
      if (ty > pageH - margin - 8) break;
      const isH = c.orientation === "h";
      const fromEdge = isH
        ? `${c.pos.toFixed(3)}" from TOP`
        : `${c.pos.toFixed(3)}" from LEFT`;
      const span = `${c.from.toFixed(2)}" → ${c.to.toFixed(2)}"`;
      const dir = isH ? "Horizontal —" : "Vertical |";
      const note = isH ? "(cut across width)" : "(cut down height)";
      doc.text(String(c.order), tableX + 2, ty);
      doc.text(dir, tableX + 10, ty);
      doc.text(fromEdge, tableX + 40, ty);
      doc.text(span, tableX + 85, ty);
      doc.setTextColor(110);
      doc.text(note, tableX + 115, ty);
      doc.setTextColor(0);
      ty += 4.2;
    }

    doc.setFontSize(7);
    doc.setTextColor(120);
    doc.text(
      "Tip: Set the guillotine fence to each ‘position from edge’, then cut in numbered order.",
      margin, pageH - 8,
    );
    doc.text("Printingsun • +8801349241386 • Mirpur Road, Dhaka", pageW / 2, pageH - 4, { align: "center" });
    doc.setTextColor(0);
  }

  const filename = `cut-plan-${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(filename);
}

function hexToRgb(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return [128, 128, 128];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
