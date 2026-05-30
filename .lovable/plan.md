
# Press Tray — Press Designer Brain Rebuild

লক্ষ্য: Press Tray পেজটাকে একজন অভিজ্ঞ প্রেস ডিজাইনার যেভাবে ভাবে — "এই ২৩×৩৬ শীটে কী কী combo বসানো যায়, কত শীট লাগবে, খালি জায়গায় আর কী ঢুকানো যায়" — ঠিক সেই pattern-এ rebuild করব। আগের যে দুটো regression হয়েছে (preview ছবি বাম/ডান cut হওয়া, এবং fill-quantity behavior worse হওয়া) সেগুলো আগে revert/ফিক্স করে তারপর নতুন brain layer যোগ করব।

## Phase 0 — Regression rollback (আগের ভাল state ফেরানো)

আগের session-এ যে দুটো জিনিস ভেঙেছে সেগুলো আগে ঠিক করব, যাতে baseline ভাল হয়।

1. **Preview cropping regression** — `SheetPreview` SVG viewBox আগে ঠিক করা হয়েছিল (full sheet দেখাত), কিন্তু এখন আবার বাম-ডান cut হচ্ছে। `src/pages/PressTray.tsx`-এর SVG width/viewBox/padding আগের working version-এ ফিরিয়ে আনব।
2. **Fill quantity over-engineering rollback** — "যতটুকু দরকার ততটুকু" simple behavior-ই user চান। নতুন `maxFits` / partial-sheet allocation / quantity input field এসব UI complication সরিয়ে দেব। শুধু rule রাখব:
   - suggestion-এ দেখাব: "X টি বসতে পারবে"
   - click করলে: ওই capacity পর্যন্ত add হবে, কিন্তু user qty input কমালে শুধু ওই কম qty-ই কাজ করবে — surplus force হবে না।
3. **Top-6 cut সরানো থাকবে** (এটা একমাত্র জিনিস যেটা রাখার যোগ্য নতুন কাজ থেকে) — সব valid fit suggestion দেখাবে।

## Phase 1 — Geometry & slot engine audit

`src/lib/combo/`-এর সব geometry honestly verify করব। এটা সবচেয়ে important কারণ এর উপর সবকিছু বসে।

- `slotFit.ts` — empty rectangle detection প্রতিটা strip + bottom band সঠিক কিনা, kerf/bleed সব জায়গায় consistent কিনা।
- `guillotine.ts` / `nesting.ts` — strip packing-এ unused right-edge আর bottom-band সত্যিই ধরা পড়ছে কিনা।
- "নৌকা ১০×১০ fit হয় না" case — কারণ আসলে একটানা ১০×১০ continuous empty rectangle নেই, কিন্তু human eye দুটো 5.5×5.75 slot দেখে মনে করে আছে। এটা logic bug না, কিন্তু UI-তে স্পষ্ট করে দেখানো দরকার।

Deliverable: প্রতিটা sheet-এ exact empty rectangles list (x, y, w, h, inches), যা preview, suggestion, এবং alternative layout সবাই share করবে।

## Phase 2 — Press-designer suggestion brain

একজন প্রেস মালিক যা করেন: "আমার ২৩×৩৬ আছে, আমার tray-তে এই জিনিসগুলো আছে; এখন best combo কী?" — সেটাই system করবে।

A. **Per-sheet alternative layouts** — শুধু একটা layout না, top 3-5 alternative arrangement বের করব (rotate / strip order / job ordering vary করে)। প্রতিটার জন্য: utilization %, total sheets, leftover area, কোন product কত piece বসে।

B. **"আর কী বসে" engine** — current best layout-এর প্রতিটা empty slot ধরে, পুরো preset library + custom presets-এর প্রতিটা product check করব:
   - কতটা fit করে (per-sheet আর total)
   - কোন slot-এ fit করে (so user বুঝতে পারে কোথায় বসবে)
   - rotate করলে fit করে কিনা
   - কেন fit করে না (যদি পুরো library-তে কেউ fit না করে) — largest slot dimension জানাব।

