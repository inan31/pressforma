
# Smart Job Planner — Unified Press Workspace

## লক্ষ্য (এক বাক্যে)

৪টা আলাদা tool (Brain, Combo, Calculator, Press Tray) এর জায়গায় **একটাই workflow** — যেখানে দোকানদার শুধু বলবে "কী ছাপাতে চাও, কয়টা" — system নিজে cheapest paper size, cutting plan, batch opportunity, alternative সব বের করে দেবে। UI এতই সহজ যেন প্রথমবার দেখা মানুষও বুঝতে পারে।

---

## Architecture — নতুন structure

```text
       ┌────────────────────────────────────────┐
       │   /plan  ←  নতুন একক entry point       │
       │   ────────────────────────────────     │
       │   Quick Mode (default) │ Advanced Mode │
       └────────────────────────────────────────┘
                       │
        ┌──────────────┼──────────────┐
        ▼              ▼              ▼
   Job Inbox       Smart Engine     Output Card
   (pending        (Brain+Combo+    (এক পাতার
    jobs list)      Tray merge)      job card)
```

পুরনো routes (/brain, /combo, /calculator, /tray) থাকবে — কিন্তু redirect হয়ে যাবে নতুন `/plan` এ। Advanced Mode থেকে পুরনো screens access করা যাবে।

---

## Phase 1 — Unified Data Model + Job Inbox

বর্তমানে Brain-এর `BrainJob`, Combo-এর `ComboJob`, Tray-এর `TrayJob` আলাদা। প্রথমে এদের একটাই canonical type-এ আনা হবে।

**কাজ:**
- নতুন `src/lib/plan/types.ts` — `PlanJob` (নাম, size, qty, bleed, paper, colors, sides, finishing add-ons)
- নতুন `src/lib/plan/inbox.ts` — localStorage-backed job inbox (Pending Tray + Brain tray merge হবে এখানে)
- migration helper — পুরনো saved jobs auto-convert হবে
- `/plan` route + `src/pages/Plan.tsx` skeleton

**ফলাফল:** এক জায়গায় সব saved jobs দেখা যাবে, যেকোনো জায়গা থেকে add করা যাবে।

---

## Phase 2 — Quick Mode UI (শিশু-বান্ধব entry)

**একটা বক্স — "কী ছাপাতে চান?"** — preset chips (Cash memo, Visiting card, Leaflet, Sticker, Letterhead) + custom। তারপর qty, paper auto-suggest, finishing optional।

**Layout:**
```text
┌─────────────────────────────────────────┐
│  কী ছাপাবেন?                            │
│  [Cash memo] [Visiting] [Leaflet] [+]   │
│                                         │
│  সাইজ: 5.5 × 8.5 in   পরিমাণ: 1000     │
│  কাগজ: অফসেট 80gsm ▼   রং: 1 রং ▼      │
│                                         │
│           [ Plan তৈরি করুন ]            │
└─────────────────────────────────────────┘
```

Preset chip click করলে default size/paper auto-fill — শুধু qty দিলেই চলবে। Finishing (binding/lamination/UV) collapsed accordion-এ।

**কাজ:**
- `src/components/plan/QuickInput.tsx` — preset chips + smart defaults
- `src/lib/plan/presets.ts` — ১২টা common product preset (default size, paper, colors, finishing)
- Mobile-first বড় buttons, কম field, ১ scroll-এ সব

---

## Phase 3 — Smart Engine (Brain + Combo + Tray merge)

একটাই `planJob(job, inbox)` function — যা parallel-এ চালায়:

1. **Single-best** (Brain logic): সব paper size try করে cheapest বের করে
2. **Batch opportunity** (Tray logic): inbox-এ compatible jobs আছে কিনা দেখে, combo cost compare করে
3. **Layout alternatives** (Combo + PressTray logic): same paper-এ different cutting plan
4. **Smart suggestions**: "৬৩ শিট 23×36 কিনুন, ৪ টুকরা করে ছাপুন" — সেই গ্রাফিক designer-এর মতো instruction

**কাজ:**
- `src/lib/plan/engine.ts` — সব existing engine call করে unified `PlanResult` return করে
- `PlanResult` type: `{ recommended, alternatives[], batchOpportunities[], instruction[] }`
- existing `calcCombo`, `generateScenarios`, `buildAlternatives`, `mergeAdjacentSlots` reuse — কোনো logic duplicate হবে না

**Key behavior:**
- ১টা job → Brain-style cheapest + 3টা alternative
- inbox-এ compatible job থাকলে auto batch suggestion card
- প্রতিটা suggestion-এ savings amount স্পষ্ট (৳X কম)

