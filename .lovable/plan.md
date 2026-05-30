
# Press Tray — Phase 2 & 3

## Phase 2 — Alternative layout brain

A. **Same-paper rearrangements** — same jobs, ৩-৫টা ভিন্ন arrangement (big-first, small-first, area-desc, qty-desc, forced rotate on/off)। প্রতিটার জন্য: totalSheets, utilizationPct, cost, mini-preview thumbnail।

B. **Better-paper hints** — `buildAlternatives`-কে `fits-all` case-এও কাজ করানো হবে (এখন শুধু unfitted case-এ চলে)।

C. **Ranking** — sheets-asc → cost-asc → utilization-desc, top 4।

D. **UI** — right column-এ "বিকল্প সাজানো" panel:
   - "X শিট · Y% usage · ৳Z" headline
   - mini SVG thumbnail (~80×60px)
   - "এটা প্রয়োগ করুন" button → jobs state re-order

## Phase 3 — Preview intelligence

E. **Always-visible dimension badge** — বড় slot-এ (~>80px) inline ছোট `W″×H″` badge — hover দরকার নেই।

F. **Largest free area highlight** — সবচেয়ে বড় খালি slot subtle pulse animation দিয়ে highlight।

G. **Per-sheet legend chip** — multi-sheet হলে sheet navigator-এর নিচে "এই শিটে: VCard ×40, Fill ×20" দেখাবে।

## Technical details

### New files
- `src/lib/combo/layoutVariants.ts` — generates variants via job ordering / rotation permutations, dedupes by sheets+ups signature.

### Edited files
- `src/lib/combo/alternatives.ts` — extend to emit also when `unfitted.length === 0` (just better-paper suggestions).
- `src/pages/PressTray.tsx`:
  - New `LayoutVariants` panel (right column, below stats)
  - `MiniSheetPreview` sub-component (small colored rects, no labels)
  - Apply handler re-orders `jobs` state
  - `SheetPreview`: inline dim badge on big slots, pulse on largest slot, per-sheet legend

### Variant algorithm
```
strategies = [
  jobs as-is,
  sort by pieceW*pieceH desc,
  sort by qty desc,
  sort by max(pieceW,pieceH) desc,
  forced rotate=true,
  forced rotate=false,
]
for each: run calcCombo
key = `${totalSheets}|${perJob.map(p=>`${p.job.id}:${p.upsPerSheet}`).join(',')}`
dedupe by key, keep top 4 by sheets asc + util desc
```
Skip variants identical to current. Cost via existing `compareCost`.

### Largest-slot highlight
```
const largest = visibleSlots.reduce((b,s) => s.w*s.h > b.w*b.h ? s : b, visibleSlots[0]);
// add subtle CSS animation on that <rect>
```

## Expected result

- "বিকল্প সাজানো" panel right column-এ — one-click apply
- বড় খালি slot-এ dimension সবসময় দেখাবে
- Largest free area pulse-এ highlight হবে (press operator চোখে পড়বে)
- Multi-sheet হলে per-sheet legend chip দেখাবে
- কোনো regression নেই, build clean, browser-এ verify

## Not in this phase
- Job-chip cleanup (Phase 4) আর full QA loop (Phase 5) পরের turn-এ।
