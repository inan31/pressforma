
# Phase 3 — Smart Engine (Brain + Combo + Tray merge)

## লক্ষ্য

`/plan` এ ইনবক্সের যেকোনো একটা job ক্লিক করলে — system নিজে **৪টা কাজ একসাথে** চালিয়ে এক unified `PlanResult` ফেরাবে:

1. **Single-best** — Brain scenarios থেকে cheapest paper/sheet/cutting strategy
2. **Alternatives** — Brain-এর top 3 অন্য feasible scenarios (price diff সহ)
3. **Batch opportunities** — inbox-এ compatible jobs আছে কিনা; combo cost vs separate cost compare করে savings
4. **Cutting instruction** — সেই গ্রাফিক designer-style step-by-step ("23×36 অফসেট ৬৩ শিট কিনুন, ৪ টুকরা করুন, ১ plate, ২৫০ impression")

Result UI পরিপূর্ণ Job Card আকারে Phase 4-এ আসবে। Phase 3-এ ইনবক্সে job click → inline preview panel খুলে এই ৪টা output দেখাবে (test যোগ্য, কিন্তু polished card না)।

---

## Engine architecture

```text
PlanJob ──┐
          │   ┌─ runBrainPath()    → Scenario[]  (full + cuts + W&T)
inbox  ───┼──▶│─ pickCheapest()    → recommended + alternatives[]
          │   ├─ findBatchPartners() → compatible PlanJob[]
          │   ├─ runComboPath()    → ComboResult for each candidate batch
rates ────┘   └─ buildInstruction() → numbered Bn/En steps
                                                  ▼
                                            PlanResult
```

সব existing engines (`generateScenarios`, `calcCombo`, `findBatchMatches`, `buildAlternatives`) **reuse** — কোনো logic duplicate হবে না, শুধু adapter layer।

---

## Type contracts (`src/lib/plan/engine.ts`)

```ts
export type InstructionStep = {
  kind: "buy" | "cut" | "plate" | "print" | "finish" | "note";
  bn: string;
  en: string;
  costDelta?: number;  // contribution to total (optional)
};

export type Recommendation = {
  scenarioId: string;          // Brain Scenario.id
  title: string;               // e.g. "Pre-cut 11.5×18 → small press"
  strategy: string;            // human reason
  totalCost: number;
  perPiece: number;
  fullSheetsNeeded: number;
  plates: number;
  ups: number;
  sheetLabel: string;
  instruction: InstructionStep[];
};

export type AlternativeOption = {
  scenarioId: string;
  title: string;
  totalCost: number;
  diffFromBest: number;        // positive = more expensive
  oneLinerBn: string;
  oneLinerEn: string;
};

export type BatchOpportunity = {
  partnerJobIds: string[];
  partnerNames: string[];
  /** Cost if every job were printed separately on its own cheapest scenario. */
  separateTotal: number;
  /** Cost if combined onto a single sheet via calcCombo. */
  comboTotal: number;
  savings: number;             // separateTotal - comboTotal
  comboSheets: number;
  warnings: string[];          // from ComboResult.warnings
};

export type PlanResult = {
  job: PlanJob;
  recommended: Recommendation;
  alternatives: AlternativeOption[];      // top 3, excluding recommended
  batchOpportunities: BatchOpportunity[]; // sorted by savings desc, top 3
  warnings: string[];
};

export function planJob(job: PlanJob, inbox: PlanJob[], rates: Rates): PlanResult;
```

### Internal helpers

- `toBrainJob(job: PlanJob): BrainJob` — strip finishing, pass through
- `toComboJob(job: PlanJob, color: string): ComboJob` — assign distinct chart colors
- `findCompatiblePartners(job, inbox)` — same `paper` + same `sides`; bonus weight if `colors` matches
- `pickBatchSet(job, partners, sheet)` — try combinations of 2–4 jobs that `calcCombo` accepts (start with all compatible, drop unfit ones, then try smaller subsets)
- `buildInstruction(scenario, job)` — produce numbered Bangla/English steps:
  - **buy**: "23×36 অফসেট ৬৩ শিট কিনুন (৳1,134)"
  - **cut**: "প্রতি শিট ৪ টুকরা (11.5×18) করুন"
  - **plate**: "১ রং × ১ = ১ plate তৈরি করুন (৳150)"
  - **print**: "ছোট প্রেসে ২৫০ impression চালান (৳100)"
  - **finish**: cash-memo book stitching ইত্যাদি (Phase 5 placeholder, এখন শুধু text)

---

## Compatibility rules (batch detection)

A partner `P` is compatible with current job `J` when:
1. `P.paper === J.paper`
2. `P.sides === J.sides`
3. `P.bleed === J.bleed` (or within 1mm tolerance)

Optional bonus signals (used only for ranking, not gating):
- `P.colors === J.colors` → can share plates → big savings
- Both fit on the same default sheet (23×36) → combo feasibility likely

**Batch search strategy** (bounded — keep fast):
- Step 1: take top 6 compatible partners (most overlap)
- Step 2: generate up to 7 candidate subsets — `{J+P1}, {J+P1+P2}, {J+P1+P2+P3}, {J+P2}, {J+P3}, {J+all-same-colors}, {J+all}`
- Step 3: run `calcCombo` on each on the 23×36 sheet
- Step 4: keep ones where `unfitted.length === 0`
- Step 5: compute `separateTotal` = sum of each job's individual cheapest Brain scenario; `comboTotal` = combo cost using same `priceCost` formula (plates shared, paper shared, impressions still per-sheet)
- Step 6: sort by savings desc, return top 3 with savings ≥ ৳50

