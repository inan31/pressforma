# Stage 1 — Cleanup & Salvage Audit

Date: 2026-06-06
Status: **Audit only — কোনো code change করা হয়নি।**

---

## ০. বর্তমান অবস্থা (এক নজরে)

| Metric | Value |
|---|---|
| Total pages | 18 |
| Total page+lib lines (relevant) | ~12,844 |
| Pages আমরা রাখব | 9 |
| Pages আমরা মুছব | 9 |
| Target line count | ~3,500-4,000 |

---

## ১. পেজ-ভিত্তিক ভাগ

### ✅ থাকবে (9 পেজ)

| পেজ | লাইন | অবস্থা | কী হবে |
|---|---|---|---|
| `/` (Home) | 192 | Redesign | শুধু ৪টা card — Job, Cutting, Quotation, Quotes |
| `/job` | 828 | **Main Workspace** | Stage 3-এ ৪-ধাপ flow যোগ + paper select + machine pick |
| `/cutting` (PaperCutting) | 257 | Untouched | আপনি বলেছেন ভালো হয়েছে — হাত দেব না |
| `/spine` | 296 | Add costing | Stage 5-এ cost panel যোগ |
| `/forma` | 287 | Add costing | Stage 5-এ cost panel যোগ |
| `/quotation` | 312 | Clean up | Stage 5-এ /job থেকে import button + polish |
| `/quotes` | 221 | Untouched | Saved quotes list — চলে |
| `/settings` | 823 → ~300 | **Full rebuild** | Stage 2-এ ৪ section মাত্র |
| `/about` | 27 | Untouched | — |

### ❌ মুছব (9 পেজ)

| পেজ | লাইন | মুছার কারণ | কী salvage করব |
|---|---|---|---|
| `/advisor` | 98 | /plan, /brain, /job এর duplicate | **productPresets** → /job-এর preset list |
| `/plan` | 141 | Brain + Combo + Tray এর wrapper | **finishing cost logic** (plan/finishing.ts) → /job; **pricing override** (plan/pricing.ts) → /job |
| `/brain` | 423 | Scenario UI — /job-এ shift করব | **scenarios.ts logic** → /job-এর machine auto-pick; **pressTiers.ts** → Settings-এর মেশিন section |
| `/wastage` | 355 | আপনি বলেছেন "আজাইরা" | কিছু না (ups calc /cutting + /job-এ আছেই) |
| `/calculator` | 597 | পুরাতন all-in-one — /job এই কাজ করবে | কিছু না (logic redundant) |
| `/cost` | 313 | Standalone cost calc — /job এই কাজ করবে | কিছু না |
| `/combo` | 551 | /job → redirect আগেই আছে | **ComboDiagram, AdvancedDrawer, JobInputList** components আগেই /job ব্যবহার করছে, তাই components রাখব শুধু page মুছব |
| `/presstray` (PressTray) | 1299 | /job এই কাজ করছে | কিছু না |
| `/tray` | — | already redirects to /job | route entry মুছব |

---

## ২. Lib / Component ভিত্তিক salvage map

### 🟢 রাখব (active use)

```
src/lib/cutting/*          → /cutting use করছে, untouched
src/lib/spine/*            → /spine use করছে
src/lib/forma/*            → /forma use করছে
src/lib/quotation/*        → /quotation use করছে
src/lib/job/*              → /job use করছে — backbone
src/lib/combo/index.ts     → /job এর ComboDiagram dep
src/lib/combo/guillotine, nesting, slotFit, fillAllocation
                           → /job এর layout engine
src/lib/imposition/*       → /job + Settings এর sheet/machine source
src/lib/brain/pressTiers   → Settings এর মেশিন section এর source
src/lib/brain/scenarios    → /job এর machine auto-pick logic
src/lib/brain/rates        → Settings এর core data model
src/lib/plan/finishing     → /job এর finishing cost
src/lib/plan/pricing       → /job এর pricing override (markup, VAT)
src/lib/settings/*         → core
src/lib/i18n, theme, units, utils, useUnit → core
```

### 🟡 Simplify (থাকবে কিন্তু slim করব)

```
src/lib/brain/rates.ts (230 → ~120)
  - 8টা hardcoded PaperKey enum সরাব → শুধু customPaperCatalog + customBoards
  - tierRates (deprecated) মুছব
  - DEFAULT_FINISHING এর অর্ধেক fields বাদ (foil, dieCut, packagingPer100)
    কারণ user বলেছে এসব এখন দরকার নাই

src/lib/brain/pressTiers.ts (153)
  - DEFAULT_PRESS_TIERS এ "DC" বাদ → user বলেছে ৪টা: GTO / Short Demai / Demai / Double Demai
  - "Short Demai" (15×20-21) যোগ
  - costOnTier-এ "Min run charge" field যোগ
```

