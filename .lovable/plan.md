# Unified Settings = Single Source of Truth (SSoT) + Advisor multi-sheet fix

## সমস্যা ২টা

**1. Advisor শুধু 23×36 দেখাচ্ছে — 20×30 / 25×37 try করছে না।**
- কারণ ১: `rates.paper[paperKey]` একটাই দাম রাখে (label বলে "per 23×36 sheet")। 20×30 শীটও same দাম ধরে cost করছে — তাই ছোট শীটের asol সস্তা rate কখনো বের হয় না।
- কারণ ২: Orchestrator candidates compute করে কিন্তু "best + top 3" দেখায়, তিনটাই 23×36-এর variant হয়ে যাচ্ছে। 20×30-র candidate থাকলেও de-dup-এ চাপা পড়ে।

**2. Pricing fragmented।** `rates.paper` (PaperKey→price), `customPaperCatalog` (family→sizes/gsm, no price), `customTiers` (plate+print), `customMachines`, `customSheets` — চারটা আলাদা list, কোথাও price-per-size নেই। Advisor/Brain/Combo/Plan সবাই different shape consume করে।

---

## সমাধান: এক সেটিং থেকে সব

### A) `customPaperCatalog` কে SSoT বানাও

প্রতিটা paper family-এর প্রতিটা size + প্রতিটা GSM-এর জন্য price field যোগ:

```ts
// paperCatalog.ts
export type PaperSize = {
  wIn: number; hIn: number;
  label?: string;       // "DD", "DC"
  // NEW: per-GSM price for this size. Key = gsm number, value = ৳/sheet
  prices: Record<number, number>;
};
```

ফলাফল: Offset family-এর row-এ ৪টা size × ৭টা GSM = price matrix সরাসরি Settings-এ edit করা যাবে।

### B) Legacy `rates.paper[PaperKey]` deprecate

PaperKey ("offset-80", "art-card-230") এখনো UI selector হিসেবে থাকবে কিন্তু price এখন আসবে:
```
price = customPaperCatalog[family].sizes[size].prices[gsm]
```
fallback: পুরনো `rates.paper[key]` (migration safety)।

### C) Advisor flow re-wire

`AdvisorInput` এ:
- `paperFamilyId` (offset / art-card / sticker / swedish-board…) — dropdown source = `customPaperCatalog`
- `gsm` (selected family-র gsm[] থেকে)

Orchestrator:
```
sheets = catalog[family].sizes        // ALL sizes (20×30, 23×36, 25×37…)
for each sheet in sheets:
  paperCost = fullSheetsBought × sheet.prices[gsm]
  ...enumerate cut chains × tiers
```

### D) Alternatives diversification

De-dup key বদলাও যেন প্রতিটা `fullSheet` থেকে অন্তত একটা best candidate দেখা যায়:
```
key = `${variant}|${fullSheetLabel}|${tier}`
```
"Best plan" + প্রতিটা ভিন্ন full-sheet-এর top candidate (top-3 cap)। ফলে 23×36 best হলেও 20×30 ও 25×37-এর comparison card user দেখবে।

### E) সব segment SSoT-এ migrate

| Module | বর্তমান | পরিবর্তন |
|---|---|---|
| `Brain` (Calculator) | `rates.paper[key]` flat | helper `getPaperPrice(family, size, gsm)` |
| `Combo` | একই flat rate | একই helper |
| `Plan/engine` | একই | একই helper |
| `PressTray` | `customSheets` (আলাদা list) | derived from `customPaperCatalog.sizes` |
| Plate cost | `rates.plate.small/med/large` + `customTiers.platePrice` দুই জায়গায় | শুধু `customTiers.platePrice` রাখো |

### F) Settings UI update

`customPaperCatalog` section-এ প্রতিটা family expand করলে একটা grid:
```
Size ↓ / GSM →   55   70   80   100  120  150
23×36 (DD)      [_]  [_]  [18] [_]  [_]  [_]
20×30 (DC)      [_]  [_]  [14] [_]  [_]  [_]
25×37           [_]  [_]  [22] [_]  [_]  [_]
```
সব cell editable, খালি = "এই size+gsm available না"।

পুরনো "Paper rates per 23×36" section + duplicate "Calculator Sheets" section সরাও — সব একটা জায়গায়।

---

## ফাইল cover

**Edit:**
- `src/lib/brain/paperCatalog.ts` — `PaperSize.prices` যোগ, default prices populate
- `src/lib/brain/rates.ts` — migration: old `rates.paper[key]` → new catalog prices; `getPaperPrice()` helper export
- `src/lib/advisor/types.ts` — input shape: `paperFamilyId` + `gsm`
- `src/lib/advisor/paperFamily.ts` — sheets + price lookup
- `src/lib/advisor/orchestrator.ts` — use per-size price; diversify de-dup key
- `src/components/advisor/AdvisorInputForm.tsx` — family + gsm dropdown
- `src/pages/Settings.tsx` — new grid editor, remove duplicate sections
- `src/lib/brain/quotation.ts`, `src/lib/plan/engine.ts`, `src/lib/combo/*` — switch to `getPaperPrice()`

**Acceptance:**
- Cash Memo 7.5×10″ / 1000 / 80gsm Offset → Advisor result-এ ৩টা card দেখাবে: 23×36 (best), 20×30, 25×37 — actual per-size price দিয়ে cost।
- Settings-এ Offset → 80gsm → 20×30 দাম change করলে Advisor / Brain / Combo / Plan সবগুলো instantly new dam ব্যবহার করবে।
- কোনো জায়গায় hard-coded "23×36 only" reference থাকবে না।

**Scope out:** Sticker/Swedish-board family-এর extra constraint কিছু change হবে না; UI restyle হবে না; নতুন route নাই।
