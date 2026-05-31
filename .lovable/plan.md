# Phase 7 — "Press Brain" কে বাস্তব প্রেস-অপারেটরের মতো চিন্তা করানো

## লক্ষ্য (এক লাইনে)

ভাইয়ের দেওয়া ১৭টা real-life scenario থেকে যে rule বের হয় — **"যেই machine-এ কাজটা comfortably fit হয়, তার মধ্যে সবচেয়ে ছোট machine-ই best"** — সেইটাই engine-এ hard-code করা, এবং Bangladesh-এর actual GTO / Demai / DC / Double Demai এর plate + print rate দিয়ে costing দেখানো। বড় machine শুধু তখনই recommend হবে যখন size বা batch সেইটা demand করে।

## এখন কী আছে, কী নাই

- `scenarios.ts`-এ শুধু **23×36 / 18×23 / 18×11.5 / 9×11.5** sheet আছে — এগুলা cutting-based, machine-tier না।
- Plate price-এ শুধু `small / medium / large` (150/200/280) — GTO / Demai / DC / Double Demai এর আলাদা rate নাই।
- Impression rate-এ শুধু `small / big` (400 / 1200 per 1k) — DC vs Double Demai vs Demai এর difference নাই।
- Result-এ ভাইয়ের চাওয়া "GTO-তে ৪৩০, Demai-তে ৫২০ → ৯০ টাকা loss, তাই GTO" — এই comparison clearly দেখায় না।

## কী বানাব

### 1. নতুন press-tier model (`src/lib/brain/pressTiers.ts`)

ভাইয়ের ৪টা real BD press-tier define করব:


| tier         | max sheet (inch) | plate ৳ | print ৳/1000 |
| ------------ | ---------------- | ------- | ------------ |
| GTO          | 14 × 20          | 180     | 250          |
| Demai        | 18 × 23          | 220     | 300          |
| DC           | 20 × 30          | 300     | 400          |
| Double Demai | 23 × 36          | 380     | 600          |


Default rate এই ৪টাই হবে — `Settings`-এ user override করতে পারবে। পুরাতন `plate.small/medium/large` ও `impression.small/big` backward-compat-এর জন্য রেখে দিব, কিন্তু engine নতুন tier-গুলাই ব্যবহার করবে।

### 2. "Smallest-fits-first" decision engine (`src/lib/brain/pressTiers.ts` → `pickBestTier`)

Pure function:

```text
input  : pieceW, pieceH, bleed, qty, colors, sides
process: for tier in [GTO, Demai, DC, DoubleDemai]:   // ছোট থেকে বড়
            if piece + bleed fits in tier.maxSheet (normal বা rotated):
                cost = plate*plates + (qty/1000)*print + wastage
                feasibleTiers.push({tier, cost, ups, …})
output : sorted by cost asc; cheapest = recommended
         (যেহেতু ছোট tier-ই সবসময় সস্তা যখন fit করে, এটা automatic ভাইয়ের rule mimic করে)
```

### 3. Scenario generator কে tier-aware করা

`generateScenarios()`-এ ৪টা নতুন scenario যুক্ত হবে: **"GTO-তে print", "Demai-তে print", "DC-তে print", "Double Demai-তে print"** — প্রত্যেকটাতে feasibility check + tier-specific cost। বিদ্যমান sheet-cutting scenarios (full / half / quarter) থাকবে অতিরিক্ত option হিসাবে।

### 4. Result UI-তে "কেন GTO?" comparison strip

`ResultPreview.tsx`-এ recommended tier এর নিচে একটা ছোট compare strip আসবে:

```text
✓ GTO         ৳430   [BEST]
  Demai       ৳520   +৳90 বেশি — অপ্রয়োজনীয় বড় machine
  DC          ৳700   +৳270 বেশি
  Double Demai ৳980  doesn't fit / too expensive
```

ঠিক ভাইয়ের scenario doc-এর মত — কেন ছোট machine বেছে নিতে হবে সেটা চোখে পড়ে যাবে।

### 5. Batch hint (যা আগেই আছে সেটার copy refine)

যদি cheapest tier = GTO/Demai (ছোট) কিন্তু inbox-এ compatible job থাকে, batch banner বলবে: *"হাতে আরো ২টা কাজ আছে — Double Demai-তে batch করলে সব মিলিয়ে ৳X save হবে।"* — এটা ভাইয়ের point "বড় plate তখনই use করো যখন আরো order আছে" সরাসরি address করে।

### 6. Settings page-এ ৪-tier rate editor

`Settings.tsx`-এ একটা নতুন section: **"Press Tier Rates"** — ৪টা row, প্রত্যেকটায় plate price + print price/1000 edit করা যাবে। User-এর প্রেসের actual rate ভিন্ন হলে এখান থেকেই update করবে।

### 7. ১৭টা scenario unit-test fixture (`src/lib/brain/__tests__/realScenarios.test.ts`)

ভাইয়ের scenario 1-17 কে test case-এ লিখব। প্রত্যেকটায় `pickBestTier()` কে expected tier দিচ্ছে কিনা verify হবে। ভবিষ্যতে কেউ rate বদলালেও logic ভেঙে যাবে না।

## Files

**নতুন**

- `src/lib/brain/pressTiers.ts` — tier definitions + `pickBestTier()`
- `src/lib/brain/__tests__/realScenarios.test.ts` — ১৭টা scenario
- `src/components/plan/TierCompareStrip.tsx` — "কেন এই machine?" strip

**Edit**

- `src/lib/brain/rates.ts` — `tierRates` field যোগ + default ভাইয়ের দেওয়া numbers
- `src/lib/brain/scenarios.ts` — ৪টা tier scenario যোগ
- `src/lib/plan/engine.ts` — recommendation-এ tier info pass করা
- `src/components/plan/ResultPreview.tsx` — TierCompareStrip render
- `src/pages/Settings.tsx` — Tier rate editor section

কোনো backend / schema change লাগবে না।

## Acceptance (ভাইয়ের scenario দিয়ে test)

- Money Receipt 5.5×8.5, 1000 pc → **GTO ৳430**, Demai-এর তুলনায় ৳90 কম দেখায় ✅
- Shopping Bag 16×22, 1000 pc → **Demai ৳520**, GTO infeasible ✅
- Product Box 19×24, 5000 pc → **DC ৳2300**, Double Demai-এর তুলনায় ৳1080 কম ✅
- Wall Poster 23×35, 1000 pc → **Double Demai ৳980**, DC infeasible ✅
- ১৭টা scenario-র সবগুলাতে test pass

## Phase ভাগ করব কিনা?

সবটা একসাথে করলে ১ pass-এই complete হয়। ভাই চাইলে ২ phase-এ ভাগ করা যায়:

- **7A** = tier model + engine + test (backend logic only)
- **7B** = UI compare strip + Settings editor

কোনটা চাও — **পুরোটা এক pass (7A+7B)** নাকি **আগে 7A করে দেখাই, তারপর 7B**?

&nbsp;

7a age chai ami 