This avoids combinatorial explosion (max ~7 combo runs per planJob call), stays under 50ms typically.

---

## Cost calculation for combo

For batch combo cost, reuse Brain's `priceCost` shape but compute:
- `plates` = max colors across batched jobs × (1 or 2 depending on sides) — if all share same colors, ONE plate set covers all
- `sheetsToRun` = `ComboResult.totalSheets`
- `paperCost` = sheets × paperRate
- `impressionCost` = sheets × (sides ? 2 : 1) / 1000 × impression rate (big press, since combo is on full sheet)
- `cuttingCost` = optional sheet-cut after print (use `rates.cutting` per 100 sheets)

Wrap in a small helper `costCombo(comboResult, sharedPlates, sides, rates)`.

---

## UI: result preview panel (`src/components/plan/ResultPreview.tsx`)

Phase 3 deliverable — a minimal, testable preview (Job Card polish comes in Phase 4):

```text
┌─────────────────────────────────────────────┐
│  🧾 Acme Cash Memo — 1000 পিস               │
│                                             │
│  ✓ সবচেয়ে সস্তা                            │
│    Pre-cut 11.5×18 → small press            │
│    মোট: ৳1,240  (per pc: ৳1.24)             │
│                                             │
│  📋 কী করতে হবে:                            │
│    1. 23×36 অফসেট ৬৩ শিট কিনুন             │
│    2. প্রতি শিট ৪ টুকরা করুন                │
│    3. ১ plate, ছোট প্রেসে ২৫০ impression    │
│                                             │
│  💡 অন্য বিকল্প:                            │
│    • Full sheet 23×36       +৳180           │
│    • Quarter 9×11.5         +৳95            │
│                                             │
│  🤝 Batch সুযোগ:                            │
│    • "Visiting Card" এর সাথে    ৳320 সাশ্রয় │
└─────────────────────────────────────────────┘
```

### Integration on `/plan`

- Inbox row → click → expands inline below the row (accordion) with `<ResultPreview job={job} />`
- One job expanded at a time (other rows collapse)
- Recompute via `useMemo` keyed on `(job, inbox, rates)`
- Empty / not-feasible states with friendly message

---

## Files

**Create:**
- `src/lib/plan/engine.ts` — main `planJob()` + helpers + types
- `src/lib/plan/instruction.ts` — `buildInstruction(scenario, job)` bilingual step builder
- `src/lib/plan/costCombo.ts` — combo cost helper using Brain rate model
- `src/components/plan/ResultPreview.tsx` — main result panel (basic Phase 3 version)
- `src/components/plan/InstructionList.tsx` — numbered Bn/En steps with cost chips
- `src/components/plan/AlternativeRow.tsx` — single alternative line item
- `src/components/plan/BatchOpportunityRow.tsx` — single batch suggestion line

**Modify:**
- `src/pages/Plan.tsx` — make inbox rows expandable, mount `<ResultPreview />` on expand

**Reuse (no rewrite):**
- `generateScenarios`, `findCheapest`, `calcCombo`, `loadRates`, `SHEETS`, `PAPER_LABEL`

---

## Deep-thinking edge cases

1. **Job doesn't fit anywhere** — `recommended = null` path; ResultPreview shows "এই সাইজ কোনো কাগজে fit করে না — আকার কমান বা bleed কমান"। Use existing `buildAlternatives` for shrink suggestion.
2. **Inbox has 1 job only** — `batchOpportunities = []`, hide batch section cleanly.
3. **Identical-name partners** — dedupe by `id`, not name. Multiple "Cash Memo" entries valid.
4. **W&T scenario in alternatives** — only if `sides === "both"`, already handled in `generateScenarios`.
5. **Performance** — engine is pure & memoizable; for inbox of 20 jobs only the expanded one runs; combo search bounded to 7 calls; total well under 100ms.
6. **Stale results** — `useMemo` deps `[job.id, inbox.length, JSON.stringify(rates)]` (rates rarely change; cheap stringify acceptable).
7. **i18n** — `InstructionStep` carries both `bn` and `en`; UI picks based on `useI18n().lang`.
8. **Cost transparency** — every instruction step shows its cost contribution; users see WHERE money goes (paper most, plates next, etc.).
9. **No new dependencies** — pure TypeScript on top of existing engines.

---

## Acceptance criteria (Phase 3 done when)

1. `planJob()` returns a valid `PlanResult` for every preset's default job without throwing
2. Recommended scenario matches Brain's `findCheapest()` for the same job
3. Alternatives list 3 different scenarios, each with positive `diffFromBest`
4. Batch opportunities appear when inbox has 2+ compatible jobs (same paper+sides), with positive savings; section hidden otherwise
5. Instruction list shows ≥3 numbered steps in both Bn and En, with cost chips
6. Clicking an inbox row on `/plan` expands the preview inline; clicking again or another row collapses
7. Job that can't fit shows friendly fallback (no crash)
8. No regression on `/brain`, `/tray`, `/calculator`, `/combo`

Phase 4 will turn this preview into a print-ready Job Card with visual cutting diagram and editable selling price/profit. Approve পেলে শুরু করছি।
