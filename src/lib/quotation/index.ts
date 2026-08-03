// Quotation data model + PDF generator (jsPDF, no autotable dep).
// Stage 5 — Sun Printing & Packaging branding + polished template.
import jsPDF from "jspdf";
import signatureImg from "@/assets/signature.png?inline";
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
  };
}

export function quotationTotals(q: QuotationData) {
  const subtotal = q.lines.reduce((s, l) => s + l.qty * l.unitPrice, 0);
  const vat = subtotal * (Math.max(0, q.vatPct) / 100);
  const grand = subtotal + vat;
  return { subtotal, vat, grand };
}

// ── PDF ─────────────────────────────────────────────────────────────────────
// Primary brand color: hsl(259, 94%, 51%) ≈ rgb(107, 36, 247)
const BRAND_RGB: [number, number, number] = [107, 36, 247];
const stripTk = (s: string) => s.replace(/^Tk\s*/, "");

export function buildQuotationPDF(q: QuotationData): jsPDF {
  const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "portrait" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 40;

  // Top color bar
  doc.setFillColor(...BRAND_RGB);
  doc.rect(0, 0, pageW, 6, "F");

  // ── Header ────────────────────────────────────────────────────────────────
  let headerTop = 30;
  if (q.logoDataUrl) {
    try {
      doc.addImage(q.logoDataUrl, "PNG", margin, headerTop, 52, 52);
    } catch {
      /* ignore */
    }
  }
  const brandX = q.logoDataUrl ? margin + 64 : margin;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...BRAND_RGB);
  doc.text(q.from.name || BRAND_NAME, brandX, headerTop + 18);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(90, 90, 110);
  doc.text(q.from.address || BRAND_ADDRESS, brandX, headerTop + 32);
  doc.text(q.from.phone || BRAND_PHONE, brandX, headerTop + 44);
  if (q.from.email) doc.text(q.from.email, brandX, headerTop + 56);

  // Right side: QUOTATION block
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(30, 30, 40);
  doc.text("QUOTATION", pageW - margin, headerTop + 18, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(110, 110, 125);
  doc.text(`No: ${q.number}`, pageW - margin, headerTop + 34, { align: "right" });
  doc.text(
    `Date: ${new Date(q.date).toLocaleDateString("en-GB")}`,
    pageW - margin,
    headerTop + 46,
    { align: "right" },
  );
  doc.text(`Valid: ${q.validityDays} days`, pageW - margin, headerTop + 58, {
    align: "right",
  });

  doc.setDrawColor(225, 225, 232);
  doc.line(margin, headerTop + 78, pageW - margin, headerTop + 78);

  // ── Bill To ───────────────────────────────────────────────────────────────
  let y = headerTop + 100;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...BRAND_RGB);
  doc.text("BILL TO", margin, y);
  y += 14;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(20, 20, 30);
  doc.text(q.client.company || q.client.name || "—", margin, y);
  y += 14;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(70, 70, 90);
  const toLines = [
    q.client.name && q.client.company ? `Attn: ${q.client.name}` : "",
    q.client.address,
    q.client.phone,
    q.client.email,
  ].filter(Boolean);
  toLines.forEach((ln) => {
    doc.text(ln, margin, y);
    y += 12;
  });
  y += 12;

  // ── Table header ──────────────────────────────────────────────────────────
  const colX = {
    no: margin + 8,
    desc: margin + 36,
    qty: pageW - margin - 230,
    rate: pageW - margin - 130,
    amt: pageW - margin - 8,
  };
  doc.setFillColor(...BRAND_RGB);
  doc.rect(margin, y, pageW - margin * 2, 22, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text("#", colX.no, y + 15);
  doc.text("DESCRIPTION", colX.desc, y + 15);
  doc.text("QTY", colX.qty, y + 15, { align: "right" });
  doc.text("RATE", colX.rate, y + 15, { align: "right" });
  doc.text("AMOUNT", colX.amt, y + 15, { align: "right" });
  y += 22;

  // ── Table rows ────────────────────────────────────────────────────────────
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(30, 30, 40);
  q.lines.forEach((line, idx) => {
    const descLines = doc.splitTextToSize(
      line.description || "—",
      colX.qty - colX.desc - 10,
    ) as string[];
    const rowH = Math.max(22, descLines.length * 12 + 10);
    if (y + rowH > pageH - 200) {
      doc.addPage();
      y = 60;
    }
    if (idx % 2 === 1) {
      doc.setFillColor(248, 248, 252);
      doc.rect(margin, y, pageW - margin * 2, rowH, "F");
    }
    const amt = line.qty * line.unitPrice;
    doc.text(`${idx + 1}`, colX.no, y + 14);
    descLines.forEach((ln, i) => doc.text(ln, colX.desc, y + 14 + i * 12));
    doc.text(`${line.qty}`, colX.qty, y + 14, { align: "right" });
    doc.text(stripTk(formatBDT(line.unitPrice)), colX.rate, y + 14, {
      align: "right",
    });
    doc.text(stripTk(formatBDT(amt)), colX.amt, y + 14, { align: "right" });
    y += rowH;
  });

  doc.setDrawColor(225, 225, 232);
  doc.line(margin, y, pageW - margin, y);
  y += 18;

  // ── Totals ────────────────────────────────────────────────────────────────
  const { subtotal, vat, grand } = quotationTotals(q);
  const totalsX = pageW - margin - 8;
  const labelX = pageW - margin - 180;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(70, 70, 90);
  doc.text("Subtotal", labelX, y);
  doc.text(formatBDT(subtotal), totalsX, y, { align: "right" });
  y += 16;
  if (q.vatPct > 0) {
    doc.text(`VAT (${q.vatPct}%)`, labelX, y);
    doc.text(formatBDT(vat), totalsX, y, { align: "right" });
    y += 16;
  }
  // Grand total band
  doc.setFillColor(...BRAND_RGB);
  doc.rect(labelX - 12, y - 2, pageW - margin - (labelX - 12), 26, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text("GRAND TOTAL", labelX, y + 16);
  doc.text(formatBDT(grand), totalsX, y + 16, { align: "right" });
  y += 42;

  // ── Notes ─────────────────────────────────────────────────────────────────
  if (q.notes) {
    if (y > pageH - 140) {
      doc.addPage();
      y = 60;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...BRAND_RGB);
    doc.text("NOTES & TERMS", margin, y);
    y += 14;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(70, 70, 90);
    const noteLines = doc.splitTextToSize(q.notes, pageW - margin * 2) as string[];
    noteLines.forEach((ln) => {
      if (y > pageH - 80) {
        doc.addPage();
        y = 60;
      }
      doc.text(ln, margin, y);
      y += 12;
    });
    y += 8;
  }

  // ── Signature line ────────────────────────────────────────────────────────
  if (y < pageH - 130) y = pageH - 130;
  // Authorized signature image sits just above the left rule
  const sigW = 110;
  const sigH = sigW * (246 / 498);
  try {
    doc.addImage(signatureImg, "PNG", margin + 6, y - sigH - 2, sigW, sigH);
  } catch {
    /* ignore */
  }
  doc.setDrawColor(180, 180, 195);
  doc.line(margin, y, margin + 160, y);
  doc.line(pageW - margin - 160, y, pageW - margin, y);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(60, 60, 75);
  doc.text(BRAND_NAME, margin, y + 13);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(120, 120, 135);
  doc.text("Authorized Signature", margin, y + 24);
  doc.setFontSize(9);
  doc.text("Client Acceptance", pageW - margin, y + 14, { align: "right" });


  // ── Footer ────────────────────────────────────────────────────────────────
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setFillColor(...BRAND_RGB);
    doc.rect(0, pageH - 22, pageW, 22, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    doc.text(
      `Thank you for your business — ${BRAND_NAME} | ${q.from.phone || BRAND_PHONE}`,
      margin,
      pageH - 8,
    );
    doc.text(`Page ${p} / ${pageCount}`, pageW - margin, pageH - 8, {
      align: "right",
    });
  }

  return doc;
}
