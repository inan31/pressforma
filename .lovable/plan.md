
## ভাই, ঘটনাটা যেভাবে ধরছি

তুমি যেটা চাইছ সেটা ক্যালকুলেটর না — এটা একটা **press operator-এর brain**। একজন অভিজ্ঞ pressman যেভাবে চিন্তা করে:
- "এই job-টা full 23×36 এ দিলে কত আসবে?"
- "নাকি 11.5×18 এ pre-cut করে ছোট মেশিনে দিলে cheap হবে?"
- "এর সাথে কি অন্য কারো 300gsm art card কভার ঢুকানো যায় — দুজনের plate cost share হয়ে যাবে?"
- "Plate ৪টা বানাবো নাকি 2 color এ চালিয়ে দিব?"
- "Paper বেশি wastage হলেও যদি plate+impression কমে — কোনটা cheaper?"

এটাই বানাবো। নাম হবে **Press Brain** (`/brain` route)। বাকি calculator গুলো আগের মতই থাকবে — এটা তার উপরে একটা decision-layer।

---

## কী বানাবো (এক লাইনে)

User একটা job input দিবে (size, qty, color, gsm)। Press Brain **৬-৮টা alternative scenario** auto-generate করে total cost সহ table দেখাবে — cheapest টার পাশে ⭐। সাথে সাথে browser-এ save থাকা pending jobs scan করে বলবে "এই X job-এর সাথে ঢুকালে দুজনের ৳Y বাঁচে"।

---

## ৩টা মূল feature

### 1. Smart Layout Advisor — Multi-Scenario Compare
এক job-এর জন্য নিচের scenario গুলো parallel calculate করবে:

| # | Scenario | কী হবে |
|---|---|---|
| A | Full sheet (23×36), 1-up | Baseline |
| B | Full sheet, rotated | Sometimes more ups |
| C | Full sheet, max ups (auto-tile) | Best paper utilization |
| D | Pre-cut to half (11.5×18 type) → small press | কম plate + কম impression cost |
| E | Pre-cut to quarter | Even smaller machine |
| F | 2-color split (যদি design allow করে — user toggle) | Plate ৪→২ |
| G | Work-and-turn (front+back same plate) | Plate অর্ধেক |
| H | Work-and-tumble | Plate অর্ধেক, different fold |

প্রত্যেক row দেখাবে: **Ups/sheet · Sheets needed · Plate cost · Paper cost · Impression cost · Wastage · TOTAL · per-piece cost**। Cheapest row হাইলাইট হয়ে ⭐ পাবে, সাথে savings vs baseline ("৳1,240 cheaper than full sheet")।

### 2. Batch Opportunity Finder
- User চাইলে job-টা "Pending Tray" এ save করতে পারবে (browser localStorage)।
- Pending Tray-তে যা যা job আছে, নতুন job add করার সময় Press Brain auto-scan করবে: same gsm + same paper + compatible size → suggest করবে "🎯 এই 'Wedding Card Cover' এর সাথে combo করলে plate ৪টা share হয়ে ৳2,800 বাঁচে — দেখুন combo layout"। Click করলে combo preview + saving breakdown।
- "Mark as printed" করলে tray থেকে remove।

### 3. Cost Settings (one-time setup)
`/settings` page — user নিজের press-এর rate set করবে:
- Paper rate table: gsm × size → ৳/sheet (default Bangladesh market rate দেয়া থাকবে — 80gsm offset, 100/120gsm art paper, 230/250/300gsm art card, board, ইত্যাদি)
- Plate cost: small / medium / large size আলাদা
- Impression cost per 1000 (small press vs big press আলাদা)
- Cutting charge / wastage % default (makeready 100 sheet, run wastage 3%)
- Sub-contracting অপশন: "আমার নিজের press নাই — batch print করাই" → তখন per-thousand rate ধরবে

সব localStorage এ — login নাই। Settings না দিলে realistic Bangladesh default ব্যবহার হবে যেন instantly value পায়।

---

## UI / Flow

