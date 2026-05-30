
# Phase 4 — Print-Ready Job Card

`ResultPreview` থেকে এক ধাপ এগিয়ে — প্রিন্ট/শেয়ার করার মতো পরিপাটি **Job Card** যেটা গ্রাহকের সামনে দেখানো যাবে, প্রেস ম্যানেজার সরাসরি ছাপাতে পারবে, এবং দোকানদার লাভ-সমেত দাম দিতে পারবে।

---

## নতুন তিনটা অংশ Job Card-এ যোগ হবে

### ১. Visual Cutting Diagram (SVG)
- Recommended scenario-এর sheet-এ একটা শিটের লেআউট আঁকা থাকবে — কোথায় কতটা ups বসছে, gripper edge, cut lines সহ
- যেহেতু Brain `Scenario` শুধু `ups` সংখ্যা দেয় (placement rect দেয় না), Phase 4-এ একটা ছোট helper `layoutSingleJob(scenario, job)` লিখব যেটা `calcCombo({ jobs: [job] })` চালিয়ে actual rects ফেরাবে — diagram তৈরি হবে সেই rects থেকে
- Component: `<JobLayoutDiagram sheet ups placements />` (Combo-এর existing `ComboDiagram` p
attern অনুসরণ করবে)
- Sheet-এর label, dimensions (mm + inches), "প্রতি শিটে ৪ পিস" annotation
- Cut lines (যদি `cutFromFull` হয়) — full 23×36 শিট কীভাবে cut হবে সেটাও মিনি-ডায়াগ্রামে

### ২. Editable Pricing Strip
নতুন বক্স: **"বিক্রি ও লাভ"**
- ৩টা editable input row (inline):
  - `costTotal` — recommended-এর মোট cost (read-only display)
  - `profitPct` — default `rates.margins.defaultProfitPct` থেকে আসবে, slider/number input দিয়ে adjust
  - `vatPct` — default `rates.margins.defaultVatPct`, optional
- নিচে computed:
  - `sellingTotal = cost × (1 + profit%) × (1 + vat%)`
  - `sellingPerPiece` (English digits, ৳ prefix, ` / piece` suffix per memory rule)
  - `profitAmount = sellingTotal - costTotal`
- "Round to nearest ৳10/100" toggle (Bangladesh real-world habit — দোকানদাররা ৳1.27/piece বলে না, ৳1.50 বলে)
- State per-job, persist in `pf.plan.pricing.<jobId>` localStorage (so refresh হলেও থাকে)

### ৩. Print + Share Actions
টপ-রাইটে toolbar:
- **🖨 ছাপান** — `window.print()`, dedicated `@media print` CSS hide করবে inbox/header/footer, শুধু Job Card দেখাবে
- **📋 কপি** — clean text summary clipboard-এ:
  ```
  Job: Acme Cash Memo (1000 pcs)
  Plan: Pre-cut 11.5×18 → small press
  Cost: ৳1,240  | Selling: ৳1,488 (20% profit)
  Per piece: ৳1.49
  Sheets: 63 × 80gsm Offset
  Plates: 1   Impressions: 250
  ```
- **💬 WhatsApp** — same summary, `https://wa.me/?text=...` (memory rule: ► symbol দিয়ে formatted, English digits, ৳ prefix)

---

## Job Card visual layout

```text
┌──────────────────────────────────────────────────┐
│ Acme Cash Memo                  [🖨] [📋] [💬]   │  ← header + actions
│ 1000 pcs · 140×216 mm · Offset 80gsm · 1/0       │
├──────────────────────────────────────────────────┤
│ ✓ সবচেয়ে সস্তা প্ল্যান                          │
│ Pre-cut 11.5×18 → small press                    │
│                                                  │
│ ┌─────────────────────┐  ┌─────────────────────┐│
│ │  [SVG layout: 1     │  │  Cost   ৳1,240      ││
│ │   sheet w/ 4 ups,   │  │  Profit  20% ▾      ││
│ │   gripper, labels]  │  │  VAT     0%         ││
│ │                     │  │  ─────────────────  ││
│ │  63 শিট × 4 ups     │  │  Sell   ৳1,488      ││
│ │                     │  │  /piece ৳1.49 / pc  ││
│ └─────────────────────┘  │  [Round to ৳10]     ││
│                          └─────────────────────┘│
├──────────────────────────────────────────────────┤
│ 📋 কী করতে হবে: [InstructionList from Phase 3]   │
├──────────────────────────────────────────────────┤
│ 💡 অন্য বিকল্প: [AlternativeRow list]            │
│ 🤝 Batch সুযোগ: [BatchOpportunityRow list]       │
└──────────────────────────────────────────────────┘
```

Phase 3-এর InstructionList, AlternativeRow, BatchOpportunityRow — সব reuse। শুধু উপরের অংশ (header + diagram + pricing) যোগ হবে এবং print CSS।

