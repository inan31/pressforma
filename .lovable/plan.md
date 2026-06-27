# বই/ম্যাগাজিন প্রিন্টিং কস্টিং — Knowledge + Phased Plan

ভাই, তোমার দেওয়া সব knowledge consolidate করে নিচে real-press logic আর implementation phases দিলাম। Manual-add ঝামেলা আপাতত off — পুরো focus **Forma (বই/ম্যাগাজিন)** section এ।

---

## Part A — Bangladesh Press Costing Logic (আমার বোঝা)

### A1. Machine → A4 imposition map (confirmed)

| Machine | Sheet size (in) | A4 per side | A4 F+B per sheet |
|---|---|---|---|
| Double Demy | 23 × 36 | 8 | **16** |
| Demy | 18 × 23 | 4 | **8** |
| GTO | 11.5 × 18 | 2 | **4** |

(তোমার "double demy এ 8" বলাটা এক পিঠের হিসাব ধরছি — F+B মিলে 16।)

### A2. ফর্মা = বই হিসাবের আত্মা

```
ফর্মা সংখ্যা = মোট পেজ ÷ (F+B pages per sheet at that machine)
```

উদাহরণ — 160 পেজ A4 বই:
- Double Demy (16 pg/sheet) → **10 ফর্মা**
- Demy (8 pg/sheet) → **20 ফর্মা**
- GTO (4 pg/sheet) → **40 ফর্মা**

### A3. শিট = ফর্মা × কপি (+ wastage)

200 বই, 160 পেজ, Demy:
- Base = 20 × 200 = **4,000 শিট**
- 5% run wastage = 4,200
- + makeready (per forma ~25 sheet × 20 = 500) ≈ **4,700 শিট ≈ 9.5 রিম**

### A4. **1000-impression minimum** (এটাই tricky core)

বাস্তব press এ প্রতি ফর্মা একবার মেশিনে wash/setup হয় → setup খরচ uniform। তাই press এর rule:

> **প্রতি ফর্মার impression charge ন্যূনতম 1000 শিটের রেটে।**
> 200 কপি ছাপাও বা 1000 কপি — per-forma run charge same।

এর ফল:
- **প্লেট খরচ** = forma × 8 plate (4F+4B) × plate rate → constant
- **Impression** = forma × max(কপি, 1000) × per-sheet rate
- **কাগজ** = forma × actual কপি (+wastage) × paper rate → এটা actual ই থাকে, minimum apply হয় না (কাগজ যত কিনবে ততই)

### A5. Customer "সর্বনিম্ন কত বই?" — Press-owner answer

দুটো জিনিস customer কে দেখাতে হবে:

1. **Technical minimum:** 1 কপিও ছাপানো যায়।
2. **Economic minimum:** 1000 কপির নিচে per-copy খরচ লাফিয়ে বাড়ে কারণ plate+impression fixed।

```
per-copy cost vs qty (160 pg Demy বই, একই plate+run খরচ):
qty 100  → ৳XXX (অনেক বেশি)
qty 500  → ৳YY
qty 1000 → ৳Z  ← sweet spot, এর পরে drop slow
qty 2000 → ৳Z*0.85
```

UI তে customer কে **"আপনার budget এ economic minimum = 1000 কপি"** suggest করব, কিন্তু যেকোনো qty calculate করতে দিব warning সহ।

### A6. পুরো cost formula (inner pages only — cover/binding আলাদা phase)

