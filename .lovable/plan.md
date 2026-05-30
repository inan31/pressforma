
# Phase 2 — Quick Mode UI (শিশু-বান্ধব entry)

## লক্ষ্য

`/plan` খুললে একজন নতুন দোকানদার শুধু **৩টা জিনিস** দেখবে:
1. "কী ছাপাবেন?" — বড় preset chips
2. "কয়টা?" — qty input
3. "Plan তৈরি করুন" button

বাকি সব (paper, color, sides, bleed, finishing) preset থেকে auto-fill — শুধু পরিবর্তন করতে চাইলে collapsible "বিস্তারিত" panel খুলবে। চটপটে job inbox-এ save এবং পরের phase-এ engine চালানোর জন্য ready।

---

## UI Layout (mobile-first)

```text
┌─────────────────────────────────────────────────┐
│ কী ছাপাতে চান?                                  │
│                                                 │
│ ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐                │
│ │ 🧾  │ │ 💳  │ │ 📝  │ │ ✉️  │                │
│ │Cash │ │Visit│ │Pres-│ │Letter│ ...  [+ অন্য] │
│ │Memo │ │Card │ │ pad │ │ head │                │
│ └─────┘ └─────┘ └─────┘ └─────┘                │
│   (selected chip glows + shows defaults below)  │
│                                                 │
│ ─────────────────────────────────────────       │
│  নাম: [ Acme Cash Memo        ]                 │
│  পরিমাণ: [ 1000 ] পিস                           │
│                                                 │
│  ▶ বিস্তারিত (সাইজ, কাগজ, রং, ফিনিশিং)         │
│                                                 │
│        [  Plan তৈরি করুন  →  ]                  │
└─────────────────────────────────────────────────┘
```

- 4 chips per row desktop, 2 per row mobile, scroll-snap for overflow
- Selected chip: ring + shadow, displays "5.5×8.5 in · 80gsm অফসেট · 1 রং" as sub-hint
- Default qty pre-filled from preset; user just confirms/edits
- "বিস্তারিত" accordion holds: piece W/H, bleed, paper, colors, sides, rotate, finishing
- Bottom CTA is sticky on mobile

---

## Presets data (`src/lib/plan/presets.ts`)

12টা smart presets — প্রতিটাতে **complete sensible defaults** যাতে user শুধু qty দিলেই plan যায়:

| Preset | Size (in) | Paper | Colors | Sides | Default qty | Finishing |
|---|---|---|---|---|---|---|
| Cash Memo | 5.5 × 8.5 | offset-80 | 1/0 | single | 1000 | cashmemo-book, 50/book |
| Prescription Pad | 5.5 × 8.5 | offset-80 | 1/0 | single | 500 | stitched, 100/pad |
| Visiting Card | 3.5 × 2 | art-card-300 | 4/0 | single | 1000 | lamination matte |
| Letterhead | 8.5 × 11 | offset-80 | 1/0 | single | 500 | none |
| Money Receipt | 4 × 6 | offset-80 | 1/0 | single | 500 | stitched, 100/book |
| Leaflet | 5.5 × 8.5 | art-100 | 4/0 | single | 1000 | none |
| Sticker | 3 × 3 | art-card-230 | 4/0 | single | 1000 | none |
| Brochure | 8.5 × 11 | art-120 | 4/4 | both | 500 | none |
| Invitation Card | 5 × 7 | art-card-300 | 4/0 | single | 500 | none |
| Envelope | 9 × 4 | offset-80 | 1/0 | single | 500 | none |
| ID Card | 3.4 × 2.1 | art-card-300 | 4/4 | both | 200 | lamination gloss |
| কাস্টম (Custom) | blank | offset-80 | 1/0 | single | 1000 | none |

Sizes stored in mm internally (×25.4) for consistency with `PlanJob.pieceW/pieceH`.

Each preset has: `id, nameBn, nameEn, emoji, pieceWMm, pieceHMm, defaultQty, paper, colors, sides, rotate, bleed, finishing, hintBn, hintEn`.

---

## Component breakdown

**`src/components/plan/PresetGrid.tsx`**
- Renders preset chips in responsive grid (4-col desktop, 2-col mobile, horizontal scroll-snap if needed)
- Each chip: emoji + name (bn/en) + tiny sub-line (size · paper)
- Selected state: `ring-2 ring-primary` + slight `scale-105`
- Click → calls `onSelect(preset)`

