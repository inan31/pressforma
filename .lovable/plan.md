## লক্ষ্য

নতুন একটা **"কাগজ কাটিং" (Paper Cutting / Sheet Splitter)** সিস্টেম — user যে কোনো paper sheet size দিবে, algorithm সেটা **২, ৩, ৪, ৫, ৬, ৮, ১২, ১৬...** ভাগে কাটার সব practical option বের করে **ছবি (SVG diagram) সহ** দেখাবে; ঠিক যেমন user-এর আঁকা whiteboard ও Illustrator screenshots-এ আছে।

## কী থাকবে

### A. Input panel (mobile-first)
- শিট W × H (inch) — সরাসরি input + Settings-এর custom sheet list থেকে quick-pick (23×36 / 22×28 / 20×30 ইত্যাদি)
- **Bleed/trim** (default 0″) — প্রতিটা cut-এ ছুরির trim বাদ যাবে কিনা
- **Target pieces** — "auto (সব option দেখাও)" বা specific N (যেমন 4)
- **Mode toggle:**
  - "অর্ধেক করে কাটো" (halving — A0→A2→A3→A4...)
  - "সমান ভাগে কাটো" (N-way grid, যেমন 6 = 3×2)
  - "কাস্টম" (rows × cols manually)

### B. Algorithm (`src/lib/cutting/splitter.ts`)

#### B1. Recursive halving (`enumerateHalvings`)
Input: `{w, h, maxDepth=4}` → returns chain of `[{pieces, pieceW, pieceH, cutAxis}]`
- প্রতি step-এ longer side কে অর্ধেক করে (BD A-series rule)
- Example 23×36: → 18×23 (2 pcs) → 11.5×18 (4 pcs) → 9×11.5 (8 pcs) → 5.75×9 (16 pcs)
- দুই variant return: "long side halved" এবং "short side halved" — কারণ image-130 দেখায় 23 কেও half করা যায় (→11.5×18) আবার 18 কেও (→ 9×23)

#### B2. N-way grid (`enumerateGrids`)
Input: `{w, h, n}` → all `(cols × rows)` যেখানে `cols*rows === n`, দুই orientation
- Each candidate: `pieceW = w/cols`, `pieceH = h/rows`
- Return sorted by **waste = 0** (always 0 for exact), but rank by **closer-to-square piece ratio** OR **larger piece size** (user pref)
- Example n=4: 4×1, 2×2, 1×4 → diagram তিনটাই দেখাব

#### B3. Best-fit "auto" mode
যদি user just sheet দেয় target না দেয়:
- Halving chain (2, 4, 8, 16)
- প্লাস popular grids (3, 5, 6, 9, 12) — only those producing a "usable" piece (≥ 3″ × 3″)

#### B4. A-series tagging (`matchAseries`)
BD standard নাম map করা (image-138 অনুযায়ী):
```
A0  23×36      A2  18×23      A3  11.5×18 / 12×23
A4  8.5×11.25  A5  7×10       A6  7.5×8.6
A8  5.5×8.5    A16 5.5×4.25
```
Tolerance ±0.3″ — match হলে badge দেখাবে।

### C. Visualizer (`src/components/cutting/CutDiagram.tsx`)
- Pure SVG, responsive (viewBox)
- Sheet outline → cut lines (dashed red) → প্রতিটা piece-এ size label + sheet number (Sheet-01, 02...)
- Color: alternating shades (image-133/134/136 inspired) — `bg-primary/80` ও `bg-primary/40`
- প্রতি piece-এ "W × H" inch label
- Header chip: "৪ pieces · 11×14"" → ঠিক user-এর screenshot-এর style

### D. Result list (`PaperCutting.tsx` page)
- Top: input form (collapsible on mobile)
- নিচে result cards, প্রতিটাতে:
  - Title: "অর্ধেক · 2 pieces" / "Grid 3×2 · 6 pieces" / "A4 size"
  - A-series badge (যদি match)
  - SVG diagram
  - "এই plate-এ fit হবে?" — auto-check against Press Tiers (GTO/Demai/DC/DD) → green check বা red cross
  - **Per-piece cost hint** (optional, phase-2): "GTO তে ছাপলে: plate ৳180 + print ৳250 = ৳430"

### E. Navigation
- Sidebar/topnav-এ নতুন link **"কাটিং"** (`/cutting`)
- Home page-এ feature card (Cost/Forma-এর পাশে)

## Files

**New:**
- `src/lib/cutting/splitter.ts` — pure algorithm + A-series matcher + tests
- `src/lib/cutting/aseries.ts` — BD A-series catalog
- `src/components/cutting/CutDiagram.tsx` — SVG visualizer
- `src/components/cutting/CutResultCard.tsx` — single result card
- `src/pages/PaperCutting.tsx` — route page
- `src/lib/cutting/__tests__/splitter.test.ts` — verify the 8 user screenshots:
  - 23×36 → halve → 18×23 ✓
  - 18×23 → halve → 11.5×18 (GTO size) ✓
  - 18×23 → vertical halve → 9×23 ✓
  - 20×30 → DC base ✓
  - 28×22 → 4 pcs of 11×14 ✓
  - 28×22 → 6 pcs of 9.25×11 ✓
  - 28×22 → 5 pcs of 9.25×12.75 (irregular) ✓
  - 28×22 → 8 pcs of 7×11 ✓

**Edited:**
- `src/App.tsx` — add `/cutting` route
- `src/components/layout/Layout.tsx` — nav link (will check actual nav file)
- `src/pages/Home.tsx` — feature card (যদি other feature card pattern থাকে)

## Acceptance

1. User 23×36 দিলে auto mode-এ ৪টা option দেখাবে: 2pcs (18×23), 4pcs (11.5×18), 8pcs (9×11.5), 16pcs
2. প্রতিটাতে SVG diagram + A-series badge (A2, A3, A4 etc.)
3. 28×22 + target=4 দিলে দুই variant: 4×1 (7×22), 2×2 (14×11), 1×4 (28×5.5) — সব diagram সহ
4. Custom mode-এ rows=3 cols=2 দিলে instant ৬-piece diagram
5. প্রতি piece size English digits + `″` suffix, bilingual UI (BN default)
6. Press Tier fit indicator: 11.5×18 piece → "GTO তে fit" ✓
7. সব unit tests pass

## Out of scope (পরে scale করার জন্য)

- ছুরির mm trim allowance (basic version 0″)
- Mixed-piece nesting (এক sheet-এ different size — সেটা `/combo` page-এ আছে)
- Cost calculation per piece — phase-2-এ Press Tier engine থেকে inject করব
- PDF export of diagrams
- Saving cut plans to localStorage
- Embedding in PressTray / Calculator (পরের phase)