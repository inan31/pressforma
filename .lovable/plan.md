
# Smart Press Advisor (একক ইনপুট → সম্পূর্ণ প্ল্যান)

লক্ষ্য: কাস্টমার শুধু **প্রোডাক্ট + সাইজ + কোয়ান্টিটি** (+ paper family) দিবে। সিস্টেম **Settings এ আগে থেকেই দেওয়া** সব ডেটা (paper catalog, sheet sizes, press tiers, plate classes, machines, rates) ব্যবহার করে এক ক্লিকে **best end-to-end plan** + **2–3 alternatives** বের করবে।

বর্তমান বিচ্ছিন্ন সিস্টেমগুলো (Brain, Combo, Press Tray, Paper Cutting, Plan) সব backend লাইব্রেরি হিসেবে আছে — এই ফেজে সেগুলোকে **এক Orchestrator** এ joint করে নতুন UI দিব।

---

## নতুন পেজ: `/advisor` — "Smart Advisor"

একটাই ফর্ম, একটাই বড় result card:

```text
┌─ Input ──────────────────────────────────────────┐
│ Product preset: [Cash Memo ▾]   Qty: [5000]      │
│ Piece size: auto (5.5×8.5 / 4×7 / 7.5×10) ▾      │
│ Paper family: [Offset ▾]  GSM: [80 ▾]            │
│ Colors: [1/0]  Sides: [single]                   │
│ [ Find Best Plan ]                               │
└──────────────────────────────────────────────────┘

┌─ ★ Best Plan ─────────────────────────────  ৳12,340 │
│ Stage 1: Buy 23×36 Offset 80gsm — 42 sheets        │
│ Stage 2: Cut to 11.5×18 (4-up halving)             │
│ Stage 3: Print on GTO (1 plate, 1/0)               │
│ Stage 4: Final cut 5.5×8.5 (4 pcs per piece)       │
│ [Diagram]  [Why this?]  [Cost breakdown]           │
└────────────────────────────────────────────────────┘

┌─ Alternative A — 20×30 sheet ────────────  ৳13,100 │
│ +৳760 vs best · uses 7.5×10 piece variant          │
└────────────────────────────────────────────────────┘

┌─ Alternative B — Combo with 2 pending jobs ─ ৳9,800│
│ −৳2,540 saved · pairs with "Wedding Card #12"      │
└────────────────────────────────────────────────────┘
```

---

## Core ধারণা: Orchestrator যেভাবে চিন্তা করবে

প্রতিটা candidate plan = একটা **chain** of decisions:

```text
PaperFamily → SheetSize(s) allowed for that family
        ↓
PieceSizeVariant (preset এর সব allowed sizes)
        ↓
CuttingChain  (splitter.ts — halvings + grids)
        ↓
PressTier     (pressTiers.ts — smallest-fits-first)
        ↓
PlateClass    (plateClasses.ts)
        ↓
LayoutUps     (combo nesting on chosen press sheet)
        ↓
Cost          (paper + plate + impression + cutting + wastage)
```

Orchestrator সব combinations enumerate করে, প্রতিটার **total cost + per-piece** হিসাব করে, top-N rank করে।

---

## কাজের ধাপ (8 stages)

### Stage 1 — Paper-family ↔ Sheet-size linking
`src/lib/advisor/paperFamily.ts`
- `paperCatalog.ts` ব্যবহার করে family-specific allowed sheets বের করা।
- Offset → 23×36, 25×37, 20×30, 25×35.5
- Sticker → 20×30 only
- Swedish Board → 28×44, 35×47 only
- Output: `getSheetsForPaper(paperKey): SheetSize[]`

### Stage 2 — Product presets with multi-size variants
`src/lib/advisor/productPresets.ts`
- Cash Memo: variants `[5.5×8.5, 4×7, 7.5×10]` + পছন্দের sheet hint per variant
- Visiting Card, Letterhead, Wedding Card, Sticker label, Box ইত্যাদি
- প্রতি variant এ: piece size + কোন paper-family সবচেয়ে natural