```
formaCount  = ceil(pages / pgPerSheetFB[machine])
plateCount  = formaCount × 8                     // 4 front + 4 back
plateCost   = plateCount × plateRate[machine]

actualSheets = ceil(formaCount × qty × (1+wastagePct)) + (formaCount × makereadyPerForma)
paperCost    = actualSheets × paperPricePerSheet(paper, sheetW, sheetH)

billedRunPerForma = max(qty, 1000)
totalImpressions  = formaCount × billedRunPerForma × 2   // F+B = 2 passes
impressionCost    = (totalImpressions / 1000) × per1000Rate[machine]

cuttingCost   = ceil(actualSheets/100 + 2) × cuttingPerCut
carrying      = flat
subtotal      = paper + plate + impression + cutting + carrying
profit        = subtotal × profitPct
vat           = (subtotal + profit) × vatPct
grand         = subtotal + profit + vat
perCopy       = grand / qty
```

### A7. Machine auto-pick logic (press-owner brain)

```
যদি qty ≥ 2000  → Double Demy (least forma, fastest)
যদি 500–2000    → Demy (balanced)
যদি < 500       → GTO (cheap setup, কম কপির জন্য economic)
```
User override থাকবে dropdown এ।

---

## Part B — Phased Implementation Plan

প্রতি phase শেষে preview করে check, পরের phase শুরু।

### Phase 1 — Knowledge encoding in code (Foundation)
- `src/lib/forma/pressLogic.ts` — নতুন pure file:
  - `MACHINE_IMPOSITION` constant (3 machine × A4/A5/Letter pages per side+F+B)
  - `calcForma(pages, machine)` → forma count
  - `calcSheets(forma, qty, wastagePct, makereadyPerForma)` → actual sheets
  - `calcBilledImpressions(forma, qty, sides=2)` → max(qty,1000) logic
  - `pickMachineForQty(qty)` → suggested machine
- Unit tests দিয়ে তোমার 160pg/200qty example exactly match করানো।

### Phase 2 — Forma page real-press rewrite
- `src/pages/Forma.tsx` UI restructure:
  - **Inputs block:** pages, qty, page-size (A4/A5/A3/Letter/custom), paper select, machine (auto/manual)
  - **Live "ফর্মা breakdown" card:** কোন মেশিনে কত ফর্মা, কত শিট, কত প্লেট — 3 মেশিনের comparison side-by-side
  - **Economic minimum hint:** qty < 1000 হলে warning + "1000 দিলে per-copy ৳XX হত" suggestion
- `src/components/forma/FormaCostPanel.tsx` rewrite — Part A.6 formula, 1000-impression minimum সহ।

### Phase 3 — Multi-qty comparison table
- একই বই → 200 / 500 / 1000 / 2000 / 5000 কপির per-copy cost auto table
- Customer কে দেখানোর জন্য "কত কপি নিলে কত সস্তা" visualization (small bar chart)।

### Phase 4 — Cover + Binding + Lamination layer (তোমার next training topic)
- Cover paper, cover plate (4/0 or 4/4), cover lamination (matte/gloss per sqft)
- Binding rate per copy: perfect / saddle / hardcover (existing `BINDING_RATE_PER_COPY` refine)
- পুরো বই grand-total = inner + cover + binding + lamination + finishing

### Phase 5 — Settings v2 integration
- Hard-coded sample rates → `useSettingsV2()` থেকে read (paper, machine, plate, impression, misc)
- তোমার Settings page এ "Impression Minimum Sheets" নতুন field (default 1000)।

### Phase 6 — Quotation export
- Forma page থেকে "Save as Quotation" → existing quotation system এ structured book line items push।

---

## Technical Notes

- কোনো existing manual-add code এখন touch করব না।
- `src/lib/spine/cost.ts` already partially এই kind of math করে — Phase 1 এ ওটার সাথে duplicate না করে refactor/extend করব।
- Tests: `src/lib/forma/__tests__/pressLogic.test.ts` — তোমার দেওয়া real cases (160pg×200, 160pg×1000) verify।

---

ভাই, এই plan টা approve করলে **Phase 1 + Phase 2** দিয়ে শুরু করব (knowledge encode + Forma page real-press rewrite)। তারপর তুমি check করে next training (cover/binding/lamination) দিলে Phase 4 যাব। ঠিক আছে?