---

## Phase 4 — Output: "এক পাতার Job Card"

Result screen একটাই card — দোকানদার print করে cutter/printer কে দিতে পারবে।

**Card structure:**
```text
┌──────────────────────────────────────────┐
│  Cash Memo × 1000 পিস                    │
│  ───────────────────────────────────     │
│  মোট খরচ:  ৳1,240   (বিকল্প: ৳1,580)    │
│  বিক্রয়মূল্য: ৳____   লাভ: ৳____         │
│                                          │
│  📋 কী করতে হবে:                         │
│  1. 23×36 অফসেট 80gsm — 63 শিট কিনুন    │
│  2. প্রতি শিট 4 টুকরা (11.5×18) করুন    │
│  3. Plate: 1 রং × 1 = 1 plate            │
│  4. Impression: 250 (4-up layout)        │
│                                          │
│  [ Visual cutting diagram ]              │
│                                          │
│  💡 বিকল্প:                              │
│   • অপেক্ষা করে batch করলে ৳320 সাশ্রয়  │
│   • Half sheet ব্যবহারে ৳90 বেশি         │
└──────────────────────────────────────────┘
```

**কাজ:**
- `src/components/plan/JobCard.tsx` — main result
- `src/components/plan/CuttingDiagram.tsx` — Press Tray-এর SVG preview reuse
- `src/components/plan/AlternativesStrip.tsx` — comparison side cards
- Print-friendly CSS (`@media print`)
- Editable selling price → live profit calculation

---

## Phase 5 — Cost Coverage Extension + Polish

এখন cost-এ শুধু paper + plate + impression আছে। দোকানদারের পুরো hisab আসতে চাই:

**নতুন cost modules** (`src/lib/plan/costs/`):
- `cutting.ts` — per cut/per sheet rate
- `binding.ts` — cash memo/khata book binding per piece
- `finishing.ts` — lamination, UV, foil (toggle add-ons)

**Settings page extension:**
- পুরনো `/settings` (rates) এ নতুন section — cutting rate, binding rate, finishing rate
- User নিজে rate edit করতে পারবে (তোমার মেশিনের rate পরে যোগ করবে)

**Final polish:**
- Old routes (`/brain`, `/combo`, `/tray`, `/calculator`) → `/plan` redirect + "Advanced" link
- Empty state, loading state, error state সব polish
- Mobile bottom nav update — "Plan" main entry
- Onboarding tooltip প্রথম visit-এ

---

## Technical Notes

**Files to create:**
- `src/lib/plan/types.ts`, `inbox.ts`, `presets.ts`, `engine.ts`
- `src/lib/plan/costs/cutting.ts`, `binding.ts`, `finishing.ts`
- `src/pages/Plan.tsx`
- `src/components/plan/QuickInput.tsx`, `JobCard.tsx`, `CuttingDiagram.tsx`, `AlternativesStrip.tsx`, `BatchSuggestion.tsx`, `AdvancedToggle.tsx`

**Files to modify:**
- `src/App.tsx` — `/plan` route, old route redirects
- `src/components/layout/Layout.tsx` — bottom nav "Plan" entry
- `src/pages/Settings.tsx` — cutting/binding/finishing rate section
- `src/lib/brain/rates.ts` — extend with cutting/binding/finishing rates

**Reused (no rewrite):**
- `calcCombo`, `mergeAdjacentSlots`, `buildAlternatives`, `generateScenarios`, `findCheapest`, `usePendingTray`, Press Tray SVG preview

**Backward compat:**
- পুরনো localStorage keys (`pf.brain.lastJob`, pending tray) auto-migrate
- পুরনো URLs redirect — bookmark ভাঙবে না
- Advanced Mode-এ পুরনো full Brain/Combo/Tray UI থাকবে — power users আছে

---

## Phase Acceptance Criteria

| Phase | Done when |
|-------|-----------|
| 1 | `/plan` খুললে inbox দেখা যায়, পুরনো jobs auto-migrate হয়েছে |
| 2 | Cash memo preset click → qty দিয়ে → ১ click-এ plan তৈরি |
| 3 | Result-এ recommended + 3 alternative + batch opportunity (যদি থাকে) দেখা যায় |
| 4 | Job Card print করা যায়, cutting instruction step-wise স্পষ্ট, diagram visible |
| 5 | Cutting + binding cost include হচ্ছে, settings থেকে rate edit করা যায় |

প্রতিটা phase শেষে তুমি test করে approve করার পরে পরের phase ধরব। Phase 1 দিয়ে শুরু করব approve পেলে।
