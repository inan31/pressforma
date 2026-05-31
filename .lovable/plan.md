## সমস্যা

এখন Settings ও /calculator-এ অনেক জায়গায় default catalog (মেশিনের নাম, max sheet size, plate class size, paper catalog size/GSM, sheet preset list) হার্ডকোডেড — user শুধু কিছু price field বদলাতে পারে, কিন্তু **size / নাম / row add-delete** কিছুই করতে পারে না। যেমন:

- Settings → Press Tier Rates: "সর্বোচ্চ সাইজ" (14×20, 20×23 ...) static text — edit করা যায় না, নতুন tier add করা যায় না, পুরনো delete করা যায় না।
- Settings → BD Plate Class: নাম/সাইজ static, শুধু দাম edit হয়।
- Settings → BD Paper Catalog: পুরোটাই read-only।
- /calculator → মেশিন dropdown (Heidelberg GTO 52 ইত্যাদি): hardcoded, user নিজের প্রেসের মেশিন add করতে পারে না।
- /calculator → শিট সাইজ dropdown: শুধু "custom" option, কিন্তু permanent নতুন size save হয় না।

## সমাধান — Universal Editable Catalogs

সব default list-কে একইভাবে behave করানো:
1. Default গুলো built-in থাকবে (seed হিসাবে)।
2. User edit/add/delete করতে পারবে → localStorage এ override save হবে।
3. "Reset to defaults" button প্রতিটা section-এ থাকবে।

## যা যা editable হবে

### A. Press Tier (Settings)
- "সর্বোচ্চ সাইজ" → text → 2টা number input (W × H inch)
- মেশিনের নাম (bn + en) → editable
- Plate ৳ + Print ৳/1000 (already editable)
- প্রতিটা row-তে delete (🗑) button
- নিচে "+ নতুন মেশিন যোগ করো" button (custom id auto-generate)

### B. BD Plate Class (Settings)
- নাম (bn + en), Inch (W×H), mm auto-calculate (inch × 25.4)
- Press tier dropdown (uses Press Tier list)
- দাম (already editable)
- Delete + Add new row

### C. BD Paper Catalog (Settings) — currently read-only
- নাম (bn + en), Sizes array (W×H + label), GSM array
- Add/remove individual size rows + GSM chips
- Delete whole paper + Add new paper

### D. /calculator মেশিন list
- Settings → "Calculator Machines" নামে নতুন section
- নাম, Print area W×H, Gripper — সব editable
- Add/delete
- /calculator মেশিন dropdown এই custom list থেকে পড়বে

### E. /calculator শিট list
- Settings → "Calculator Sheets" নামে নতুন section
- Label, W, H — editable
- Add/delete
- /calculator শিট dropdown এই list থেকে পড়বে ("Custom" option থাকবে)

## Technical Changes

**Files edited:**
- `src/lib/brain/pressTiers.ts` — `PRESS_TIERS` কে seed হিসাবে রাখা; নতুন `getCustomTiers()` যা localStorage থেকে load করে, না থাকলে seed
- `src/lib/brain/rates.ts` — `Rates` এ যোগ:
  - `customTiers: PressTier[]` (পুরো list, override নয়)
  - `customPlateClasses: PlateClass[]`
  - `customPaperCatalog: PaperCatalogItem[]`
  - `customMachines: MachinePreset[]`
  - `customSheets: SheetPreset[]`
  - Default values seed থেকে copy
- `src/lib/brain/plateClasses.ts` — type export ঠিক রাখা
- `src/lib/brain/paperCatalog.ts` — type export
- `src/lib/imposition/index.ts` — `MACHINES`/`SHEETS` export seed হিসেবে রাখা
- `src/pages/Settings.tsx` — ৫টি section কে editable table-এ convert (add/edit/delete row, reset section)
- `src/pages/Calculator.tsx` — `MACHINES`/`SHEETS` import এর বদলে `loadRates().customMachines/customSheets` ব্যবহার
- `src/components/plan/TierCompareStrip.tsx` ও `pickBestTier` — `customTiers` থেকে পড়া
- `src/lib/brain/scenarios.ts` / যেখানেই `PRESS_TIERS` সরাসরি import হয় — `getEffectiveTiers()` দিয়ে replace

**New helper:** `src/lib/brain/customCatalog.ts` — সব catalog এর CRUD helpers (add/update/delete/reset by id)

## Migration safety

- `loadRates()` যদি দেখে `customTiers` ইত্যাদি পুরনো save-এ নাই → seed inject করবে, কিছু হারাবে না
- Tier id stable রাখা (gto/demai/dc/double-demai) যাতে আগের `tierRates` override কাজ করতে থাকে — কিন্তু এখন থেকে `customTiers` এই দাম রাখবে, পুরনো `tierRates` deprecated

## Acceptance

1. Settings → Press Tier table-এ "সর্বোচ্চ সাইজ" 14 → 15 বদলালে instantly TierCompareStrip-এ fit calculation বদলায়
2. "+ Add machine" দিয়ে "Komori (25×38)" add করলে Calculator-এর মেশিন dropdown-এ দেখা যায়
3. "🗑 Delete" দিয়ে Double Demai remove করলে Compare Strip-এ আর দেখায় না
4. "Reset section" দিলে ওই section-এর default ফিরে আসে
5. পুরনো save করা data হারায় না

## Scope (এই plan-এ যা নাই)

- Cloud sync (পরে যদি লাগে)
- Per-tier color/gradient customization
- Catalog import/export (JSON)