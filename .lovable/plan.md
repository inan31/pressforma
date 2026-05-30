# Plan: BD Plate Class + Paper Catalog Integration

User shared 6 reference images covering:
1. **Plate price list** (Bangla samity-rate sheet) — GTO/Short Demai/Demai/Over Demai/Short DD/DD Short/DD/ODD/Ex.ODD with prices.
2. **Plate size chart** (10 plate classes: MINI/BABY → LARGE DOUBLE DEMAI, in inches).
3. **CTP/CTCP plate size chart** (same 10 classes in mm).
4. **Design Bangla IT cost/estimate sheet** (15-row job estimate template).
5. **Paper Size & GSM table #1** (Offset / Art / Art Card / Glossy Matt / Sticker / Plastic Sticker / Color / etc.).
6. **Paper Size & GSM table #2** (Leadger / Carbon / Solid Card / Amboss / Swedish / Duplex / Linar).

Per user instruction: **pricing চেঞ্জ করবো না** — only add structured catalog data + reference UI. User can edit rates in Settings.

## What to add

### 1. New file `src/lib/brain/plateClasses.ts`
A canonical BD plate-class catalog (10 entries) with:
- `id`, `name_en` (e.g. "MINI/BABY", "GTO", "HASHI", "SHORT DEMAI", "DEMAI", "OVER DEMAI", "SHORT DOUBLE DEMAI", "DOUBLE DEMAI", "OVER DOUBLE DEMAI", "LARGE DOUBLE DEMAI")
- `name_bn` (জিটিও, হাশি, শর্ট ডিমাই, ডিমাই, ওভার ডিমাই, শর্ট ডিডি, ডিডি, ওডিডি, এক্স.ওডিডি, লার্জ ডিডি)
- `widthIn`, `heightIn`, `widthMm`, `heightMm` (from image #2 and #3)
- `pressTier`: "small" (≤ Hashi) | "medium" (Demai class) | "big" (DD class)
- `defaultPrice` (BDT) seeded from image #1 (user-editable)

### 2. Extend `src/lib/brain/rates.ts`
- Add `platePrices: Record<PlateClassId, number>` (replaces old `plate: {small, medium, large}` OR keeps both with the new one as preferred). Keep backward-compat: derive `plate.small/medium/large` from class averages if not overridden.
- Seed defaults from image #1 (GTO 120, Short Demai 180, Demai 200, Over Demai 260, Short DD 350, DD Short 370, DD 380, ODD 450, Ex.ODD 1020×800 → 480, Ex.ODD 1030×825 → 500). MINI/BABY and HASHI not in samity sheet → seeded by interpolation, user-editable.

### 3. New file `src/lib/brain/paperCatalog.ts`
Structured catalog of all paper types from images #5+#6:
- Each entry: `id`, `name_en`, `name_bn`, `commonSizesIn[]` (e.g. Offset: `[{w:23,h:36,label:"DD"}, {w:25,h:37}, {w:20,h:30,label:"DC"}, {w:25,h:35.5}]`), `gsmOptions[]`.
- Covers: Offset, Art Paper, Art Card, Glossy Matt, Sticker, Plastic Sticker, Color Paper, Leadger, Carbon, Solid Card, Amboss Card, Swedish Board, Duplex Board, Linar Paper.

### 4. Settings UI updates (`src/pages/Settings.tsx`)
- **New "Plate Class" section**: table of 10 rows (name BN/EN, size in inch + mm, editable price input). Save to `rates.platePrices`.
- **New "Paper Catalog" reference section**: read-only accordion/table showing all paper types with their standard sizes & GSM options (helps user pick valid combinations; no price changes).
- Keep existing paper price inputs as-is; just expand the `PaperKey` enum optionally with new keys (Swedish 250, Duplex 300, etc.) so user can price them if needed.

### 5. Brain page (`src/pages/Brain.tsx`) wiring
- Sheet/plate selection in scenarios already maps to `small/medium/large` press. Add a thin adapter: when a scenario picks a sheet that matches a plate class size, use that class's specific price from `rates.platePrices` instead of the generic small/medium/large bucket. Falls back to old buckets when no match.

### Out of scope
- No automatic price scraping or live updates.
- No change to Combo/Forma/Cost/Spine calculation logic.
- Cost/Estimate sheet template (image #4) — **not** adding now; would be a separate Quotation template redesign task. Ask user if they want this next.

## Files

**Created:**
- `src/lib/brain/plateClasses.ts`
- `src/lib/brain/paperCatalog.ts`

**Edited:**
- `src/lib/brain/rates.ts` (add `platePrices`, extend `PaperKey` optionally)
- `src/pages/Settings.tsx` (Plate Class editor + Paper Catalog reference)
- `src/lib/brain/scenarios.ts` (optional: pick exact plate price by sheet size)

## Question for you
Image #4 (Design Bangla IT "Cost/Estimate Sheet" template with 15 rows: Art Card, Paper, Design/Compose, Positive Output, Plate, Proof, Printing, Lamination, Binding, Die Making, Die Cutting, Packing, Delivery, Conveyance, Wastage) — eta ki amake **Quotation page** e ekta notun "Classic Estimate Sheet" template hisebe add korte hobe? Naki sudhu plate+paper catalog tai ekhon add kori, oitar jonno por e alada plan?
