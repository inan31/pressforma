// Quotation data model + PDF generator (jsPDF, no autotable dep).
// v2 — Bangla-safe text, optional signature, editable terms, refreshed layout.
import jsPDF from "jspdf";
import brandLogoImg from "@/assets/brand-logo.png?inline";
import { formatBDT } from "@/lib/cost";
import { drawText, splitText, ensureBnFont, textWidth } from "./pdfText";
import { containSignature, linesOnPage } from "./pdfLayout";
import { loadDefaultTerms, type QuotationTerm } from "./terms";

export type { QuotationTerm } from "./terms";

export type QuotationLine = {
  id: string;
  description: string;
  /** Optional free-text weight (e.g. 80gsm, 2 kg). */
  weight?: string;
  qty: number;
  unitPrice: number; // Tk
  /** Typed line total; when set it wins over qty × rate (exact, no rounding drift). */
  total?: number;
  /** PDF shows only the amount for this line. */
  hideQtyRate?: boolean;
};

export const lineAmount = (l: QuotationLine) =>
  typeof l.total === "number" && Number.isFinite(l.total) ? l.total : l.qty * l.unitPrice;

export type QuotationData = {
  number: string;
  date: string; // ISO
  validityDays: number;
  /** Promised delivery: days from quote date and the resulting (editable) date YYYY-MM-DD. */
  deliveryDays?: number;
  deliveryDate?: string;
  client: {
    name: string;
    company: string;
    phone: string;
    /** Extra phone numbers (optional). */
    phone2?: string;
    email: string;
    address: string;
  };
  from: {
    name: string;
    phone: string;
    email: string;
    address: string;
    /** Trade licence number printed on the letterhead. */
    tradeLicense?: string;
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
  /** Show a "Paid (Advance)" row on the totals card. */
  paidEnabled?: boolean;
  /** Amount already paid by the customer (Tk). */
  paidAmount?: number;
  /** Show a "Due" row on the totals card (Grand − Paid). */
  dueEnabled?: boolean;
};

// ── Branding defaults ────────────────────────────────────────────────────────
export const BRAND_NAME = "PressForma";
export const BRAND_PHONE = "+8801850880083";
export const BRAND_ADDRESS = "Dhanmondi 32, Dhaka";
export const BRAND_TRADE_LICENSE = "TRAD/DSCC/010646/2026";

/** New memos start blank; only the member's own last-used shop details are prefilled. */
export const DEFAULT_FROM: QuotationData["from"] = { name: "", phone: "", email: "", address: "", tradeLicense: "" };

function ownShopFrom(): QuotationData["from"] {
  try {
    const raw = typeof window !== "undefined" ? localStorage.getItem("pf.shopFrom.v1") : null;
    const m = raw ? JSON.parse(raw) : null;
    if (m?.name && String(m.name).trim().toLowerCase() !== "pressforma") return { ...DEFAULT_FROM, name: m.name, address: m.address ?? "", phone: m.phone ?? "" };
  } catch { /* ignore */ }
  return { ...DEFAULT_FROM };
}

export const DEFAULT_NOTES =
  "50% অগ্রিম প্রয়োজন। আর্টওয়ার্ক approval-এর পর 5 কর্মদিবসে ডেলিভারি।\n50% advance required. Delivery within 5 working days from artwork approval.";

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
    from: ownShopFrom(),
    lines: [{ id: crypto.randomUUID(), description: "", qty: 0, unitPrice: 0 }],
    vatPct: 7.5,
    notes: DEFAULT_NOTES,
    terms: loadDefaultTerms(),
    showSignature: false,
    paidEnabled: false,
    paidAmount: 0,
    dueEnabled: false,
  };
}

