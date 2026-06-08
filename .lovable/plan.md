# Phase 2 Plan — Sheet Editor (Multi-Job Mode)

ভাই, Phase 1-এ manual drag-drop canvas, snap, rotate, undo/redo, live cost — সব দাঁড়িয়ে গেছে। Phase 2-তে user-কে "smart" করে তুলব: ফাঁকা জায়গা suggest করা, cutting-friendly arrangement বোঝানো, এবং দ্রুত placement helpers। কোনো auto-pack ফিরবে না — শুধু **suggestion + helper**, final control user-এর হাতেই থাকবে।

## লক্ষ্য (User-facing)

1. **Empty space hints** — ফাঁকা জায়গায় ghost rectangle দেখাবে: "এখানে ১টা ভিজিটিং কার্ড আঁটে — Tap to place"
2. **Cutting feasibility analysis** — guillotine cutter দিয়ে সরল straight-cut সম্ভব কিনা সেটা real-time check করে warning দেখাবে
3. **Cut line preview** — sheet-এর উপর dashed cut lines + cut order (1, 2, 3…) overlay
4. **Smart snap** — drop করার সময় নিকটতম placement-এর edge/corner-এ auto-align (magnetic snap)
5. **Quick actions** — "Fill row", "Fill column", "Mirror across sheet" — selected item নিয়ে এক-ক্লিকে duplicate করে শেষ পর্যন্ত ভরবে
6. **Multi-select + group ops** — Shift+click বা drag-rectangle, group move/rotate/delete
7. **Measurement overlay** — selected item-এর চারপাশে dimensions + gaps থেকে অন্য item/edge পর্যন্ত distance

## ফাইল পরিকল্পনা

### নতুন
- `src/lib/sheet-editor/emptySpace.ts` — sheet area থেকে placement subtract করে free rectangles বের করবে (sweep-line/maximal rectangle algorithm)। per-product "এখানে কয়টা আঁটবে" calculate করবে।
- `src/lib/sheet-editor/cuttingAnalyzer.ts` — placements থেকে guillotine cut tree বানানোর চেষ্টা করবে। সফল হলে cut sequence + line list রিটার্ন; ব্যর্থ হলে problematic placements highlight করবে।
- `src/lib/sheet-editor/snapping.ts` — magnetic edge/corner snap helpers (tolerance configurable)।
- `src/components/sheet-editor/EmptySpaceHints.tsx` — ghost rectangle overlay + click-to-place handler।
- `src/components/sheet-editor/CuttingOverlay.tsx` — dashed lines + numbered badges।
- `src/components/sheet-editor/QuickActionsBar.tsx` — Fill row / Fill column / Mirror / Distribute buttons (selection থাকলে দেখাবে)।
- `src/components/sheet-editor/MeasurementOverlay.tsx` — dimension lines + gap labels।

### Edit
- `src/components/sheet-editor/SheetEditor.tsx` —
  - state-এ `selectedIds: string[]` (array করব, single নয়)
  - rubber-band selection (mouse/touch drag on empty area)
  - new overlays mount, layer toggle (cut lines on/off, hints on/off, measurements on/off)
  - snapping integration drag-এর সময়
- `src/lib/sheet-editor/types.ts` — selection group, layer visibility flags
- `src/lib/sheet-editor/geometry.ts` — multi-rect bounding helpers, mirror utility

কোনো cost engine, single-job mode, presets, settings — কিছুই touch হবে না।

## Technical Details

### Empty space detection
Plane-sweep approach: sheet rectangle থেকে gripper zone + সব placements subtract করে maximal free rectangles list বানাব। প্রতি rectangle-এ available products (library থেকে) এর জন্য `floor(w/pw) * floor(h/ph)` calculate করে সবচেয়ে বড় fit suggest। Rotated fit-ও check করব। Output: `{rect, productId, count, rotation}[]`.

### Cutting analyzer
Recursive guillotine check: পুরো sheet একটা horizontal বা vertical straight line দিয়ে দু'ভাগে ভাগ করা যায় কিনা যেখানে কোনো placement কাটা পড়ে না — এভাবে recursively সব placement আলাদা না হওয়া পর্যন্ত। যদি possible: cut sequence return; যদি impossible: যেসব placement obstacle সেগুলোর id list।

### Snapping
Drag-এর সময় current rect-এর ৪টা edge ও ৪টা corner বনাম other placements + sheet edges + gripper edge — tolerance ৩mm-এর মধ্যে closest match-এ snap। Snap line visualize হবে (cyan)। Grid snap এখনো আগের মতো 0.125" থাকবে, কিন্তু magnetic snap priority পাবে।

### Quick actions
- **Fill row**: selected item-কে x-axis-এ duplicate, gap = current gap to next item (বা 0), যতক্ষণ sheet-এর ডান edge না আসে।
- **Fill column**: একই y-axis-এ।
- **Mirror**: sheet center-এর বিপরীতে copy।
- **Distribute**: 3+ selected হলে সমান gap-এ space।

### Multi-select
- Click empty area + drag → rubber-band rectangle, intersecting placements select।
- Shift+click → toggle individual।
- Group move = সব selected একসাথে translate (collision check group-wise)।
- Group rotate (R) = প্রতিটা item নিজের center-এ 90° (group center-এ নয় — cutting-friendly রাখার জন্য)।

### Layer toggle
Top-right floating toolbar: 👁 Hints | 👁 Cut Lines | 👁 Measurements — toggle state localStorage-এ save।

## Validation

- ১টা ভিজিটিং কার্ড place করে দেখব ghost hints বাকি জায়গায় আসছে কিনা
- ২টা mismatched item place করে cutting analyzer "non-guillotine" warning দেয় কিনা
- Drag করে snap কাজ করছে কিনা, snap line visible কিনা
- Fill row একটা item থেকে শুরু করে edge পর্যন্ত fill করছে কিনা
- Rubber-band select + group delete কাজ করছে কিনা
- Cost panel সব action-এ instant update হচ্ছে কিনা (existing bridge অপরিবর্তিত)

## Out of Scope (Phase 3-এ যাবে)

- Zoom/pan, mini-map
- Templates save/load library
- PDF cutting plan export
- Keyboard nudge with arrow keys (small QoL, যোগ করব চাইলে)
- Touch gesture pinch-zoom

## প্রশ্ন (approve করার আগে)

1. **Empty space hints**: শুধু "সবচেয়ে বড় fit" দেখাবে, নাকি প্রতিটা free rect-এ multiple product options dropdown?
2. **Cutting warning strictness**: non-guillotine layout-এ শুধু yellow warning, নাকি red block "save before continue"?
3. **Fill row/column**: gap auto-detect, নাকি user-কে একটা small input দেব ("gap: 2mm")?