### Stage 3 — Cut-chain enumerator (existing `splitter.ts` reuse)
`src/lib/advisor/cutPlan.ts`
- ইনপুট: sheet (e.g. 23×36) + target piece (e.g. 5.5×8.5)
- Halving + grid উভয় চেষ্টা করে valid chains বের করে।
- প্রতি chain এ: intermediate cuts + final pieces-per-sheet + waste %.

### Stage 4 — Press-tier picker (existing `pressTiers.ts` reuse)
- Intermediate cut piece (e.g. 11.5×18) → smallest-fits-first tier (GTO / Demai / DC / Big)
- যদি না fits → এই chain discard।

### Stage 5 — Combo opportunity scanner (existing `engine.ts` reuse)
`src/lib/advisor/comboScan.ts`
- Inbox-এ compatible (same paper/sides) pending jobs থাকলে combo plan generate করে।
- Savings ≥ ৳50 হলে alternative হিসেবে যোগ করে।

### Stage 6 — Orchestrator (নতুন brain)
`src/lib/advisor/orchestrator.ts`
- প্রতিটা (variant × sheet × cutChain × tier) combo enumerate
- Cost = paper(sheets+wastage) + plates + impressions + cutting passes + finishing(skip per request)
- Rank by `totalCost`; tie-break by simpler chain (fewer cuts), then lower waste
- Return: `{ best: Plan, alternatives: Plan[] (top 3) }`

### Stage 7 — UI: AdvisorPage
`src/pages/Advisor.tsx` + components:
- `src/components/advisor/AdvisorInput.tsx` — preset + qty + paper/gsm + colors
- `src/components/advisor/PlanCard.tsx` — best plan with 4-stage timeline
- `src/components/advisor/CutChainDiagram.tsx` — reuse `CutDiagram` recursively (sheet → mid → final)
- `src/components/advisor/AlternativesList.tsx`
- `src/components/advisor/WhyThisDrawer.tsx` — explains each decision

### Stage 8 — Navigation & polish
- `Layout.tsx` nav: "Smart Advisor" link (primary highlight)
- `Home.tsx`: feature card pointing to `/advisor`
- `App.tsx`: route `/advisor`

---

## Technical details

**File map:**
```text
src/lib/advisor/
  paperFamily.ts        — family ↔ allowed sheets
  productPresets.ts     — multi-variant presets
  cutPlan.ts            — chain enumerator (wraps splitter)
  comboScan.ts          — calls engine.ts batch search
  orchestrator.ts       — main enumerate + rank
  types.ts              — AdvisorInput, CandidatePlan, Stage
src/components/advisor/
  AdvisorInput.tsx
  PlanCard.tsx
  CutChainDiagram.tsx
  AlternativesList.tsx
  WhyThisDrawer.tsx
src/pages/Advisor.tsx
```

**Reused modules (no changes):** `paperCatalog`, `pressTiers`, `plateClasses`, `rates`, `splitter`, `combo`, `plan/engine`.

**Cost model:** identical to `plan/engine.ts` so Advisor numbers stay consistent with existing Plan page; finishing skipped per user request.

**Ranking:**
1. `totalCost` ASC
2. `cutChain.length` ASC (simpler)
3. `wastePct` ASC

**Performance:** candidate space bounded — for each input: ≤4 variants × ≤4 sheets × ≤6 cut chains × 1 tier ≈ 96 candidates. Synchronous, instant.

---

## Acceptance criteria

1. Cash Memo 5000 qty, Offset 80gsm → best plan shows: 23×36 sheet → cut to 11.5×18 (4-up) → GTO → final 4×5.5×8.5 = 16 pcs/sheet → 313 sheets + wastage.
2. Auto-suggests **7.5×10 variant** when 20×30 sheet gives better yield than 5.5×8.5 on 23×36.
3. Sticker product → only shows 20×30 options.
4. Swedish Board product → only 28×44 / 35×47 options.
5. If pending inbox has compatible jobs → combo alternative appears with savings.
6. "Why this?" drawer explains each stage in Bangla + English one-liners.
7. All numbers match existing `plan/engine.ts` for single-job case (regression-safe).

---

## Out of scope (পরে)

- Finishing/binding cost (user বলেছে স্কিপ)
- PDF export
- Saving advisor plans to inbox (clone of existing Plan flow)
- Real-time editing of intermediate cuts (Phase 2)
