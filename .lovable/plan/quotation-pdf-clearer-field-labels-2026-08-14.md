# Quotation PDF — clearer field labels

Right now the client block prints name, company, address, phone and date as loose lines, so it is hard to tell which line is what. Fix: label every field.

## Bill To panel
- Print small grey labels in front of each value:
  - `Company:` (falls back to client name when no company)
  - `Name:` (contact person)
  - `Address:`
  - `Phone:` / `Email:`
- Labels in a light muted tone, values in dark ink, aligned on one common left edge so the values line up in a clean column.
- Empty fields are skipped entirely (no dangling label).
- Panel height grows with the number of filled lines instead of a fixed 86pt box, so nothing gets cut off or leaves a big gap.

## Quotation meta card (top right)
- Keep the key/value pairs but make them unambiguous:
  - `Quotation No` / `Date` / `Valid Until`
  - `Valid Until` shows the actual expiry date (date + validity days) next to the day count.
- Slightly wider label column and stronger contrast between label and value.

## Also
- Header brand block keeps a matching label style (`Phone`, `Email`) so both sides read the same way.
- No changes to totals, table, terms, or signature.

## Technical notes
- All edits in `src/lib/quotation/index.ts`: replace the fixed Bill-To block with a label/value row renderer using `drawText` + `textWidth` for label-column alignment, compute `billH` from the rendered rows, and update the meta rows array.
