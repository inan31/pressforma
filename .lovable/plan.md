# Phase 3 — Combo Optimization + Smart Wastage Reduction

Phase 3 এ press operators দের জন্য দুইটা advanced tool যোগ হবে — সবই client-side, কোনো DB/backend লাগবে না।

## A) Combo Calculator (`/combo`)

একসাথে একাধিক job এক sheet এ ফেলে paper বাঁচানোর tool। Local press এ খুবই common (visiting card + sticker + label একসাথে)।

**Inputs:**
- Sheet size (W × H mm) + gripper (default 10mm)
- Jobs list (add/remove rows), প্রতিটা job:
  - নাম (e.g. "Card A")
  - Piece size (W × H mm)
  - Required quantity (pieces)
  - Bleed (mm)
  - Rotation allowed (toggle)

**Algorithm (`src/lib/combo/index.ts`):**
- Guillotine-style 2D bin packing (shelf algorithm, rotation-aware)
- Per job সর্বোচ্চ কতটা fit হয় হিসাব → "ups per sheet"
- Run length = ceil(qty / ups) per job
- Bottleneck job → total sheets = max(run lengths)
- Leftover ups per other job → surplus calculation
- Wastage % = unused area / total sheet area

**Outputs:**
- Visual SVG layout (color-coded per job, labels)
- Table: job | ups | sheets needed | surplus
- Total sheets + paper utilization %
- Suggested alternative: "এই combination এ X% waste, try removing Job Y → Z% waste"
- PDF export (layout + summary)

## B) Smart Wastage Reducer (`/wastage`)

একটা job এর জন্য best sheet size suggest করবে paper waste কমানোর জন্য।

**Inputs:**
- Piece size (W × H mm) + bleed + gripper
- Required quantity
- Available sheet sizes (preset checkboxes): 23×36, 25×36, 20×30, 22×34, 18×23, 19×25 inch + custom add

**Logic (`src/lib/wastage/index.ts`):**
- প্রতিটা sheet size এর জন্য:
  - Max ups (grid + rotated grid, best টা নাও)
  - Sheets needed
  - Total paper area used
  - Wastage % per sheet + total waste area
  - Cost index (relative, যদি GSM/price input থাকে — optional)
- Sort by lowest wastage
- Top recommendation highlight, alternatives ranked

**Outputs:**
- Comparison table (sheet size | ups | sheets | waste% | total area)
- Best option visual preview (SVG)
- "Save X kg paper" estimate (যদি GSM input থাকে)
- BN/EN toggle support

## Navigation & Integration

- Header (desktop) + bottom nav (mobile): "Combo" + "Wastage" items add (অথবা একটা "More" dropdown — বললে দেখাবো)
- Homepage cards: Combo + Wastage cards "Live" badge সহ
- i18n keys: `combo.*`, `wastage.*` (BN + EN)
- Reuse existing: `jsPDF`, `Field`, `Layout`, SVG patterns from Calculator

## Technical Details

**New files:**
- `src/lib/combo/index.ts` — bin packing logic
- `src/lib/wastage/index.ts` — sheet comparison logic
- `src/pages/Combo.tsx` — combo UI
- `src/pages/Wastage.tsx` — wastage UI

**Edited:**
- `src/App.tsx` — 2 routes
- `src/components/layout/Layout.tsx` — nav items
- `src/lib/i18n.tsx` — translations
- `src/pages/Home.tsx` — feature cards activate

**No new dependencies।** Existing jsPDF + React + Tailwind যথেষ্ট।

## QA Checklist

- Combo: 3 jobs (card 90×55, sticker 50×50, label 70×30) → packing visual correct, no overlap
- Wastage: A4 piece (210×297) compare across 6 sheet sizes → lowest waste highlighted
- Rotation toggle ON vs OFF results differ correctly
- BN/EN toggle, mobile responsive (375px), PDF clean

---

**Approve করলে Phase 3 build শুরু করবো।** Phase 4 এ কী চাও জানাবা (ideas: ink coverage estimator, cost calculator, quotation generator, die-cut nesting)?
