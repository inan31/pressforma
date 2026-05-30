# Press Brain — Solution360 Parity Upgrade

Solution360 calculator er shob useful feature tomar `/brain` e tene anbo, kintu kono hardcoded paper/plate/print rate nai — sob Settings e editable. Tin ta change ek sathe.

---

## 1. Settings expand (`/settings`)

`src/lib/brain/rates.ts` e notun rate group add:

```text
finishing:
  laminationGloss   (per sheet)
  laminationMatte   (per sheet)
  uvFull            (per sheet)
  spotUv            (per sheet + setup)
  foil              (per sheet + setup)
  dieCut            (per sheet + setup)
  normalCutting     (per 100 sheets)  -- already ache
  packaging         (per 100 pieces)
  carrying          (flat per job)
margins:
  defaultProfitPct  (e.g. 20)
  defaultVatPct     (e.g. 0)
```

Default values `src/lib/cost/index.ts` er `FINISHING_DEFAULTS` theke port korbo (already tested values). `/settings` page e notun "Finishing & Margins" section — sob editable, localStorage e save, Reset button kaaj korbe.

---

## 2. Brain page e "4-Size Snapshot Table" view

Solution360 er strongest UX — ek row e Small(D) / Quarter(D) / Half(D) / Full(DD) er total side-by-side.

`src/components/ScenarioTable.tsx` er upore notun component `SnapshotTable.tsx`:

```text
                     | Small(D) | Quarter(D) | Half(D) | Full(DD)
---------------------|----------|------------|---------|----------
Ups / sheet          |    8     |    16      |   32    |   64
Sheets needed        |   625    |   313      |  157    |   79
Paper                |   ৳...   |   ...      |  ...    |   ...
Plate                |          |            |         |
Printing             |          |            |         |
Cutting              |          |            |         |
---------------------|----------|------------|---------|----------
TOTAL                |          |            |         |
Per piece            |          |            |         |
```

Cheapest column highlight (green border + ⭐ badge). Existing `generateScenarios` theke 4-ta canonical scenario (A=Full DD, G=Half cross, D=Half, F=Quarter) map kore banabo — notun engine na, view layer add.

Brain page e tabs: **[Snapshot]** | **[All Scenarios]** | **[Batching]** — default Snapshot.

---

## 3. "Full Quotation Mode" — Brain er niche

Snapshot/Scenario er **cheapest column er upor** automatic apply hobe. Toggle: "Full quotation dekhao"।

Notun component `QuotationBreakdown.tsx`:

```text
#  Item              Qty      Rate      Amount
01 Paper             ...      ...       ...
02 Plate (CTP)       ...      ...       ...
03 Printing          ...      ...       ...
04 Lamination        [✓]      ...       ...     (checkbox toggles)
05 UV                [ ]      ...       0
06 Spot UV           [ ]      ...       0
07 Foil              [ ]      ...       0
08 Normal Cutting    ...      ...       ...
09 Die-Cutting       [ ]      ...       0
10 Packaging         ...      ...       ...
11 Carrying          flat     ...       ...
12 Others            [free input row]
------------------------------------------------
   Sub Total                            ...
   Profit %         [20]                ...
   VAT %            [0]                 ...
------------------------------------------------
   TOTAL                                ৳ ...
   @ Per piece                          ৳ ...
```

- Finishing toggle korle live recalc
- Profit% / VAT% inline editable (default Settings theke)
- Others row free-text + amount
- "WhatsApp e pathao" button — existing `+8801349241386` link e formatted breakdown

---

## Technical details

**New files:**
- `src/lib/brain/quotation.ts` — `buildQuotation(scenario, rates, toggles)` returns `QuotationLine[] + totals`
- `src/components/SnapshotTable.tsx` — 4-size compare view
- `src/components/QuotationBreakdown.tsx` — full line-item editor

**Edited files:**
- `src/lib/brain/rates.ts` — extend `Rates` type with `finishing` + `margins` blocks, defaults, load/save merge
- `src/pages/Settings.tsx` — add "Finishing & Margins" form section
- `src/pages/Brain.tsx` — add Tabs (Snapshot / Scenarios / Batch), mount `QuotationBreakdown` under selected scenario
- `src/lib/i18n.tsx` — Bangla + English strings for new labels

**No breaking changes:** existing `Cost.tsx`, `Wastage.tsx`, scenario engine sob ottuk thakbe. Shudhu Brain page e notun layer.

**Out of scope (eikhane korbo na):**
- Hardcoded rate ana (tomar instruction)
- PDF export (later phase)
- Sheet visual layout SVG (later)

---

Approve korle implement shuru korbo.