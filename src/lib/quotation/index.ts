// Quotation data model + PDF generator (jsPDF, no autotable dep).
// v2 — Bangla-safe text, optional signature, editable terms, refreshed layout.
import jsPDF from "jspdf";
import signatureImg from "@/assets/signature.png?inline";
import { formatBDT } from "@/lib/cost";
import { drawText, splitText, ensureBnFont, textWidth } from "./pdfText";
import { loadDefaultTerms, type QuotationTerm } from "./terms";

export type { QuotationTerm } from "./terms";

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
  /** Terms printed as a numbered list; only `enabled` ones are printed. */
  terms?: QuotationTerm[];
  /** Signature image is printed only when true. */
  showSignature?: boolean;
  /** Optional custom signature image (falls back to the saved one). */
  signatureDataUrl?: string;
};

// ── Branding defaults ────────────────────────────────────────────────────────
export const BRAND_NAME = "Sun Printing & Packaging";
export const BRAND_PHONE = "+8801349241386";
export const BRAND_ADDRESS = "Mirpur Road, Dhaka";

export const DEFAULT_FROM: QuotationData["from"] = {
  name: BRAND_NAME,
  phone: BRAND_PHONE,
  email: "",
  address: BRAND_ADDRESS,
};

export const DEFAULT_NOTES =
  "৫০% অগ্রিম প্রয়োজন। আর্টওয়ার্ক approval-এর পর ৫ কর্মদিবসে ডেলিভারি।\n50% advance required. Delivery within 5 working days from artwork approval.";

const COUNTER_KEY = "pf.quotation.counter";

export function newQuotationNumber(): string {
  const d = new Date();
  const pad = (n: number) => n.toString().padStart(2, "0");
  const day = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  let seq = 1;
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(COUNTER_KEY);
      const cur = raw ? (JSON.parse(raw) as { day: string; seq: number }) : null;
      seq = cur && cur.day === day ? cur.seq + 1 : 1;
      localStorage.setItem(COUNTER_KEY, JSON.stringify({ day, seq }));
    } catch {
      seq = Math.floor(Math.random() * 900) + 100;
    }
  }
  return `SPP-${day}-${seq.toString().padStart(3, "0")}`;
}

export function defaultQuotationData(): QuotationData {
  return {
    number: newQuotationNumber(),
    date: new Date().toISOString(),
    validityDays: 7,
    client: { name: "", company: "", phone: "", email: "", address: "" },
    from: { ...DEFAULT_FROM },
    lines: [
      {
        id: crypto.randomUUID(),
        description: "Visiting Card — 4/0 Art Card 300gsm",
        qty: 1000,
        unitPrice: 2.5,
      },
    ],
    vatPct: 7.5,
    notes: DEFAULT_NOTES,
    terms: loadDefaultTerms(),
    showSignature: false,
  };
}

export function quotationTotals(q: QuotationData) {
  const subtotal = q.lines.reduce((s, l) => s + l.qty * l.unitPrice, 0);
  const vat = subtotal * (Math.max(0, q.vatPct) / 100);
  const grand = subtotal + vat;
  return { subtotal, vat, grand };
}

// ── PDF ─────────────────────────────────────────────────────────────────────
const BRAND_RGB: [number, number, number] = [107, 36, 247];
const INK: [number, number, number] = [24, 24, 34];
const MUTED: [number, number, number] = [110, 110, 128];
const SOFT: [number, number, number] = [244, 243, 252];
const LINE: [number, number, number] = [226, 226, 236];
const WHITE: [number, number, number] = [255, 255, 255];
const stripTk = (s: string) => s.replace(/^Tk\s*/, "");