**`src/components/plan/QuickInput.tsx`** (main Quick Mode container)
- State: `selectedPresetId`, `name`, `qty`, `showAdvanced`, plus advanced overrides
- Uses `usePlanInbox()` to `add()` job on submit
- On preset change → auto-fills name (e.g., "Acme Cash Memo" default), qty, all advanced fields
- "বিস্তারিত" accordion (using existing `Accordion` from ui) wraps:
  - Piece W/H (MmInput)
  - Bleed (MmInput)
  - Paper select (PAPER_LABEL)
  - Colors select
  - Sides select
  - Rotate checkbox
  - Finishing sub-section: binding type, perBook, lamination, spotUV, foil
- "Plan তৈরি করুন" button: validates (preset selected + qty>0) → builds `PlanJob` → `inbox.add()` → navigates to `/plan?job={id}` (result screen lands in Phase 4; for Phase 2, just adds to inbox and shows a success toast)

**`src/components/plan/FinishingFields.tsx`** (split for clarity)
- Compact: binding dropdown + perBook number (only visible if binding ≠ none)
- Lamination radio (none/matte/gloss)
- Switches for spotUV, foil

---

## Integration into `src/pages/Plan.tsx`

Replace the current dashed placeholder block with `<QuickInput />`. Keep Job Inbox below it. Order: header → Quick Input card → Job Inbox card → footer note.

After successful add:
- Toast: "জব ইনবক্সে যোগ হয়েছে" (sonner)
- Inbox auto-refreshes (already subscribed)
- Quick Input resets name+qty but keeps selected preset for fast repeat-entry
- For Phase 2, no engine yet — user can click the new inbox item to open Brain `/brain` (will be replaced by Job Card in Phase 4)

---

## UX details (deep-thinking)

1. **No required paper/color picking** — preset solves 95% of common print orders. Casual user never opens "বিস্তারিত".
2. **Preset chips show sub-hint** so user trusts what defaults are applied (no hidden magic).
3. **"কাস্টম" preset** is the escape hatch — opens "বিস্তারিত" auto-expanded.
4. **Name field smart-defaults** from preset name + date stamp, but user can override (helps when multiple cash memos in inbox).
5. **Qty stepper buttons** (-100 / +100 / -500 / +500) for typical Bangladesh quantities — faster than typing.
6. **Sticky CTA on mobile** so the user never scrolls to find the button.
7. **Bilingual** — every label respects `useI18n()`.
8. **Touch-friendly** — chip min-height 80px, all controls min 44px tap target.
9. **Reset behavior** — keep preset selection after submit (multi-job entry is common: 3 cash memos, 2 leaflets).

---

## Files

**Create:**
- `src/lib/plan/presets.ts` — 12 presets with full defaults
- `src/components/plan/PresetGrid.tsx`
- `src/components/plan/QuickInput.tsx`
- `src/components/plan/FinishingFields.tsx`
- `src/components/plan/QtyStepper.tsx` — small reusable +/- quick steppers

**Modify:**
- `src/pages/Plan.tsx` — drop placeholder, mount `<QuickInput />`
- `src/lib/plan/inbox.ts` — no schema change; just consumed

**Reuse:**
- `MmInput`, `usePlanInbox`, `PAPER_LABEL`, `Accordion`, `sonner` toast

---

## Acceptance criteria (Phase 2 done when)

1. `/plan` shows preset chip grid with 12 options, "কাস্টম" included
2. Selecting "Cash Memo" + entering qty + clicking submit → new job appears in inbox below with correct defaults (5.5×8.5 in mm, offset-80, 1/0, cashmemo-book finishing)
3. "বিস্তারিত" accordion opens cleanly, all fields editable, changes saved to the job
4. Toast confirms add; quick input resets name/qty but keeps preset selection
5. Works on 360px mobile — chips wrap, sticky CTA visible, no horizontal scroll
6. Bilingual labels swap with i18n toggle
7. No regression in existing `/brain`, `/tray`, `/calculator` pages

Approve পেলে শুরু করব। Phase 3 (Smart Engine) এর পরের step হবে।