### 🔴 মুছব (no longer needed)

```
src/pages/Advisor.tsx, Plan.tsx, Brain.tsx, Wastage.tsx,
        Calculator.tsx, Cost.tsx, Combo.tsx, PressTray.tsx

src/lib/advisor/orchestrator.ts (308)  — /advisor only
src/lib/advisor/paperFamily.ts         — /advisor only
src/lib/advisor/types.ts               — /advisor only
src/lib/wastage/index.ts (117)         — /wastage only

src/lib/plan/engine.ts (290)           — /plan only (orchestrator)
src/lib/plan/costCombo.ts              — /plan only
src/lib/plan/inbox.ts                  — /plan only
src/lib/plan/instruction.ts            — /plan only
src/lib/plan/layout.ts                 — /plan only
src/lib/plan/presets.ts                — /plan only (advisorPresets covers it)
src/lib/plan/types.ts                  — /plan only

src/lib/brain/quotation.ts (213)       — /brain only, /quotation এর duplicate
src/lib/brain/tray.ts (61)             — PressTray only

src/lib/combo/alternatives.ts          — /combo page only
src/lib/combo/advisor.ts               — /combo page only
src/lib/combo/cutSequence.ts           — /combo page only (check usage first)
src/lib/combo/layoutVariants.ts        — /combo page only (check)
src/lib/combo/whatsappExport.ts        — /combo + /job? — check
src/lib/combo/suggest.ts               — /combo only
src/lib/combo/presets.ts               — duplicate of advisor presets

components/plan/*       — সব /plan only
components/advisor/*    — সব /advisor only
components/combo/PressOperatorView, QuoteCard, JobBreakdown
                        — /combo page only (যেগুলো /job ব্যবহার করে শুধু সেগুলো থাকবে)
components/tray/*       — PressTray only
components/PendingTray.tsx — PressTray only
components/ScenarioTable.tsx — Brain only
components/SnapshotTable.tsx — Calculator/Cost only
components/QuotationBreakdown.tsx — Quotation যদি use করে check
```

**Note:** Stage 4-এ delete এর আগে প্রতিটা file `rg`-করে usage verify করব। কোনো component ভুল delete যেন না হয়।

---

## ৩. নতুন Settings model (Stage 2 এর জন্য)

বর্তমান Settings ৮ tab (Paper, Plate, Impression, Cutting, Wastage, Finishing, Binding, Margins, Tiers, Plate Classes, Paper Catalog, Machines, Sheets, Product Presets) — পুরো মাথা ঘোরায়।

নতুন Settings — শুধু **৪ tab**:

### Tab 1 — 📄 কাগজ
```
Columns: Name | GSM | Per-rim price (৳)
Rows (default seed):
  - Art Card 230, 250, 300, 350
  - Art Paper 100, 120
  - Offset 60, 80
  - Newsprint 45
[+ Add] [Reset]
```

### Tab 2 — 📦 বোর্ড
```
Columns: Name | GSM | Sheet size (in) | Per-sheet price (৳)
Rows (default seed):
  - Duplex Board 300 — 31.5 × 41.5
  - Duplex Board 350 — 31.5 × 41.5
  - Swedish Board 250 — 28 × 36
[+ Add] [Reset]
```

### Tab 3 — 🖨 মেশিন (4 fixed slots)
```
GTO          — max 14×20, plate ৳180, per-1000 impression ৳250, min run ৳500
Short Demai  — max 15×20, plate ৳200, per-1000 impression ৳280, min run ৳600
Demai        — max 18×23, plate ৳220, per-1000 impression ৳300, min run ৳700
Double Demai — max 23×36, plate ৳380, per-1000 impression ৳600, min run ৳1000
```
ব্যবহারকারী শুধু price/size edit করতে পারবে। মেশিন add/delete নাই — আপনি বলেছেন এই ৪টাই।

### Tab 4 — ⚙ অন্যান্য
```
- Cutting cost per cut: ৳
- Lamination matte/gloss per sqft: ৳
- Wastage % (makeready)
- Default profit %, VAT %
- Reset all to defaults
```

পুরাতন complex fields (plateClasses, paperCatalog, tierRates, customSheets, productPresets crud) — সব gone। ProductPresets শুধু code-এ hardcoded list হিসেবে থাকবে (/job-এর preset chip-এর জন্য)।

