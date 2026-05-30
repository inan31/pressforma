
# Phase 5 — Finishing Cost Calculator

Phase 2-এ user finishing options (lamination, spot UV, foil, binding) সিলেক্ট করতে পারে, কিন্তু এতদিন ওগুলো শুধু instruction-এ text হিসেবে আসত — **cost-এ যোগ হত না**। Phase 5-এ পুরো finishing pipeline real cost-এ রূপান্তর হবে এবং recommended total + per-piece + selling price-এ স্বয়ংক্রিয়ভাবে রিফ্লেক্ট হবে।

---

## কী যোগ হবে

### ১. Finishing cost engine (`src/lib/plan/finishing.ts`)

Pure function — Brain rates + job-এর finishing object + scenario-এর sheet count নিয়ে itemized cost ফেরাবে:

```ts
calcFinishingCost(args: {
  finishing: Finishing;
  qty: number;
  sheetsToRun: number;   // recommended.fullSheetsNeeded
  rates: Rates;
}): FinishingCost

type FinishingLine = {
  kind: "lamination" | "spotUV" | "foil" | "binding" | "packaging" | "carrying";
  bn: string;
  en: string;
  cost: number;
};

type FinishingCost = {
  total: number;
  lines: FinishingLine[];
};
```

### ২. Pricing formulas (Bangladesh-realistic defaults)

| Item              | Formula                                                                 |
|-------------------|-------------------------------------------------------------------------|
| Matte lamination  | `sheets × rates.finishing.laminationMatte` (default ৳2.0/sheet)          |
| Gloss lamination  | `sheets × rates.finishing.laminationGloss` (default ৳1.5/sheet)          |
| Spot UV           | `rates.finishing.spotUvSetup + sheets × rates.finishing.spotUv`         |
| Foil              | `rates.finishing.foilSetup + sheets × rates.finishing.foil`              |
| Stitched          | flat `bindingRates.stitched` (default ৳200)                              |
| Perfect           | books × `bindingRates.perfect` (default ৳12/book)                        |
| Spiral            | books × `bindingRates.spiral` (default ৳15/book)                         |
| Cash-memo book    | books × `bindingRates.cashmemoBook` (default ৳5/book)                    |
| Packaging         | `ceil(qty/100) × rates.finishing.packagingPer100` (always added)         |
| Carrying          | flat `rates.finishing.carrying` (always added; ৳300)                     |

Where `books = ceil(qty / max(1, finishing.perBook ?? 50))`.

### ৩. New binding rates in `rates.ts`

Add `bindingRates: { stitched, perfect, spiral, cashmemoBook }` to the `FinishingRates` type with the defaults above. `loadRates()` merging logic already handles missing keys → existing user localStorage stays backward-compatible.

### ৪. Engine integration (`src/lib/plan/engine.ts`)

After cheapest scenario is picked:
- Compute `finishingCost = calcFinishingCost({ finishing: job.finishing, qty, sheetsToRun: cheapest.fullSheetsNeeded, rates })`
- Augment `Recommendation`:
  - `totalCost += finishingCost.total`
  - `perPiece = totalCost / qty`
  - Add a new `finishing: FinishingCost` field on `Recommendation`
- Instruction list gets new step entries appended from `finishingCost.lines` (replaces the current static "finish" placeholder)
- Alternatives — `diffFromBest` stays correct because finishing cost is same across scenarios that share the same sheet count? **No** — sheet count differs per scenario. So apply finishing to EACH alternative's cost too: `alt.totalCost = scenario.cost.total + calcFinishingCost(...).total`. Done in the same loop.
- Batch combo cost is unchanged: finishing is per-job, not shared in batch (combo only shares plate/paper/impressions). Separate vs combo savings comparison still apples-to-apples since both sides include their own finishing.

### ৫. UI integration (`ResultPreview.tsx`)

New collapsible "ফিনিশিং খরচ" panel between the Recommended banner and the Diagram/Pricing grid, ONLY rendered when `recommended.finishing.lines.length > 0`:

```text
┌──────────────────────────────────────────┐
│ 🎨 ফিনিশিং খরচ                  ৳420    │
│   • ম্যাট লেমিনেশন (63 শিট)     ৳126    │
│   • স্পট UV (setup + 63 শিট)    ৳1,658   │
│   • প্যাকেজিং (10 × 100)         ৳300    │
│   • ক্যারিয়িং                    ৳300    │
└──────────────────────────────────────────┘
```

InstructionList automatically picks up finishing steps (already supports `kind: "finish"` icon).

### ৬. Files

**Create:**
- `src/lib/plan/finishing.ts` — pure cost calculator + types

**Modify:**
- `src/lib/brain/rates.ts` — add `bindingRates` to FinishingRates, defaults, merge in `loadRates`
- `src/lib/plan/engine.ts` — apply finishing to recommended + alternatives, expose on Recommendation
- `src/lib/plan/instruction.ts` — drop the static finishing placeholder; append from `FinishingCost.lines` instead
- `src/components/plan/ResultPreview.tsx` — render new finishing breakdown panel
- `src/components/plan/JobCardActions.tsx` — include "Finishing: ৳X" line in copy/WhatsApp summary

**Reuse:** Brain rates, PricingStrip (picks up new total automatically), all Phase 3/4 components untouched.

---

## Edge cases

1. **No finishing chosen** — `lines = []`, panel hidden, packaging/carrying still added? → Decision: packaging & carrying are **operational defaults** always applied (matches Bangladesh real shop behavior). Add a `skipOperational` flag to `calcFinishingCost` for testing if needed.
2. **Cash-memo book with qty=1** — books = 1, charged once.
3. **Binding without perBook** — default to 50 (already in FinishingFields).
4. **Spot UV + Foil setup costs** — these are flat one-time fees; with low qty they dominate per-piece (e.g. 100 cards + foil setup ৳2000 = ৳20/pc just for foil setup). That's correct & user-educational; surfaced clearly in breakdown.
5. **Sheet count uses `fullSheetsNeeded`** (includes wastage) — finishing operators charge per actual sheet handled, including makeready. Realistic.
6. **Backward compat** — old localStorage rates without `bindingRates` → loadRates merges defaults; no migration script needed.
7. **Per-piece display** — already governed by memory rule (`৳X.XX / piece`). Just stays correct via existing PricingStrip math.

---

## Acceptance criteria

1. Cash Memo preset (binding=cashmemo-book, perBook=50, qty=1000) → finishing breakdown shows `20 books × ৳5 = ৳100` plus packaging + carrying, and totals fold into recommended cost.
2. Visiting Card preset (no finishing) → still shows packaging + carrying lines and adds them to total.
3. Adding Matte lamination via "বিস্তারিত" → instantly increases recommended total by `sheets × ৳2` and per-piece updates.
4. Spot UV + Foil together → setup fees + per-sheet costs both shown as separate lines.
5. Alternatives' `diffFromBest` recomputed correctly with finishing applied to each.
6. WhatsApp/copy summary includes a `► Finishing: ৳X` line when total > 0.
7. Old jobs in localStorage (saved before Phase 5) still load without crash; finishing defaults to `{ binding: "none", lamination: "none", spotUV: false, foil: false }`.
8. No regression on `/brain`, `/tray`, `/calculator`, `/combo`.

Phase 6 will add a **multi-job mini-quote** (select 2+ inbox jobs → single combined quotation PDF + WhatsApp). Approve পেলে Phase 5 শুরু করছি।