---

## Files

**Create:**
- `src/lib/plan/layout.ts` — `layoutSingleJob(scenario, job)` → returns `{ placements, sheetW, sheetH, gripper }` using a single-job `calcCombo` run
- `src/lib/plan/pricing.ts` — `usePricingOverride(jobId)` hook (localStorage `pf.plan.pricing.<id>`), `calcSelling(cost, profitPct, vatPct, round)` pure function
- `src/components/plan/JobLayoutDiagram.tsx` — SVG sheet preview (mini version of ComboDiagram, tuned for single job + cleaner labels)
- `src/components/plan/PricingStrip.tsx` — editable cost→selling box with profit %, VAT, round toggle
- `src/components/plan/JobCardActions.tsx` — print/copy/whatsapp button row + summary text builder

**Modify:**
- `src/components/plan/ResultPreview.tsx` — wrap recommended section in proper Job Card; mount diagram + pricing + actions
- `src/index.css` — add `@media print` block: hide `[data-no-print]`, show `[data-job-card]` full-width; hide expand chevron, inbox header, etc.
- `src/pages/Plan.tsx` — mark inbox header & QuickInput with `data-no-print`

**Reuse (no rewrite):**
- `calcCombo` from `@/lib/combo`
- `loadRates().margins`
- InstructionList, AlternativeRow, BatchOpportunityRow
- Brain Scenario types

---

## Pricing math (pure, deterministic)

```ts
function calcSelling(cost: number, profitPct: number, vatPct: number, round: 0 | 10 | 100) {
  const withProfit = cost * (1 + profitPct / 100);
  const withVat = withProfit * (1 + vatPct / 100);
  if (round === 0) return withVat;
  return Math.ceil(withVat / round) * round;  // always round UP (favors seller)
}
```

Per-piece display: `(selling / qty).toFixed(2)` with `৳` prefix and ` / piece` suffix per project memory.

---

## Diagram layout strategy

For the recommended scenario:
1. Resolve sheet from `scenario.sheet` (already includes `wMm`, `hMm`)
2. Call `calcCombo({ sheetW, sheetH, gripper: 10, jobs: [toComboJob(job)] })` to get `perJob[0].rects`
3. Render via standardized `<JobLayoutDiagram />` — max 480×280 px, scale to fit
4. If `scenario.rotated`, pre-rotate the comboJob's pieceW/H before calling
5. Show secondary "Pre-cut from 23×36" mini diagram if `cutFromFull` (just 4 colored rectangles inside the full sheet, no ups detail)

Performance: single `calcCombo` call per recommended scenario, memoized in `ResultPreview`.

---

## Print CSS (`@media print`)

```css
@media print {
  body * { visibility: hidden; }
  [data-job-card], [data-job-card] * { visibility: visible; }
  [data-job-card] { position: absolute; left: 0; top: 0; width: 100%; }
  [data-no-print] { display: none !important; }
}
```

Job Card root gets `data-job-card`; everything else in `/plan` gets `data-no-print`.

---

## Edge cases

1. **Diagram fails** (single-job combo can't fit) — show fallback "Layout preview unavailable" without crashing the card
2. **Profit 0%** — selling = cost, profit amount = ৳0, still valid
3. **Round + tiny per-piece** — round only applies to total; per-piece always computed from rounded total
4. **No recommended** — pricing/diagram hidden, only show "Cannot print" warning from Phase 3
5. **Print on mobile** — print CSS uses absolute positioning; tested at 360px+
6. **WhatsApp share** — escape `\n` as `%0A`, use `encodeURIComponent`
7. **Pricing persistence collision** — keyed by `jobId` (uuid), no collisions
8. **Rates change after card opened** — pricing strip re-reads default profit on mount only; user overrides win

---

## Acceptance criteria (Phase 4 done when)

1. Click inbox job → ResultPreview shows visual sheet diagram with correct ups count, gripper, and labels
2. Pricing strip shows cost, default profit % (from rates), computed selling total and per-piece (with ৳ prefix, ` / piece` suffix per memory)
3. Adjust profit % → selling updates immediately; override persists across page reload
4. "Round to ৳10" toggle works and only rounds total (not per-piece source)
5. 🖨 button opens print dialog showing ONLY the job card (no inbox/header/quick input)
6. 📋 copy button puts clean bilingual-friendly summary on clipboard
7. 💬 WhatsApp button opens `wa.me` URL with formatted summary using ► bullets, English digits, ৳ prefix
8. Existing Phase 3 sections (instruction, alternatives, batch) still work unchanged
9. No regression on `/brain`, `/tray`, `/calculator`, `/combo`, `/`
10. Mobile 360px: diagram + pricing stack vertically; actions toolbar wraps cleanly

Phase 5 (later) will add finishing cost calculation (lamination, spot UV, foil, binding, cash-memo book assembly) into the same Job Card. Approve পেলে শুরু করছি।
