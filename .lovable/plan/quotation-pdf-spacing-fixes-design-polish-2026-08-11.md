# Quotation PDF — spacing fixes + design polish

## 1. Header overlap (shop name running into the QUOTATION card)
The brand block on the left has no width limit, so a long name/address bleeds under the right-hand card and looks duplicated.

- Cap the brand block width at the space before the QUOTATION card (with a gap), and wrap long names to a second line.
- Auto-shrink the brand name font if it still overflows.
- Address/phone/email wrap instead of overflowing.
- Slightly taller letterhead so the wrapped lines never touch the Bill-To panel.

## 2. Description colliding with QTY
Long descriptions currently run into the QTY column.

- Widen the gap between DESCRIPTION and QTY and hard-wrap descriptions at the true column edge.
- Right-align QTY / RATE / AMOUNT on fixed column anchors with padding, so numbers never sit against text.
- Rows grow in height with wrapped description lines; keeps zebra striping aligned.

## 3. Remove the Notes block
- Drop the NOTES section from the PDF entirely (including the 50% advance note) and remove the Notes field from the quotation page, since terms now cover it.
- WhatsApp message drops the notes block too.

## 4. Terms slightly bigger
- Terms font up from 7.5pt to ~9pt with more line spacing and a light tinted panel behind them, numbered in the brand colour.

## 5. Design polish
- Cleaner letterhead: thin brand rule, logo left, tidy contact stack, refined tinted QUOTATION card with better key/value alignment.
- Bill-To panel and a small quotation-summary chip row (items count, validity) side by side.
- Table: softer header bar, lighter zebra rows, thin row separators, rounded outer frame.
- Totals card: clearer subtotal/VAT rows and a strong Grand Total band, aligned to the table's right edge.
- Terms panel, then a balanced signature row, then a slim footer strip with brand + page numbers.
- Consistent vertical rhythm so nothing crowds on page breaks.

## Technical notes
- All changes in `src/lib/quotation/index.ts` (layout constants, column geometry, wrapping via `splitText`, removal of the notes block), plus removing the notes field UI in `src/pages/Quotation.tsx` and the notes lines in `src/lib/quotation/whatsapp.ts`.
- `notes` stays on the type for backward compatibility with saved quotations, just unused.
