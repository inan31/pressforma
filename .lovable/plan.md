# Phase 4 — Cost Calculator + Quotation Generator

Phase 4 এ business-side tools — কাগজ + প্লেট + ইঙ্ক + binding সব মিলিয়ে job এর actual cost বের করবে, আর সরাসরি client কে পাঠানোর জন্য professional quotation PDF generate করবে। সব client-side, কোনো DB লাগবে না।

## A) Cost Calculator (`/cost`)

প্রিন্ট job এর প্রকৃত খরচ — paper + plate + impression + binding + finishing + profit margin সব হিসাব করে।

**Inputs:**
- Job basics: quantity, ups per sheet (auto from Calculator route, or manual)
- **Paper:** type, GSM, sheet size, price per ream (500 sheets) বা price per kg — toggle
- **Plate:** CTP plate count (color × side), price per plate
- **Impression:** total impressions (sheets × colors × sides), rate per 1000 impressions
- **Binding/Finishing:** checkboxes —
  - Lamination (per sheet, glossy/matte rate)
  - UV / Spot UV
  - Die-cut (setup + per sheet)
  - Foiling
  - Perfect bind / Saddle stitch / Hardcover (per book)
  - Folding (per sheet)
- **Wastage:** % override (default 5%)
- **Profit margin:** % slider (default 25%)
- **VAT:** % toggle (default 7.5%)

**Output:**
- Per-unit breakdown table (Paper Tk / Plate Tk / Impression Tk / Finishing Tk)
- Subtotal → +wastage → +margin → +VAT → **Final price**
- Per-piece cost + per-1000 cost prominently
- Profit visualization (margin bar)

## B) Quotation Generator (`/quotation`)

Cost calculator এর output বা manual input থেকে professional, branded PDF quotation generate করবে।

**Inputs:**
- Client info: name, company, phone, email, address
- Quotation #: auto-gen (`PF-YYYYMMDD-HHMM`)
- Validity: days (default 7)
- Line items (add/remove): description, qty, unit price, total (auto)
- Notes / terms field
- Press info: pre-filled "Sun Printing & Packaging · +8801349241386" (editable)
- Logo upload (optional, dataURL)

**Output:**
- Professional A4 PDF — header with logo, quotation #, date, validity
- Client block + From block side-by-side
- Itemized table (qty / desc / rate / amount)
- Subtotal + VAT + Grand Total in BDT (৳ symbol, comma separators)
- Bilingual labels (BN/EN per language toggle)
- Terms & conditions footer
- Signature block
- "Save as draft" — localStorage cache so user reopens last quotation

**Bonus:** "Import from Cost Calculator" button → pre-fills line items based on last cost calc result (kept in localStorage).

## Navigation & Home

- Header + mobile nav: "Cost" + "Quote" items add
- Mobile bottom nav already 6 items → শিফট to "More" drawer? **No** — keep grid expanded to 7 cols with smaller icons (or replace About/least-used with new items). I'll drop **Forma** from mobile bottom nav (keep in desktop + dedicated route still works) and add Cost+Quote to keep mobile at 7 items max. **আমি ঠিক করবো** — better default: keep 6 mobile items = Home / Calc / Spine / Cost / Quote / More (drawer linking to Forma, Combo, Wastage, About).
- Homepage: 5 cards → 7 cards (md:grid-cols-2 lg:grid-cols-3) with Cost + Quote "Live" badge

## Technical Details

**New files:**
- `src/lib/cost/index.ts` — cost calculation engine + types
- `src/lib/quotation/index.ts` — quotation data model + PDF builder
- `src/pages/Cost.tsx` — cost UI
- `src/pages/Quotation.tsx` — quotation UI
- `src/components/layout/MoreDrawer.tsx` — mobile overflow menu (sheet-based)

**Edited:**
- `src/App.tsx` — 2 routes
- `src/components/layout/Layout.tsx` — desktop nav + mobile bottom-nav restructure
- `src/lib/i18n.tsx` — cost.* + quote.* + nav.cost + nav.quote + nav.more
- `src/pages/Home.tsx` — 2 new feature cards

**No new dependencies।** Reuse jsPDF, jspdf-autotable… wait, autotable not installed. I'll build the table manually in jsPDF (cleaner, no extra weight) — same approach as Wastage PDF.

**localStorage keys:**
- `pf.cost.last` — last cost calc result
- `pf.quotation.draft` — current quotation draft (auto-save on every change)
- `pf.quotation.lastNumber` — last quotation # for sequential numbering

## QA Checklist

- Cost: 1000 visiting cards, 300gsm art card, 4+0 print, 1-sided UV → realistic per-unit cost in BDT
- Cost edge: 0 qty → no NaN; very high qty → currency formatting (৳ 1,25,000 BD style)
- Quotation: 3 line items, PDF preview → header/footer/totals correct, ৳ symbol renders (use "Tk" fallback if jsPDF can't render Bengali numerals — test first)
- Import from Cost → quotation pre-fill works
- Mobile bottom nav: 6 items + More drawer opens with 4 overflow items
- BN/EN toggle, PDF clean, mobile responsive

---

**Approve করলে Phase 4 build শুরু করবো।** Phase 5 ideas: Ink coverage estimator (image-based), Die-cut nesting (irregular shapes), Job history (localStorage CRUD), Print-ready prepress checker.
