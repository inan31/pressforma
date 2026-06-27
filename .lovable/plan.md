## 🔧 Fix + New Feature: Machine Sizes + Back-to-Back (Work & Turn) Printing

ভাই, দুইটা কাজ একসাথে:

### A. Machine size ভুল আছে — ঠিক করব
এখন defaults এ আছে:
- GTO: 14×20 ❌  → হবে **14×18** ✅
- Short Demai: 15×21 ❌ → **পুরো বাদ** (Demai 18×23 আর Short Demai 14×22 আলাদা, but user বলসে Short Demai দরকার নাই; ৪ মেশিনের 4th slot এ পরে অন্য কিছু বসানো যাবে)
- Demai: 18×23 ✅ (ঠিক আছে)
- Double Demai: 23×36 ✅ (ঠিক আছে)

**Type fix:** `MachineId` থেকে `"short-demai"` বাদ যাবে। 4-tuple constraint relax করে variable-length array করব (২–৬ মেশিন allow), অথবা 4th slot এ একটা "extra" placeholder রাখব (rename to e.g. `"sra3"` or just leave empty 3-machine setup). **3 machines (GTO + Demai + Double Demai)** দিয়েই যাব — clean.

Migration: পুরোনো settings এ saved Short Demai থাকলে drop করে দেব, GTO max size auto-correct 14×18 এ চলে যাবে।

### B. Back-to-Back (Work & Turn) — নতুন full feature

**New page:** `/back-to-back` (route + Layout nav entry)
**Page name (Bn):** "ব্যাক টু ব্যাক প্রিন্ট (ওয়ার্ক অ্যান্ড টার্ন)"

#### Logic module: `src/lib/b2b/workAndTurn.ts`
Pure functions:
- `pagesPerSideWT(machine, pieceW, pieceH)` — কয়টা piece একপাশে fit (best orientation)
- `finishedPerSheetWT(...)` — Work & Turn হলে total piece per sheet = `pagesPerSide / 2` (অর্ধেক sheet = front, অর্ধেক = back, কেটে দিলে full piece পাওয়া যায়)। Work & Tumble এও same কিন্তু turn axis ভিন্ন।
- `calcB2BJob({ pieceW, pieceH, qty, machine, paperPricePerSheet, mode })`
  - `mode`: `"normal"` (2 plates F+B), `"work-and-turn"` (1 plate, same sheet flipped), `"work-and-tumble"` (1 plate, tumbled), `"sheetwise"` = normal
  - Returns: `{ platesNeeded, printPasses, sheetsRequired, finishedPerSheet, paperCost, plateCost, impressionCost, perPiece, savingsVsNormal }`
- `recommendMachineForB2B(machines, pieceW, pieceH, qty)` — smallest machine যেটাতে break-even বেশি লাভ (small qty → GTO, big → Double Demai)

#### Plate / impression math
- **Normal Sheetwise:** plates = 2×colors, impressions = qty × 2 (F+B passes), finishedPerSheet = pagesPerSide
- **Work & Turn:** plates = 1×colors, impressions = qty × 2 (sheet flipped, same plate, 2 pass), finishedPerSheet = pagesPerSide / 2 (sheet টা কেটে দুই ভাগ করে দুই খণ্ড থেকে finished piece)
  - কিন্তু practical: same sheet একবার print, ঘুরিয়ে আবার print → 1 sheet = 1 finished piece set; user spec অনুযায়ী **GTO 11.5×18 → Half-A4 4 finished per sheet, Demy 18×23 → 8 finished per sheet** — মানে actual finishedPerSheet = pagesPerSide (sheet টাই finished count দেয়, plate বাঁচে)। আমি দুইটা formula support করব এবং UI তে "Gang Mode" toggle দেব (4-up / 8-up vs half-half)
- Press 1000-sheet minimum rule এখানেও apply (pressLogic থেকে import)

#### UI sections (single page)
1. **Input card:** Piece size (W×H), Quantity, Colors per side, Paper select, Mode toggle (Normal / Work & Turn / Work & Tumble), Gang mode (Full-up / Half-half)
2. **Machine recommendation strip:** ৩ মেশিনের comparison — each shows: pieces/sheet, sheets needed, plates, total cost, per-piece — winner highlighted with "✓ সবচেয়ে সস্তা" badge
3. **Savings card:** "Normal এ ৳X, Work & Turn এ ৳Y → সাশ্রয় ৳Z (plate ১টি কম + setup time কম)"
4. **Mirror operations panel** (visual reference, not interactive cutter — just educative diagram + checkboxes):
   - Horizontal Mirror ↔
   - Vertical Mirror ↕
   - 180° Rotate ⟳
   - Work & Turn (flip along long edge)
   - Work & Tumble (flip along short edge)
   - SVG showing how artwork lays on plate before/after turn
5. **Step-by-step breakdown** (mirror Forma panel pattern): Pieces per side → Total sheets → Plates saved → Billed impressions → Costs → Per-piece
6. **Quantity comparison table** (200/500/1000/2000/5000) — per-piece price at each qty (same pattern as FormaCostPanel)

#### Files to create/edit
**Create:**
- `src/lib/b2b/workAndTurn.ts` — core logic + types
- `src/lib/b2b/__tests__/workAndTurn.test.ts` — leaflet GTO + Demy scenarios from user's spec
- `src/pages/BackToBack.tsx` — full page
- `src/components/b2b/B2BInputs.tsx`
- `src/components/b2b/MachineComparison.tsx`
- `src/components/b2b/MirrorDiagram.tsx` — SVG showing W&T sheet flip
- `src/components/b2b/SavingsCard.tsx`

**Edit:**
- `src/lib/settings/v2/types.ts` — `MachineId` remove `"short-demai"`, change `machines: Machine[]` (length ≥ 2)
- `src/lib/settings/v2/defaults.ts` — 3 machines only (GTO 14×18, Demai 18×23, Double Demai 23×36)
- `src/lib/settings/v2/migrate.ts` — drop saved short-demai, fix GTO size
- `src/lib/settings/v2/store.ts` — handle variable length
- `src/components/settings/MachineTab.tsx` — allow add/remove
- `src/components/forma/FormaCostPanel.tsx` — remove Short Demai row (already iterates settings.machines, so will auto-update)
- `src/lib/forma/pressLogic.ts` — `pickBestMachine` thresholds updated for 3 machines
- `src/App.tsx` — add `/back-to-back` route
- `src/components/layout/Layout.tsx` — add nav link "ব্যাক টু ব্যাক"

#### Phases
- **Phase 1:** Machine sizes fix + Short Demai removal + migration (small, low risk) — verify Forma page comparison shows correct sizes
- **Phase 2:** `b2b/workAndTurn.ts` logic + tests (pure, testable)
- **Phase 3:** `/back-to-back` page UI (inputs + machine comparison + savings + step breakdown)
- **Phase 4:** Mirror diagram SVG + W&T/Tumble visual + Gang mode toggle
- **Phase 5:** Nav integration + qty comparison + polish

Manual-add (custom items) is **untouched** — পরে আলোচনা।

Approve করলে শুরু করব।