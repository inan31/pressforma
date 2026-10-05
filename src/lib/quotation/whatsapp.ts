// Stage 5 — WhatsApp share helper for quotations.
import { quotationTotals, lineAmount, BRAND_NAME, BRAND_PHONE, type QuotationData } from "./index";
import { formatBDT } from "@/lib/cost";

export function buildQuotationWhatsAppText(q: QuotationData): string {
  const { subtotal, vat, grand } = quotationTotals(q);
  const dateStr = new Date(q.date).toLocaleDateString("en-GB");
  const lines: string[] = [];
  lines.push("*সান প্রিন্টিং অ্যান্ড প্যাকেজিং*");
  lines.push(`*${BRAND_NAME}*`);
  lines.push("");
  lines.push(`Quotation: *${q.number}*`);
  lines.push(`তারিখ / Date: ${dateStr}`);
  lines.push(`Validity: ${q.validityDays} days`);
  if (q.client.company || q.client.name) {
    lines.push("");
    lines.push(`To: ${q.client.company || q.client.name}`);
    if (q.client.company && q.client.name) lines.push(`Attn: ${q.client.name}`);
    if (q.client.phone) lines.push(`Phone: ${q.client.phone}`);
  }
  lines.push("--------------------");
  q.lines.forEach((l, i) => {
    const amt = lineAmount(l);
    lines.push(`${i + 1}. ${l.description || "—"}`);
    lines.push(
      l.hideQtyRate ? `   = ${formatBDT(amt)}` : `   Qty: ${l.qty}  Rate: ${formatBDT(l.unitPrice)}  = ${formatBDT(amt)}`,
    );
  });
  lines.push("--------------------");
  lines.push(`Subtotal: ${formatBDT(subtotal)}`);
  if (q.vatPct > 0) lines.push(`VAT ${q.vatPct}%: ${formatBDT(vat)}`);
  lines.push(`*মোট / Total: ${formatBDT(grand)}*`);
  if (q.paidEnabled) {
    const paid = Math.max(0, q.paidAmount || 0);
    lines.push(`Paid (অগ্রিম): ${formatBDT(paid)}`);
    if (q.dueEnabled) lines.push(`*Due (বাকি): ${formatBDT(Math.max(0, grand - paid))}*`);
  } else if (q.dueEnabled) {
    lines.push(`*Due (বাকি): ${formatBDT(grand)}*`);
  }
  lines.push("--------------------");
  lines.push(BRAND_NAME);
  lines.push(q.from.phone || BRAND_PHONE);
  return lines.join("\n");
}

export function buildWhatsAppShareUrl(q: QuotationData): string {
  const text = encodeURIComponent(buildQuotationWhatsAppText(q));
  const phoneDigits = (q.client.phone || "").replace(/\D/g, "");
  if (phoneDigits.length >= 10) {
    // Bangladesh local number → ensure 880 country code
    const normalized = phoneDigits.startsWith("880")
      ? phoneDigits
      : phoneDigits.startsWith("0")
      ? `880${phoneDigits.slice(1)}`
      : phoneDigits;
    return `https://wa.me/${normalized}?text=${text}`;
  }
  return `https://wa.me/?text=${text}`;
}