export function quotationTotals(q: QuotationData) {
  const subtotal = q.lines.reduce((s, l) => s + lineAmount(l), 0);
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
const stripTk = (s: string) => s.replace(/^\S+\s*/, "");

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
  doc.rect(0, 0, pageW, 6, "F");

  const headTop = 34;
  const cardW = 196;
  const cardX = pageW - margin - cardW;
  const cardH = q.deliveryDate ? 88 : 76;

  let brandX = margin;
  {
    const logoSrc = q.logoDataUrl || brandLogoImg;
    try {
      doc.addImage(logoSrc, "PNG", margin, headTop, 52, 52);
      brandX = margin + 64;
    } catch {
      /* ignore */
    }
  }
  // Brand block must never reach the meta card.
  const brandMaxW = cardX - brandX - 24;

  let nameSize = 15;
  let nameLines = splitText(doc, q.from.name || " ", brandMaxW, {
    size: nameSize,
    bold: true,
  });
  while (nameLines.length > 2 && nameSize > 11) {
    nameSize -= 1;
    nameLines = splitText(doc, q.from.name || " ", brandMaxW, {
      size: nameSize,
      bold: true,
    });
  }
  let by = headTop + 14;
  nameLines.slice(0, 2).forEach((ln) => {
    T(ln, brandX, by, { size: nameSize, bold: true, color: BRAND_RGB });
    by += nameSize + 3;
  });
  by += 2;
  const fromRows: [string, string][] = [];
  if (q.from.address) fromRows.push(["Address", q.from.address]);
  if (q.from.phone) fromRows.push(["Phone", q.from.phone]);
  if (q.from.email) fromRows.push(["Email", q.from.email]);
  const tl = q.from.tradeLicense ?? "";
  if (tl.trim()) fromRows.push(["Trade Lic.", tl.trim()]);
  const fromLabelW = 42;
  fromRows.forEach(([k, v]) => {
    const vLines = splitText(doc, v, brandMaxW - fromLabelW, { size: 8 });
    T(`${k}:`, brandX, by, { size: 7.5, color: MUTED });
    vLines.slice(0, 2).forEach((ln, i) => {
      T(ln, brandX + fromLabelW, by + i * 10, { size: 8, color: [70, 70, 88] });
    });
    by += Math.min(vLines.length, 2) * 10 + 2;
  });

  // Right: quotation meta card
  doc.setFillColor(...SOFT);
  doc.roundedRect(cardX, headTop - 6, cardW, cardH, 8, 8, "F");
  T("QUOTATION", cardX + cardW - 14, headTop + 14, {
    size: 15,
    bold: true,
    color: BRAND_RGB,
    align: "right",
  });
  const issued = new Date(q.date);
  const fmt = (d: Date) =>
    isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-GB");
  const delivery = q.deliveryDate
    ? `${fmt(new Date(q.deliveryDate + "T00:00"))}${q.deliveryDays ? ` (${q.deliveryDays}d)` : ""}`
    : q.deliveryDays
      ? `${q.deliveryDays} days`
      : "—";
  const metaRows: [string, string][] = [
    ["Quotation No", q.number],
    ["Date", fmt(issued)],
    ["Delivery", delivery],
  ];
  metaRows.forEach(([k, v], i) => {
    const yy = headTop + 32 + i * 12.5;
    T(k, cardX + 14, yy, { size: 7.5, color: MUTED });
    T(v, cardX + cardW - 14, yy, { size: 8.5, bold: true, color: INK, align: "right" });
  });

  // ── Bill To ───────────────────────────────────────────────────────────────
  let y = Math.max(by + 12, headTop + cardH + 18);

  const labelW = 62;
  const valueX = margin + 16 + labelW;
  const valueW = contentW - 32 - labelW;
  const billRows: [string, string][] = [];
  const companyName = q.client.company || q.client.name;
  billRows.push(["Company", companyName || "—"]);
  if (q.client.name && q.client.company) billRows.push(["Name", q.client.name]);
  if (q.client.address) billRows.push(["Address", q.client.address]);
  if (q.client.phone) billRows.push(["Phone", q.client.phone]);
  if (q.client.phone2) billRows.push(["Phone 2", q.client.phone2]);
  if (q.client.email) billRows.push(["Email", q.client.email]);

  const billWrapped = billRows.map(([k, v]) => ({
    k,
    lines: splitText(doc, v, valueW, { size: 9 }).slice(0, 2),
  }));
  const billH = 30 + billWrapped.reduce((s, r) => s + r.lines.length * 12 + 3, 0) + 8;
  doc.setDrawColor(...LINE);
  doc.setFillColor(252, 252, 255);
  doc.roundedRect(margin, y, contentW, billH, 8, 8, "FD");
  T("BILL TO", margin + 16, y + 18, { size: 7.5, bold: true, color: BRAND_RGB });
  let byy = y + 36;
  billWrapped.forEach(({ k, lines }) => {
    T(`${k}:`, margin + 16, byy, { size: 8, color: MUTED });
    lines.forEach((ln, i) => {
      T(ln, valueX, byy + i * 12, {
        size: 9,
        bold: k === "Company",
        color: INK,
      });
    });
    byy += lines.length * 12 + 3;
  });
  y += billH + 22;


  // ── Table ─────────────────────────────────────────────────────────────────
  const padX = 12;
  const amtRight = pageW - margin - padX;
  const rateRight = amtRight - 92;
  const qtyRight = rateRight - 74;
  const colX = {
    no: margin + padX,
    desc: margin + 32,
    qty: qtyRight,
    rate: rateRight,
    amt: amtRight,
  };
  const descW = qtyRight - 56 - colX.desc; // hard gap before QTY column
  const drawTableHead = () => {
    doc.setFillColor(...BRAND_RGB);
    doc.roundedRect(margin, y, contentW, 26, 6, 6, "F");
    doc.rect(margin, y + 14, contentW, 12, "F");
    T("#", colX.no, y + 17, { size: 8, bold: true, color: WHITE });
    T("DESCRIPTION", colX.desc, y + 17, { size: 8, bold: true, color: WHITE });
    T("QTY", colX.qty, y + 17, { size: 8, bold: true, color: WHITE, align: "right" });
    T("RATE", colX.rate, y + 17, { size: 8, bold: true, color: WHITE, align: "right" });
    T("AMOUNT", colX.amt, y + 17, { size: 8, bold: true, color: WHITE, align: "right" });
    y += 26;
  };
  drawTableHead();

  const contentBottom = pageH - 60;
  q.lines.forEach((line, idx) => {
    const description = splitText(doc, line.description || "—", descW, { size: 9 }).map(text => ({ text, weight: false }));
    const weight = line.weight?.trim() ? splitText(doc, `Weight / GSM: ${line.weight.trim()}`, descW, { size: 8 }).map(text => ({ text, weight: true })) : [];
    const allLines = [...description, ...weight];
    let offset = 0;
    while (offset < allLines.length) {
      if (linesOnPage(y, contentBottom, 12, 14) < 1) { doc.addPage(); y = 56; drawTableHead(); }
      const count = Math.min(allLines.length - offset, linesOnPage(y, contentBottom, 12, 14));
      const chunk = allLines.slice(offset, offset + count);
      const rowH = Math.max(26, chunk.length * 12 + 14);
      if (idx % 2 === 1) { doc.setFillColor(249, 249, 253); doc.rect(margin, y, contentW, rowH, "F"); }
      T(offset ? `${idx + 1}…` : `${idx + 1}`, colX.no, y + 16, { size: 8.5, color: MUTED });
      chunk.forEach((ln, i) => T(ln.text, colX.desc, y + 16 + i * 12, { size: ln.weight ? 8 : 9, color: ln.weight ? MUTED : INK }));
      if (!offset) {
        if (!line.hideQtyRate) {
          T(`${line.qty}`, colX.qty, y + 16, { size: 9, color: INK, align: "right" });
          T(stripTk(formatBDT(line.unitPrice)), colX.rate, y + 16, { size: 9, color: INK, align: "right" });
        }
        T(stripTk(formatBDT(lineAmount(line))), colX.amt, y + 16, { size: 9, bold: true, color: INK, align: "right" });
      }
      doc.setDrawColor(130, 130, 150);
      doc.setLineWidth(0.8);
      doc.line(margin, y + rowH, pageW - margin, y + rowH);
      doc.setLineWidth(0.2);
      y += rowH; offset += count;
      if (offset < allLines.length) { doc.addPage(); y = 56; drawTableHead(); }
    }
  });

  doc.setDrawColor(130, 130, 150);
  doc.setLineWidth(0.8);
  doc.line(margin, y, pageW - margin, y);
  doc.setLineWidth(0.2);
  y += 20;

  // ── Totals card ───────────────────────────────────────────────────────────
  const { subtotal, vat, grand } = quotationTotals(q);
  const totW = 264;
  const totX = pageW - margin - totW;
  const rows: [string, string][] = [["Subtotal", formatBDT(subtotal)]];
  if (q.vatPct > 0) rows.push([`VAT (${q.vatPct}%)`, formatBDT(vat)]);
  const paid = Math.max(0, q.paidAmount || 0);
  const due = Math.max(0, grand - paid);
  // Paid shows whenever an amount is typed; Due always shows.
  const payRows = (paid > 0 ? 1 : 0) + 1;
  const PAD = 16;
  const ROW_H = 18;
  const GRAND_H = 36;
  const PAY_H = 22;
  const totH =
    12 + rows.length * ROW_H + GRAND_H + (payRows ? 8 + payRows * PAY_H : 0) + 12;
  if (y + totH > contentBottom) {
    doc.addPage();
    y = 56;
  }
  doc.setFillColor(...SOFT);
  doc.roundedRect(totX, y, totW, totH, 8, 8, "F");

  let ty = y + 12;
  rows.forEach(([k, v]) => {
    T(k, totX + PAD, ty + 12, { size: 9, color: MUTED });
    T(v, totX + totW - PAD, ty + 12, { size: 9.5, color: INK, align: "right" });
    ty += ROW_H;
  });

  // Grand total band
  doc.setFillColor(...BRAND_RGB);
  doc.roundedRect(totX + 6, ty, totW - 12, GRAND_H, 7, 7, "F");
  T("GRAND TOTAL", totX + PAD, ty + GRAND_H / 2 + 4, {
    size: 9.5,
    bold: true,
    color: WHITE,
  });
  T(formatBDT(grand), totX + totW - PAD, ty + GRAND_H / 2 + 4, {
    size: 12,
    bold: true,
    color: WHITE,
    align: "right",
  });
  ty += GRAND_H;

  if (payRows) {
    ty += 8;
    if (paid > 0) {
      doc.setFillColor(232, 246, 237);
      doc.roundedRect(totX + 6, ty, totW - 12, PAY_H - 4, 5, 5, "F");
      T("Paid (Advance)", totX + PAD, ty + 12, {
        size: 8.8,
        bold: true,
        color: [21, 115, 62],
      });
      T(formatBDT(paid), totX + totW - PAD, ty + 12, {
        size: 9.5,
        bold: true,
        color: [21, 115, 62],
        align: "right",
      });
      ty += PAY_H;
    }
    {
      doc.setFillColor(253, 236, 236);
      doc.roundedRect(totX + 6, ty, totW - 12, PAY_H - 4, 5, 5, "F");
      T("Due", totX + PAD, ty + 12, { size: 8.8, bold: true, color: [178, 38, 38] });
      T(formatBDT(due), totX + totW - PAD, ty + 12, {
        size: 9.5,
        bold: true,
        color: [178, 38, 38],
        align: "right",
      });
      ty += PAY_H;
    }
  }
  y = y + totH + 20;


  // Terms are split across pages instead of moving an oversized box intact.
  const terms = (q.terms ?? []).filter(t => t.enabled && t.text.trim());
  if (terms.length) {
    const heading = () => {
      if (y + 52 > contentBottom) { doc.addPage(); y = 56; }
      T("TERMS & CONDITIONS", margin, y + 12, { size: 8, bold: true, color: BRAND_RGB }); y += 30;
    };
    heading();
    terms.forEach((term, i) => {
      const lines = splitText(doc, term.text.trim(), contentW - 22, { size: 9 });
      lines.forEach((line, li) => {
        if (y + 14 > contentBottom) { doc.addPage(); y = 56; heading(); }
        if (!li) T(`${i + 1}.`, margin, y, { size: 9, bold: true, color: BRAND_RGB });
        T(line, margin + 22, y, { size: 9, color: MUTED }); y += 13;
      });
      y += 8;
    });
  }

  // Reserve actual bounded signature space, without forcing a large bottom gap.
  let signature: { src: string; w: number; h: number } | undefined;
  if (q.showSignature && q.signatureDataUrl) {
    try {
      const properties = doc.getImageProperties(q.signatureDataUrl);
      const size = containSignature(properties.width, properties.height);
      if (size.w && size.h) signature = { src: q.signatureDataUrl, ...size };
    } catch { /* Invalid images leave the blank signature line intact. */ }
  }
  const sigH = signature?.h ?? 0;
  if (y + 20 + sigH + 34 > contentBottom) { doc.addPage(); y = 56; }
  y += 20 + sigH;
  if (signature) {
    try { doc.addImage(signature.src, margin + 6, y - signature.h - 2, signature.w, signature.h); } catch { /* ignore */ }
  }
  doc.setDrawColor(185, 185, 200);
  doc.line(margin, y, margin + 170, y);
  doc.line(pageW - margin - 170, y, pageW - margin, y);
  T(q.from.name || " ", margin, y + 13, { size: 9, bold: true, color: [60, 60, 75] });
  T("Authorized Signature", margin, y + 24, { size: 8, color: MUTED });
  T("Client Acceptance", pageW - margin, y + 14, { size: 9, color: [60, 60, 75], align: "right" });


  // ── Footer ────────────────────────────────────────────────────────────────
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setFillColor(...BRAND_RGB);
    doc.rect(0, pageH - 20, pageW, 20, "F");
    T(
      ["Thank you for your business", q.from.name, q.from.phone].filter(Boolean).join(" — "),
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