```text
┌─────────────────────────────────────────────────────┐
│  Press Brain                          [⚙ Settings] │
├─────────────────────────────────────────────────────┤
│  Job: [Visiting Card  ] Size: [90×55] Qty: [1000]  │
│  Paper: [300gsm Art Card ▾]  Colors: [4/0 ▾]       │
│  Sides: [Single ◯ Both ●]    [+ Save to Tray]      │
├─────────────────────────────────────────────────────┤
│  🧠 8 scenarios calculated · cheapest: ⭐ Option D │
│                                                     │
│  # Scenario          Ups  Sht Plt  Ppr  Imp Total  │
│  A Full 23×36         16   63  800 3150 945 4895   │
│  B Rotated            18   56  800 2800 840 4440   │
│  C Max tile (combo)   20   50  800 2500 750 4050   │
│ ⭐D Pre-cut 11.5×18    8  125  400 2500 625 3525   │
│  E Quarter-cut        4  250  400 2500 750 3650   │
│  F Work-and-turn     16   32  400 1600 480 2480 ⚠ │
│  ...                                                │
│  💡 Option D saves ৳1,370 vs Option A              │
│                                                     │
│  📦 Batch opportunity found!                        │
│  "Wedding Cover" (same 300gsm) — combo saves ৳2,800│
│  [View combo layout →]                              │
├─────────────────────────────────────────────────────┤
│  [Visual preview of selected scenario — sheet SVG] │
│  [📄 Download Quotation PDF]                       │
└─────────────────────────────────────────────────────┘
```

Pending Tray side-panel: collapsible drawer ডান পাশে — saved jobs list, compatible গুলো highlighted।

---

## Technical (developer-facing)

**New files:**
- `src/lib/brain/scenarios.ts` — main engine: `generateScenarios(job, rates) → Scenario[]`। প্রত্যেক scenario function: full, rotated, maxTile, halfCut, quarterCut, workTurn, workTumble. Internal pure functions, calculations সব mm-canonical।
- `src/lib/brain/cost.ts` — `costOf(scenario, rates) → {plate, paper, impression, cutting, total, perPiece}`
- `src/lib/brain/batch.ts` — `findBatchMatches(newJob, tray) → Match[]` (same gsm + same paper + fits-together check using existing combo engine)
- `src/lib/brain/rates.ts` — default Bangladesh rate table + localStorage CRUD (`pf.rates` key)
- `src/lib/brain/tray.ts` — localStorage `pf.tray` CRUD, hook `usePendingTray()`
- `src/pages/Brain.tsx` — main page
- `src/pages/Settings.tsx` — rate editor
- `src/components/ScenarioTable.tsx`
- `src/components/PendingTray.tsx` — side drawer
- `src/components/BatchSuggestion.tsx`

**Edits:**
- `src/App.tsx` — add `/brain` and `/settings` routes
- `src/pages/Home.tsx` — feature 8: "Press Brain" card, prominently featured (eyebrow: "NEW · real-life decision engine")
- `src/components/layout/Layout.tsx` — nav link
- `src/lib/i18n.tsx` — bn/en strings
- Reuse existing `src/lib/combo` engine for the actual placement math inside scenarios C, F, G, H

**Default rates (Bangladesh, editable):**
- Paper 23×36: 80gsm offset ৳18, 100gsm art ৳28, 120gsm art ৳34, 230gsm art card ৳55, 300gsm art card ৳72, board ৳95
- Plate: ছোট ৳150, মাঝারি ৳200, বড় ৳280 (per plate)
- Impression: small press (SORM/GTO) ৳400/1000, big press (4-color Heidelberg) ৳1200/1000
- Cutting: ৳50/100 sheets
- Makeready wastage: 100 sheets, run wastage: 3%

**Save/restore:** সব localStorage — `pf.rates`, `pf.tray`, `pf.brain.lastJob`। Login নাই।

---

## কী বাদ দিচ্ছি (এখন না)

- Backend / login / monthly subscription — local-only রাখছি যেন দ্রুত হয়, পরে subscription mode-এ পাঠানো যাবে
- Multi-press comparison (যেমন "Press A vs Press B এ same job") — পরবর্তী phase
- Auto paper-stock inventory tracking
