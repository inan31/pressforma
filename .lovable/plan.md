# Quotation — Paid (Advance) & Due fields

Customer advance payments need to show on the quotation. Add two optional amounts: **Paid (অগ্রিম)** and **Due (বাকি)** — each can be turned on/off anytime.

## Data model
- `QuotationData` gets `paidEnabled: boolean`, `paidAmount: number`, `dueEnabled: boolean` (due is computed: Grand Total − Paid, but when paid is off, due = grand total).
- Saved quotations already stored keep working (new fields default to off).

## UI (Quotation page, totals area)
- Two toggle chips: **Paid** and **Due**.
- Paid ON → an amount input (৳) appears.
- Due ON → due amount shows automatically (= Grand − Paid). If Paid is off, Due = Grand Total.
- Summary preview updates live.

## PDF (totals card)
- Rows added only when enabled:
  - `Paid (Advance)` — shown in a green-ish tone with the amount.
  - `Due` — bold, highlighted, so the customer sees the remaining payable at a glance.
- Order: Subtotal → VAT → GRAND TOTAL → Paid → Due.
- Totals card height grows with the extra rows; existing page-break logic kept.
- WhatsApp share text also gains Paid/Due lines when enabled.

## Technical notes
- `src/lib/quotation/index.ts`: extend `QuotationData`, `defaultQuotationData`, totals card rendering.
- `src/pages/Quotation.tsx`: toggles + paid amount input next to VAT field.
- `src/lib/quotation/whatsapp.ts`: append Paid/Due lines conditionally.
- `src/lib/quotation/storage.ts`: check saved-quotation shape for backward compatibility (no migration needed if fields optional).