export async function buildQuotationPDF(q: QuotationData): Promise<jsPDF> {
  await ensureBnFont();

  const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "portrait" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 40;
  const contentW = pageW - margin * 2;
  const T = (t: string, x: number, y: number, o?: Parameters<typeof drawText>[4]) =>
    drawText(doc, t, x, y, o);

  // ── Letterhead ────────────────────────────────────────────────────────────
  doc.setFillColor(...BRAND_RGB);
  doc.rect(0, 0, pageW, 5, "F");

  const headTop = 32;
  let brandX = margin;
  if (q.logoDataUrl) {
    try {
      doc.addImage(q.logoDataUrl, "PNG", margin, headTop, 54, 54);
      brandX = margin + 66;
    } catch {
      /* ignore */
    }
  }
  T(q.from.name || BRAND_NAME, brandX, headTop + 18, {
    size: 16,
    bold: true,
    color: BRAND_RGB,
  });
  T(q.from.address || BRAND_ADDRESS, brandX, headTop + 33, { size: 8.5, color: MUTED });
  T(q.from.phone || BRAND_PHONE, brandX, headTop + 45, { size: 8.5, color: MUTED });
  if (q.from.email) T(q.from.email, brandX, headTop + 57, { size: 8.5, color: MUTED });

  // Right: quotation meta card
  const cardW = 190;
  const cardX = pageW - margin - cardW;
  const cardH = 74;
  doc.setFillColor(...SOFT);
  doc.roundedRect(cardX, headTop - 4, cardW, cardH, 6, 6, "F");
  T("QUOTATION", cardX + cardW - 12, headTop + 16, {
    size: 15,
    bold: true,
    color: BRAND_RGB,
    align: "right",
  });
  const metaRows: [string, string][] = [
    ["No", q.number],
    ["Date", new Date(q.date).toLocaleDateString("en-GB")],
    ["Valid", `${q.validityDays} days`],
  ];
  metaRows.forEach(([k, v], i) => {
    const yy = headTop + 32 + i * 12.5;
    T(k, cardX + 12, yy, { size: 8, color: MUTED });
    T(v, cardX + cardW - 12, yy, { size: 8.5, bold: true, color: INK, align: "right" });
  });

  // ── Bill To ───────────────────────────────────────────────────────────────
  let y = headTop + cardH + 22;
  const billH = 84;
  doc.setDrawColor(...LINE);
  doc.setFillColor(252, 252, 255);
  doc.roundedRect(margin, y, contentW, billH, 6, 6, "FD");
  T("BILL TO", margin + 14, y + 18, { size: 7.5, bold: true, color: BRAND_RGB });
  T(q.client.company || q.client.name || "—", margin + 14, y + 36, {
    size: 12,
    bold: true,
    color: INK,
  });
  const toLines = [
    q.client.name && q.client.company ? `Attn: ${q.client.name}` : "",
    q.client.address,
    [q.client.phone, q.client.email].filter(Boolean).join("  ·  "),
  ].filter(Boolean);
  toLines.slice(0, 3).forEach((ln, i) => {
    T(ln, margin + 14, y + 52 + i * 12, { size: 8.5, color: MUTED });
  });
  y += billH + 22;

  // ── Table ─────────────────────────────────────────────────────────────────
  const colX = {
    no: margin + 12,
    desc: margin + 34,
    qty: pageW - margin - 210,
    rate: pageW - margin - 120,
    amt: pageW - margin - 12,
  };
  const drawTableHead = () => {
    doc.setFillColor(...BRAND_RGB);
    doc.roundedRect(margin, y, contentW, 24, 5, 5, "F");
    doc.setFillColor(...BRAND_RGB);
    doc.rect(margin, y + 12, contentW, 12, "F");
    T("#", colX.no, y + 16, { size: 8, bold: true, color: WHITE });
    T("DESCRIPTION", colX.desc, y + 16, { size: 8, bold: true, color: WHITE });
    T("QTY", colX.qty, y + 16, { size: 8, bold: true, color: WHITE, align: "right" });
    T("RATE", colX.rate, y + 16, { size: 8, bold: true, color: WHITE, align: "right" });
    T("AMOUNT", colX.amt, y + 16, { size: 8, bold: true, color: WHITE, align: "right" });
    y += 24;
  };
  drawTableHead();

  q.lines.forEach((line, idx) => {
    const descLines = splitText(doc, line.description || "—", colX.qty - colX.desc - 14, {
      size: 9,
    });
    const rowH = Math.max(24, descLines.length * 12 + 12);
    if (y + rowH > pageH - 150) {
      doc.addPage();
      y = 56;
      drawTableHead();
    }
    if (idx % 2 === 1) {
      doc.setFillColor(249, 249, 253);
      doc.rect(margin, y, contentW, rowH, "F");
    }
    const amt = line.qty * line.unitPrice;
    T(`${idx + 1}`, colX.no, y + 15, { size: 8.5, color: MUTED });
    descLines.forEach((ln, i) =>
      T(ln, colX.desc, y + 15 + i * 12, { size: 9, color: INK }),
    );
    T(`${line.qty}`, colX.qty, y + 15, { size: 9, color: INK, align: "right" });
    T(stripTk(formatBDT(line.unitPrice)), colX.rate, y + 15, {
      size: 9,
      color: INK,
      align: "right",
    });
    T(stripTk(formatBDT(amt)), colX.amt, y + 15, {
      size: 9,
      bold: true,
      color: INK,
      align: "right",
    });
    y += rowH;
  });

  doc.setDrawColor(...LINE);
  doc.line(margin, y, pageW - margin, y);
  y += 18;

  // ── Totals card ───────────────────────────────────────────────────────────
  const { subtotal, vat, grand } = quotationTotals(q);
  const totW = 230;
  const totX = pageW - margin - totW;
  const rows: [string, string][] = [["Subtotal", formatBDT(subtotal)]];
  if (q.vatPct > 0) rows.push([`VAT (${q.vatPct}%)`, formatBDT(vat)]);
  const totH = rows.length * 16 + 44;
  if (y + totH > pageH - 120) {
    doc.addPage();
    y = 56;
  }
  doc.setFillColor(...SOFT);
  doc.roundedRect(totX, y, totW, totH, 6, 6, "F");
  let ty = y + 20;
  rows.forEach(([k, v]) => {
    T(k, totX + 14, ty, { size: 9, color: MUTED });
    T(v, totX + totW - 14, ty, { size: 9, color: INK, align: "right" });
    ty += 16;
  });
  doc.setFillColor(...BRAND_RGB);
  doc.roundedRect(totX, ty - 8, totW, 32, 6, 6, "F");
  T("GRAND TOTAL", totX + 14, ty + 12, { size: 10, bold: true, color: WHITE });
  T(formatBDT(grand), totX + totW - 14, ty + 12, {
    size: 12,
    bold: true,
    color: WHITE,
    align: "right",
  });
  const totalsBottom = ty + 32;

  // ── Notes (left of totals when there is room) ─────────────────────────────
  let leftY = y;
  const leftW = totX - margin - 20;
  if (q.notes) {
    T("NOTES", margin, leftY + 10, { size: 7.5, bold: true, color: BRAND_RGB });
    leftY += 24;
    splitText(doc, q.notes, leftW, { size: 8.5 }).forEach((ln) => {
      T(ln, margin, leftY, { size: 8.5, color: MUTED });
      leftY += 12;
    });
  }

  y = Math.max(totalsBottom, leftY) + 26;

  // ── Terms ─────────────────────────────────────────────────────────────────
  const terms = (q.terms ?? []).filter((t) => t.enabled && t.text.trim());
  if (terms.length) {
    if (y > pageH - 160) {
      doc.addPage();
      y = 56;
    }
    T("TERMS & CONDITIONS", margin, y, { size: 7.5, bold: true, color: BRAND_RGB });
    y += 14;
    terms.forEach((t, i) => {
      const lines = splitText(doc, t.text.trim(), contentW - 16, { size: 7.5 });
      if (y + lines.length * 10 > pageH - 110) {
        doc.addPage();
        y = 56;
      }
      T(`${i + 1}.`, margin, y, { size: 7.5, color: MUTED });
      lines.forEach((ln, li) => {
        T(ln, margin + 16, y + li * 10, { size: 7.5, color: MUTED });
      });
      y += lines.length * 10 + 5;
    });
    y += 6;
  }

  // ── Signature row ─────────────────────────────────────────────────────────
  if (y < pageH - 120) y = pageH - 120;
  if (y > pageH - 70) {
    doc.addPage();
    y = pageH - 120;
  }
  if (q.showSignature) {
    const src = q.signatureDataUrl || signatureImg;
    const sigW = 110;
    const sigH = sigW * (246 / 498);
    try {
      doc.addImage(src, "PNG", margin + 6, y - sigH - 2, sigW, sigH);
    } catch {
      /* ignore */
    }
  }
  doc.setDrawColor(185, 185, 200);
  doc.line(margin, y, margin + 170, y);
  doc.line(pageW - margin - 170, y, pageW - margin, y);
  T(q.from.name || BRAND_NAME, margin, y + 13, { size: 9, bold: true, color: [60, 60, 75] });
  T("Authorized Signature", margin, y + 24, { size: 8, color: MUTED });
  T("Client Acceptance", pageW - margin, y + 14, { size: 9, color: [60, 60, 75], align: "right" });

  // ── Footer ────────────────────────────────────────────────────────────────
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setFillColor(...BRAND_RGB);
    doc.rect(0, pageH - 20, pageW, 20, "F");
    T(
      `Thank you for your business — ${BRAND_NAME} | ${q.from.phone || BRAND_PHONE}`,
      margin,
      pageH - 7,
      { size: 7.5, color: WHITE },
    );
    T(`Page ${p} / ${pageCount}`, pageW - margin, pageH - 7, {
      size: 7.5,
      color: WHITE,
      align: "right",
    });
  }

  return doc;
}

// silence unused-import lint for textWidth (kept for future layout tweaks)
void textWidth;
