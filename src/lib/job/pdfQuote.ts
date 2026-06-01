// Stage 10 — PDF quotation builder.
// Uses jsPDF.html() (powered by html2canvas) to capture an off-screen DOM node
// with the live 'Hind Siliguri' font. Avoids the 1MB+ Bangla font base64 path.
//
// Pure builder — returns a Blob. UI layer triggers download.

import jsPDF from "jspdf";
import { formatBDT, formatBDTPrecise, type JobCostResult } from "@/lib/job/cost";
import { FINISHING_LABELS, type FinishingType } from "@/lib/job/finishing";

export interface QuotePdfPayload {
  cost: JobCostResult;
  paperLabel: string;
  variantLabel: string;
  markupPct: number;
  customerName?: string;
  customerPhone?: string;
  notes?: string;
  quoteNumber: string;
  date?: Date;
  bn?: boolean;
}

const SEQ_KEY = "sp_quote_seq";

export function nextQuoteNumber(): string {
  const year = new Date().getFullYear();
  let n = 1;
  try {
    const raw = localStorage.getItem(SEQ_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { year: number; seq: number };
      if (parsed.year === year) n = parsed.seq + 1;
    }
    localStorage.setItem(SEQ_KEY, JSON.stringify({ year, seq: n }));
  } catch {}
  return `SP-${year}-${String(n).padStart(4, "0")}`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildHtml(p: QuotePdfPayload): string {
  const bn = !!p.bn;
  const date = (p.date ?? new Date()).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const cust = p.customerName?.trim() || (bn ? "—" : "—");
  const phone = p.customerPhone?.trim() || "";

  const rows = p.cost.perJob
    .map((j, idx) => {
      const fins = Object.keys(j.finishingBreakdown) as FinishingType[];
      const finList =
        fins.length === 0
          ? "—"
          : fins
              .map((t) => (bn ? FINISHING_LABELS[t].bn : FINISHING_LABELS[t].en))
              .join(", ");
      return `
        <tr>
          <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;">${idx + 1}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;">${escapeHtml(j.name)}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;text-align:right;font-variant-numeric:tabular-nums;">${j.qty.toLocaleString("en-US")}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;text-align:right;font-variant-numeric:tabular-nums;">${j.upsPerSheet}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;font-size:10px;">${escapeHtml(finList)}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:600;font-variant-numeric:tabular-nums;">${formatBDT(j.withMarkup)}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;text-align:right;color:#7c3aed;font-variant-numeric:tabular-nums;">${formatBDTPrecise(j.perPiece)}</td>
        </tr>
      `;
    })
    .join("");

  const breakdownCells = [
    { label: bn ? "কাগজ" : "Paper", val: formatBDT(p.cost.totals.paper) },
    { label: bn ? "প্লেট" : "Plate", val: formatBDT(p.cost.totals.plate) },
    { label: bn ? "ইমপ্রেশন" : "Impression", val: formatBDT(p.cost.totals.impression) },
    { label: bn ? "ফিনিশিং" : "Finishing", val: formatBDT(p.cost.totals.finishing) },
  ]
    .map(
      (c) => `
      <td style="padding:6px 8px;border:1px solid #e5e7eb;background:#f9fafb;">
        <div style="font-size:9px;text-transform:uppercase;letter-spacing:0.5px;color:#6b7280;">${escapeHtml(c.label)}</div>
        <div style="font-size:11px;font-weight:600;font-variant-numeric:tabular-nums;">${c.val}</div>
      </td>`,
    )
    .join("");

  // 794px ≈ 210mm at 96dpi, sized for A4 portrait
  return `
  <div style="
    width:794px;
    padding:40px 48px;
    font-family:'Hind Siliguri','Inter',Arial,sans-serif;
    color:#111827;
    background:#ffffff;
    font-size:12px;
    line-height:1.5;
    box-sizing:border-box;
  ">
    <!-- Header -->
    <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #7c3aed;padding-bottom:14px;margin-bottom:18px;">
      <div>
        <div style="font-size:22px;font-weight:800;color:#7c3aed;line-height:1.1;">Sun Printing &amp; Packaging</div>
        <div style="font-size:11px;color:#6b7280;margin-top:4px;">${bn ? "মিরপুর রোড, ঢাকা" : "Mirpur Road, Dhaka"}</div>
        <div style="font-size:11px;color:#6b7280;">+880 1349 241386 · printingsun.com</div>
      </div>
      <div style="text-align:right;">
        <div style="font-size:18px;font-weight:800;letter-spacing:2px;color:#111827;">QUOTATION</div>
        <div style="font-size:11px;color:#6b7280;margin-top:4px;">${bn ? "কোটেশন নং" : "Quote #"}: <b>${escapeHtml(p.quoteNumber)}</b></div>
        <div style="font-size:11px;color:#6b7280;">${bn ? "তারিখ" : "Date"}: ${date}</div>
      </div>
    </div>

    <!-- Customer block -->
    <table style="width:100%;border-collapse:collapse;margin-bottom:14px;">
      <tr>
        <td style="width:50%;padding:8px 10px;border:1px solid #e5e7eb;background:#faf5ff;vertical-align:top;">
          <div style="font-size:9px;text-transform:uppercase;letter-spacing:0.5px;color:#6b7280;">${bn ? "প্রাপক" : "Bill To"}</div>
          <div style="font-size:13px;font-weight:700;margin-top:2px;">${escapeHtml(cust)}</div>
          ${phone ? `<div style="font-size:11px;color:#374151;font-variant-numeric:tabular-nums;">${escapeHtml(phone)}</div>` : ""}
        </td>
        <td style="width:50%;padding:8px 10px;border:1px solid #e5e7eb;vertical-align:top;">
          <div style="font-size:9px;text-transform:uppercase;letter-spacing:0.5px;color:#6b7280;">${bn ? "স্পেসিফিকেশন" : "Specifications"}</div>
          <div style="font-size:11px;margin-top:2px;"><b>${bn ? "কাগজ" : "Paper"}:</b> ${escapeHtml(p.paperLabel)}</div>
          <div style="font-size:11px;"><b>${bn ? "লেআউট" : "Layout"}:</b> ${escapeHtml(p.variantLabel)}</div>
        </td>
      </tr>
    </table>

    <!-- Job table -->
    <table style="width:100%;border-collapse:collapse;margin-bottom:14px;border:1px solid #e5e7eb;">
      <thead>
        <tr style="background:#7c3aed;color:#ffffff;">
          <th style="padding:8px;text-align:left;font-size:10px;text-transform:uppercase;letter-spacing:0.5px;width:30px;">#</th>
          <th style="padding:8px;text-align:left;font-size:10px;text-transform:uppercase;letter-spacing:0.5px;">${bn ? "জব" : "Job"}</th>
          <th style="padding:8px;text-align:right;font-size:10px;text-transform:uppercase;letter-spacing:0.5px;">${bn ? "পিস" : "Qty"}</th>
          <th style="padding:8px;text-align:right;font-size:10px;text-transform:uppercase;letter-spacing:0.5px;">Ups</th>
          <th style="padding:8px;text-align:left;font-size:10px;text-transform:uppercase;letter-spacing:0.5px;">${bn ? "ফিনিশিং" : "Finishing"}</th>
          <th style="padding:8px;text-align:right;font-size:10px;text-transform:uppercase;letter-spacing:0.5px;">${bn ? "মোট" : "Total"}</th>
          <th style="padding:8px;text-align:right;font-size:10px;text-transform:uppercase;letter-spacing:0.5px;">${bn ? "/পিস" : "/pc"}</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>

    <!-- Cost breakdown -->
    <table style="width:100%;border-collapse:collapse;margin-bottom:14px;">
      <tr>${breakdownCells}</tr>
    </table>

    <!-- Totals -->
    <table style="width:100%;border-collapse:collapse;margin-bottom:18px;">
      <tr>
        <td style="width:60%;"></td>
        <td style="width:40%;">
          <table style="width:100%;border-collapse:collapse;">
            <tr>
              <td style="padding:5px 10px;border-bottom:1px solid #e5e7eb;font-size:11px;color:#6b7280;">${bn ? "সাবটোটাল" : "Subtotal"}</td>
              <td style="padding:5px 10px;border-bottom:1px solid #e5e7eb;text-align:right;font-variant-numeric:tabular-nums;">${formatBDT(p.cost.totals.subtotal)}</td>
            </tr>
            <tr>
              <td style="padding:5px 10px;border-bottom:1px solid #e5e7eb;font-size:11px;color:#6b7280;">${bn ? "মার্কআপ" : "Markup"} (${p.markupPct}%)</td>
              <td style="padding:5px 10px;border-bottom:1px solid #e5e7eb;text-align:right;font-variant-numeric:tabular-nums;">${formatBDT(p.cost.totals.markupAmount)}</td>
            </tr>
            <tr style="background:#7c3aed;color:#ffffff;">
              <td style="padding:8px 10px;font-size:13px;font-weight:700;">${bn ? "চূড়ান্ত মূল্য" : "Grand Total"}</td>
              <td style="padding:8px 10px;text-align:right;font-size:15px;font-weight:800;font-variant-numeric:tabular-nums;">${formatBDT(p.cost.totals.grandTotal)}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    ${p.notes ? `
    <div style="padding:8px 12px;border-left:3px solid #f59e0b;background:#fffbeb;margin-bottom:14px;font-size:11px;">
      <b>${bn ? "নোট" : "Notes"}:</b> ${escapeHtml(p.notes)}
    </div>
    ` : ""}

    <!-- Terms -->
    <div style="border-top:1px dashed #d1d5db;padding-top:12px;margin-bottom:18px;">
      <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.5px;color:#6b7280;margin-bottom:6px;">${bn ? "শর্তাবলী" : "Terms & Conditions"}</div>
      <table style="width:100%;font-size:10px;color:#374151;">
        <tr>
          <td style="vertical-align:top;width:50%;padding-right:12px;">
            <div>• ৫০% অগ্রিম, ৫০% ডেলিভারির সময়</div>
            <div>• কোটেশন ৭ দিন পর্যন্ত বৈধ</div>
            <div>• দামে ভ্যাট অন্তর্ভুক্ত নয়</div>
            <div>• ডেলিভারি সময়: অর্ডার নিশ্চিতের পর ৩-৫ কার্যদিবস</div>
          </td>
          <td style="vertical-align:top;width:50%;border-left:1px solid #e5e7eb;padding-left:12px;">
            <div>• 50% advance, 50% on delivery</div>
            <div>• Quote valid for 7 days</div>
            <div>• Prices exclude VAT</div>
            <div>• Delivery: 3–5 working days after confirmation</div>
          </td>
        </tr>
      </table>
    </div>

    <!-- Signatures -->
    <table style="width:100%;margin-top:24px;">
      <tr>
        <td style="width:45%;border-top:1px solid #111827;padding-top:4px;font-size:10px;color:#6b7280;">${bn ? "গ্রাহকের স্বাক্ষর ও তারিখ" : "Customer Signature & Date"}</td>
        <td style="width:10%;"></td>
        <td style="width:45%;border-top:1px solid #111827;padding-top:4px;font-size:10px;color:#6b7280;text-align:right;">${bn ? "অনুমোদনকারী — Sun Printing" : "Authorized — Sun Printing"}</td>
      </tr>
    </table>

    <div style="text-align:center;margin-top:24px;padding-top:8px;border-top:1px solid #e5e7eb;font-size:9px;color:#9ca3af;">
      printingsun.com · +880 1349 241386 · ${escapeHtml(p.quoteNumber)}
    </div>
  </div>
  `;
}

export async function buildQuotePdf(payload: QuotePdfPayload): Promise<Blob> {
  // Mount off-screen
  const wrapper = document.createElement("div");
  wrapper.style.position = "fixed";
  wrapper.style.left = "-10000px";
  wrapper.style.top = "0";
  wrapper.style.zIndex = "-1";
  wrapper.innerHTML = buildHtml(payload);
  document.body.appendChild(wrapper);

  try {
    const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
    const node = wrapper.firstElementChild as HTMLElement;

    await pdf.html(node, {
      x: 0,
      y: 0,
      // 794px source @ 0.2645 mm/px ≈ 210mm A4 width
      html2canvas: { scale: 0.2645, useCORS: true, backgroundColor: "#ffffff" },
      autoPaging: "text",
    });

    return pdf.output("blob");
  } finally {
    document.body.removeChild(wrapper);
  }
}

export function downloadQuotePdf(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function safeFilename(s: string): string {
  return s.replace(/[^a-zA-Z0-9\-_.]+/g, "_").slice(0, 60) || "quote";
}
