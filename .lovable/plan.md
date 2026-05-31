# Phase 7B — Tier Compare Strip + Settings Editor

## লক্ষ্য
Phase 7A-তে engine ready হয়ে গেছে। এবার ভাই যেটা চাইছিলেন — "GTO ৪৩০, Demai ৫২০, ৯০ টাকা loss — তাই GTO" — সেই decision math চোখের সামনে এনে দেখানো, এবং user যেন নিজের প্রেসের actual tier-rate Settings থেকে edit করতে পারে।

## কী বানাব

### 1. `<TierCompareStrip>` (নতুন — `src/components/plan/TierCompareStrip.tsx`)
Recommended banner-এর ঠিক নিচে দেখাবে — ৪টা tier row, ছোট থেকে বড় sorted:

```text
কোন machine-এ ছাপালে কত খরচ?
─────────────────────────────────────────
✓ GTO          ৳430   [BEST]
  Demai        ৳520   +৳90 বেশি — অপ্রয়োজনীয় বড় machine
  DC           ৳700   +৳270 বেশি
  Double Demai ৳980   +৳550 বেশি
─────────────────────────────────────────
ছোট machine-এই কাজটা fit হচ্ছে — বড় plate নিলে শুধু খরচ বাড়বে।
```

Infeasible tier হলে (size fit করে না) আলাদা muted style + "fit হচ্ছে না" label।

Component pure & stateless: input `(piece, qty, colors, sides, tierRates)` → renders ৪টা row। ভিতরে `pickBestTier()` কল করবে।

### 2. ResultPreview-এ inject
`ResultPreview.tsx`-এ "Recommended banner"-এর পরে, "Finishing breakdown"-এর আগে `<TierCompareStrip job={job} />` বসাব। এটা শুধু educational — main recommendation engine touch করবে না।

### 3. Settings-এ "Press Tier Rates" section
`Settings.tsx`-এ "Plate" section আর "BD Plate Class" section-এর মাঝে নতুন একটা card:

```text
প্রেস টায়ার রেট (GTO / Demai / DC / Double Demai)
─────────────────────────────────────────────────
              plate ৳    print ৳/1000
GTO           [ 180 ]    [  250 ]      14×20 inch
Demai         [ 220 ]    [  300 ]      20×23 inch
DC            [ 300 ]    [  400 ]      22×30 inch
Double Demai  [ 380 ]    [  600 ]      23×36 inch
```

User edit করলে `rates.tierRates` update হবে এবং compare strip সাথে সাথে নতুন rate-এ recalculate হবে।

## Files
**নতুন**
- `src/components/plan/TierCompareStrip.tsx`

**Edit**
- `src/components/plan/ResultPreview.tsx` — strip inject (১ লাইন import + ১ block JSX)
- `src/pages/Settings.tsx` — Press Tier Rates section যোগ

কোনো backend / engine change নেই। শুধু UI + Settings.

## Scope সীমা (যা *এই phase-এ করব না*)
- Main scenario generator-কে tier-aware করা — পরে phase হিসেবে রাখব, এখন না।
- Tier-based selection result-এ inject করা — শুধু educational comparison strip।

## Acceptance
- Money Receipt 5.5×8.5 1000pc → strip দেখাবে GTO ৳430 [BEST], Demai ৳520 (+৳90 বেশি), …
- Wall Poster 23×35 1000pc → strip-এ GTO/Demai/DC সব "fit হচ্ছে না", Double Demai ৳980 [BEST]
- Settings-এ GTO plate ৳180 → ৳200 করলে strip-এ instant ৳450 দেখাবে
- কোনো existing functionality ভাঙবে না