C. **Ranking** — utilization-first, তারপর piece-count, তারপর product variety। Top-6 cut নেই; সব valid suggestion scroll-able list-এ।

## Phase 3 — Sheet preview UX restoration + slot intelligence

- Phase 0-এ cropping ফিক্স হওয়ার পর, hover/click dimension label feature ঠিক রাখব কিন্তু **less intrusive**: শুধু hover-এ ছোট tooltip, persistent click-label সরিয়ে দেব (এটা layout messy করছিল)।
- প্রতিটা empty slot-এ একটা ছোট badge: dimension (e.g. `৫.৫″×৫.৭৫″`) — শুধু slot যথেষ্ট বড় হলে।
- Multi-sheet preview (যদি total sheets > 1): thumbnail strip যাতে user দেখতে পারে কোন sheet-এ কোন fill job বসেছে।

## Phase 4 — Job card & quantity behavior simplification

Job chip-এ দেখাব শুধু:
- Product name, requested qty, produced qty, surplus
- কয়টা sheet-এ ছড়িয়েছে
- ছোট "−/+" qty adjuster (already আছে, রাখব)

Fill jobs আর base jobs-এর জন্য আলাদা visual badge — কিন্তু user-facing wording simple ("খালি জায়গায় বসানো")।

## Phase 5 — End-to-end self-test

Implementation শেষে আমি নিজে browser-এ scenarios চালিয়ে দেখব:
1. ২৩×৩৬ sheet + visiting card 1000 + cash memo 500 — utilization, preview, fill suggestions verify
2. একটা 10×10 custom product add করে "fill empty space"-এ আসে কিনা / কেন আসে না জানায় কিনা
3. Fill suggestion থেকে 100 piece add করে দেখব শুধু দরকার-মত sheet ব্যবহার হয় কিনা
4. Preview-এর বাম/ডান edge ঠিক দেখা যাচ্ছে কিনা সব viewport-এ

প্রতিটা phase-এ console error scan + visual screenshot QA করব।

## Technical details

### Files to touch
- `src/pages/PressTray.tsx` — preview SVG viewBox restore, suggestion panel simplify, job card cleanup
- `src/lib/combo/slotFit.ts` — slot metadata-এ `largestDim` যোগ, hover-friendly id
- `src/lib/combo/fillAllocation.ts` — keep core, but caller থেকে `requestedQty` কে honor করানো এবং partial-sheet logic UI থেকে hide করা (internal optimization হিসেবে থাকবে)
- `src/lib/combo/suggest.ts` / new `src/lib/combo/alternatives.ts` — top-K alternative layout generator
- `src/lib/combo/advisor.ts` — "fits-where" engine: প্রতিটা product × প্রতিটা slot fit map

### Algorithm specifics
- Alternative layouts: existing guillotine engine-কে seed/permutation ভিন্ন করে ৩-৫ বার চালাব, dedupe করে best K রাখব।
- Fit-where: প্রতিটা empty rectangle-এ `floor(w/pw)*floor(h/ph)` দুই orientation-এ check, max নেব। কখনো দুটো আলাদা slot merge করব না।
- "Why not fit": যদি কোনো slot-এ fit না করে, largest slot's (w,h) আর product's (pw+bleed, ph+bleed) compare করে স্পষ্ট message দেব।

### Rollback safety
Phase 0 আগে আলাদা commit-এ হবে যাতে worst-case ফিরে গিয়ে clean baseline পাওয়া যায়।

## Expected outcome

- Preview আগের মতো clean, full sheet visible, কোনো edge cut নেই
- Fill suggestion আবার simple — "X বসবে, click করলে add হবে, qty কমালে শুধু সেটাই হবে"
- ১০×১০ মতো product যদি fit না করে, স্পষ্ট কারণ দেখাবে (largest available slot vs needed size)
- নতুন alternative layouts panel: একজন প্রেস ডিজাইনার যেভাবে "আরেকটা combination try করি" ভাবেন, সেটা one-click
- কোনো new console error / regression নেই, আমি নিজে browser-এ verify করব