### Data migration plan
- v1 → v2 migration function লিখব `src/lib/settings/migrate.ts`-এ
- Old paper Rates.paper enum (8 keys) → নতুন `papers` array-এ port
- Old customMachines+customSheets → 4-tier মেশিন slot-এ map (best-effort, mismatch হলে default-এ fallback)
- localStorage backup before migration: `pf.settings.v1.backup`

---

## ৪. /job এর নতুন flow (Stage 3 এর জন্য)

বর্তমান /job ৩ ধাপ (Jobs → Paper → Layout) — cost reveal LOCKED। আমরা cost unlock করব আর ৪র্থ ধাপ যোগ করব।

```text
┌─────────────────────────────────────────────────────────┐
│ ধাপ ১: অর্ডার বসাও                                       │
│   - Single mode: name + size + qty + colors + sides     │
│   - Multi mode: same as current                         │
│   - Preset chips: Visiting Card, Cash Memo, Money       │
│     Receipt, Box, Sticker, Envelope ...                 │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ ধাপ ২: কাগজ / বোর্ড                                      │
│   - Settings থেকে কাগজ + বোর্ড dropdown                  │
│   - Auto-suggest (visiting card → Art Card 300)         │
│   - Manual override allowed                             │
│   - Sheet size pick: 23×36, 18×23, custom               │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ ধাপ ৩: লেআউট                                              │
│   - Current ComboDiagram + VariantGrid                  │
│   - Reverse-engineer: পিস → পাশাপাশি বসিয়ে cut group →   │
│     full sheet → কাগজ সংখ্যা                             │
│   - Visual: ৩১.৫×৪১.৫ ÷ ৩ = ৩১.৫×১৩.৮৩ ↻ ১৩×১৩×২         │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ ধাপ ৪: মেশিন + কস্ট                                       │
│   - Auto-pick smallest fitting machine (pickBestTier)   │
│   - Plate count + plate cost                            │
│   - Impression count + impression cost                  │
│   - Paper cost + cutting + finishing                    │
│   - Total + per-piece                                   │
│   - Manual override: পছন্দের মেশিন bachai                │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ [💾 Save Quote] [📋 Send to /quotation]                 │
│ [📱 WhatsApp]   [📄 PDF Download]                        │
└─────────────────────────────────────────────────────────┘
```

**Reuse:** `pickBestTier()` from brain/pressTiers; `calcJobCost()` from lib/job/cost; `loadFinishingRates()` from lib/job/finishing; `SaveQuoteDialog`, `CostPanel`, `StickyCostBar`, `MultiJobTrayInterface`, `SingleJobForm`, `ComboDiagram`.

---

## ৫. Spine / Forma / Quotation এ costing (Stage 5)

### Spine
```
Total = (pages ÷ 2 × sheet area × paper rate per sqft)
      + (binding rate × qty)
      + (cover paper + lamination if applicable)
```
Settings থেকে: paper per-rim price, binding rates।

### Forma
```
Total = (sheets needed × paper per-sheet)
      + (plates × plate price for machine)
      + (impressions × per-1000 rate)
```
Settings থেকে: paper, machine rates।

### Quotation
- New button: **"📥 /job থেকে import"** — saved quote select → lines auto-fill
- PDF template polish — Sun Printing & Packaging branding
- WhatsApp share button যোগ
- কোনো math change নাই — শুধু UX + integration

---

## ৬. Risk & rollback

- Stage 2 settings migration ভুল হলে: `pf.settings.v1.backup` থেকে restore করার একটা manual button দেব
- Stage 4 delete এর আগে প্রতিটা component-এর usage `rg` করে verify করব
- প্রতি stage শেষে preview test → আপনি approve → তবেই পরের stage

---

## ৭. Decision point — আপনার কাছে

এই document পড়ে বলুন:

1. **৪টা মেশিন তালিকা ঠিক আছে?** GTO / Short Demai (15×20) / Demai (18×23) / Double Demai (23×36) — না কি Short Demai এর size আলাদা?
2. **DC মেশিন (22×30)** কি সত্যিই বাদ দেব? নাকি 5th হিসেবে রাখব?
3. **Newsprint** কি আদৌ ব্যবহার করেন? না হলে কাগজ list থেকে বাদ।
4. **Foil, Die-cut, Spot UV** ফিনিশিং কি এখন বাদ দেব? পরে দরকার হলে যোগ করা যাবে।
5. **Settings এর 4র্থ tab (অন্যান্য)** — এখানে আর কী রাখতে চান? Carrying charge? Delivery charge?
6. **/quotes (saved quotes list)** — এই পেজ রাখব, না কি /quotation-এর ভিতরেই merge করব?

আপনি answer দিলে Stage 2-এ যাব। YouTube transcription এখন দিলেও পড়ে রাখব, Stage 2/3-এ apply হবে।
