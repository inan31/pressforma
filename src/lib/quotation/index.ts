// Quotation data model + PDF generator (jsPDF, no autotable dep).
import jsPDF from "jspdf";
import { formatBDT } from "@/lib/cost";

export type QuotationLine = {
  id: string;
  description: string;
  qty: number;
  unitPrice: number; // Tk
};

export type QuotationData = {
  number: string;
  date: string; // ISO
  validityDays: number;
  client: {
    name: string;
    company: string;
    phone: string;
    email: string;
    address: string;
  };
  from: {
    name: string;
    phone: string;
    email: string;
    address: string;
  };
  lines: QuotationLine[];
  vatPct: number;
  notes: string;
  logoDataUrl?: string;
};

export function newQuotationNumber(): string {
  const d = new Date();
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `PF-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
}

export function quotationTotals(q: QuotationData) {
  const subtotal = q.lines.reduce((s, l) => s + l.qty * l.unitPrice, 0);
  const vat = subtotal * (Math.max(0, q.vatPct) / 100);
  const grand = subtotal + vat;
  return { subtotal, vat, grand };
}

export function buildQuotationPDF(q: QuotationData): jsPDF {
  const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "portrait" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 40;

  // Header: logo + title
  if (q.logoDataUrl) {
    try {
      doc.addImage(q.logoDataUrl, "PNG", margin, 36, 64, 64);
    } catch { /* ignore */ }
  }
  doc.setFont("helvetica", "bold"); doc.setFontSize(22); doc.setTextColor(20, 20, 30);
  doc.text("QUOTATION", pageW - margin, 60, { align: "right" });
  doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(120, 120, 130);
  doc.text(`No: ${q.number}`, pageW - margin, 76, { align: "right" });
  doc.text(`Date: ${new Date(q.date).toLocaleDateString()}`, pageW - margin, 90, { align: "right" });
  doc.text(`Valid: ${q.validityDays} days`, pageW - margin, 104, { align: "right" });

  doc.setDrawColor(220, 220, 225); doc.line(margin, 120, pageW - margin, 120);

  // From / To blocks
  let y = 140;
  const colW = (pageW - margin * 2 - 30) / 2;
  doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(100, 100, 120);
  doc.text("FROM", margin, y);
  doc.text("TO", margin + colW + 30, y);
  y += 14;
  doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.setTextColor(20, 20, 30);
  doc.text(q.from.name || "", margin, y);
  doc.text(q.client.company || q.client.name || "", margin + colW + 30, y);
  y += 14;
  doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(60, 60, 80);
  const fromLines = [q.from.address, q.from.phone, q.from.email].filter(Boolean);
  const toLines = [q.client.name && q.client.company ? `Attn: ${q.client.name}` : "", q.client.address, q.client.phone, q.client.email].filter(Boolean);
  const maxLines = Math.max(fromLines.length, toLines.length);
  for (let i = 0; i < maxLines; i++) {
    if (fromLines[i]) doc.text(fromLines[i], margin, y + i * 12);
    if (toLines[i]) doc.text(toLines[i], margin + colW + 30, y + i * 12);
  }
  y += maxLines * 12 + 20;

  // Table
  doc.setDrawColor(220, 220, 225);
  doc.setFillColor(245, 245, 250);
  doc.rect(margin, y, pageW - margin * 2, 22, "F");
  doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(60, 60, 80);
  const colX = {
    no: margin + 8,
    desc: margin + 36,
    qty: pageW - margin - 220,
    rate: pageW - margin - 130,
    amt: pageW - margin - 8,
  };
  doc.text("#", colX.no, y + 15);
  doc.text("DESCRIPTION", colX.desc, y + 15);
  doc.text("QTY", colX.qty, y + 15, { align: "right" });
  doc.text("RATE", colX.rate, y + 15, { align: "right" });
  doc.text("AMOUNT", colX.amt, y + 15, { align: "right" });
  y += 22;

  doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(30, 30, 40);
  q.lines.forEach((line, idx) => {
    if (y > pageH - 200) {
      doc.addPage(); y = 60;
    }
    const lineH = 22;
    if (idx % 2 === 1) {
      doc.setFillColor(250, 250, 252);
      doc.rect(margin, y, pageW - margin * 2, lineH, "F");
    }
    const amt = line.qty * line.unitPrice;
    doc.text(`${idx + 1}`, colX.no, y + 14);
    // wrap description
    const descLines = doc.splitTextToSize(line.description || "—", colX.qty - colX.desc - 10) as string[];
    doc.text(descLines[0] ?? "", colX.desc, y + 14);
    doc.text(`${line.qty}`, colX.qty, y + 14, { align: "right" });
    doc.text(formatBDT(line.unitPrice).replace("Tk ", ""), colX.rate, y + 14, { align: "right" });
    doc.text(formatBDT(amt).replace("Tk ", ""), colX.amt, y + 14, { align: "right" });
    y += lineH;
  });

  doc.setDrawColor(220, 220, 225); doc.line(margin, y, pageW - margin, y);
  y += 16;

  // Totals
  const { subtotal, vat, grand } = quotationTotals(q);
  const totalsX = pageW - margin - 8;
  const labelX = pageW - margin - 160;
  doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(60, 60, 80);
  doc.text("Subtotal", labelX, y);
  doc.text(formatBDT(subtotal), totalsX, y, { align: "right" });
  y += 16;
  if (q.vatPct > 0) {
    doc.text(`VAT (${q.vatPct}%)`, labelX, y);
    doc.text(formatBDT(vat), totalsX, y, { align: "right" });
    y += 16;
  }
  doc.setDrawColor(40, 40, 50); doc.line(labelX, y, pageW - margin, y);
  y += 16;
  doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.setTextColor(20, 20, 30);
  doc.text("TOTAL", labelX, y);
  doc.text(formatBDT(grand), totalsX, y, { align: "right" });
  y += 30;

  // Notes
  if (q.notes) {
    doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(100, 100, 120);
    doc.text("NOTES & TERMS", margin, y); y += 14;
    doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(60, 60, 80);
    const noteLines = doc.splitTextToSize(q.notes, pageW - margin * 2) as string[];
    noteLines.forEach((ln) => {
      if (y > pageH - 80) { doc.addPage(); y = 60; }
      doc.text(ln, margin, y);
      y += 12;
    });
  }

  // Signature
  if (y < pageH - 100) y = pageH - 100;
  doc.setDrawColor(180, 180, 190);
  doc.line(margin, y, margin + 160, y);
  doc.line(pageW - margin - 160, y, pageW - margin, y);
  doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(120, 120, 130);
  doc.text("Authorized Signature", margin, y + 14);
  doc.text("Client Acceptance", pageW - margin, y + 14, { align: "right" });

  doc.setFontSize(8); doc.setTextColor(150, 150, 160);
  doc.text(`PressForma · ${q.from.phone || "+8801349241386"}`, pageW / 2, pageH - 24, { align: "center" });

  return doc;
}
