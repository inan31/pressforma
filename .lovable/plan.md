# /job Multi-Mode — Manual Sheet Editor (Drag & Drop)

## ভাইয়ের সিদ্ধান্তের সাথে আমি সম্পূর্ণ একমত

আপনি ঠিকই ধরেছেন। একটা প্রেস অপারেটরের চোখ যেভাবে শিটে জায়গা বুঝে — কোন কোণে কী বসবে, কোনটা ঘুরিয়ে দিলে কাটিং সোজা হবে — সেটা algorithm দিয়ে নিখুঁত করা অনেক কঠিন এবং fragile। `calcCombo` যত strategy চালাই, কোনো-না-কোনো edge case-এ ভুল করে — যেমন এখন "আরো ভরতে পারেন" এবং ২+ আইটেম যোগ করার পর freeze হওয়ার সমস্যা।

**সিদ্ধান্ত:** Single-job mode (যা আছে) অপরিবর্তিত। Multi-job mode = সম্পূর্ণ নতুন manual canvas editor। Algorithm শুধু suggestion দিবে, decision ইউজারের।

---

## কী বানাবো

### ১. Sheet Canvas (মূল ক্যানভাস)
- শিট সাইজ আগে পছন্দ করবেন (paper picker আগের মতই)
- শিটটা একটা **rotate-able rectangle** — কোণায় ছোট ↻ বাটন, এক ক্লিকে ৯০° ঘোরে (portrait↔landscape)
- Gripper margin top-এ shade করা — drop block (visually clear "no-fly zone")
- Bleed/kerf gap visible — dashed lines

### ২. Product Library (বাঁ পাশে)
- Preset cards (Visiting card, Letterhead, Money receipt, …) + Custom size
- প্রতিটি card draggable; touch ও mouse দুটোই
- Card-এ size, color, mini icon

### ৩. Drop & Place
- Card drag করে canvas-এ drop → একটা পিস বসে
- পিস placement-এ:
  - **Snap to grid** (0.125" / 1mm) — fingers/mouse-এ neat alignment
  - **Snap to siblings** — adjacent edges magnet
  - **Snap to sheet edges** + gripper line
- পিস click করলে selection handles:
  - ↻ Rotate ৯০° / freeform angle (advanced toggle)
  - ✕ Delete
  - ⎘ Duplicate (এক ক্লিকে পাশে বসে)
  - **Fill row / Fill column** (auto-stack যতগুলো ধরে)
  - Qty badge (এই placement = কতটা; multi-up হলে auto-count)

### ৪. Error Feedback (আপনি যেটা চেয়েছেন)
- Drop করার সময় invalid হলে:
  - **Red outline + tooltip**: "এখানে বসবে না — জায়গা ৩×১০″, পিস ৩×১১″" / "শিট সাইজের বাইরে" / "gripper margin-এ"
  - Overlap হলে highlight which পিসের সাথে collision
- পিস gripper/edge ছুঁলে haptic-style border flash

### ৫. Live Cost (আপনার দাবি)
- প্রতি drop/move/rotate/delete-এ ডান পাশের CostPanel real-time আপডেট
- শিট সংখ্যা = `ceil(qty / placements-per-sheet)` per job
- Per-job: ups, sheets needed, paper cost, ink cost, finishing
- Grand total — animated change

### ৬. Cutting-Friendly Guidelines (অপারেটরের মাথা)
- **Auto cutting lines**: প্রতিটা পিসের গ্যাপে dashed cut line auto-draw
- **Cut order indicator**: ১, ২, ৩ — কোন cut আগে হলে guillotine-friendly, সেটা compute করে দেখাবে
- **Warning**: যদি placement এমন হয় যে একটা straight guillotine cut সম্ভব না (jigsaw হয়ে যায়) — হলুদ ⚠ "এই layout-এ X cuts লাগবে, simpler arrangement চাইলে suggestion দেখুন"
- নিচে ছোট link: **"Auto-arrange suggestion"** — পুরোনো algorithm এখানে শুধু optional helper, accept/reject ইউজারের

---

## আমার নিজস্ব suggest করা extra ফিচার (ইউজার হিসেবে যা চাই)

1. **Undo / Redo** (Ctrl+Z / mobile-এ ↶ button) — manual editing-এ life-saver
2. **Multi-select**: shift+click বা lasso → একসাথে rotate/delete/move
3. **Templates**: ভালো একটা layout বানানোর পর "Save as template" → পরে এক ক্লিকে recall
4. **Mirror/flip**: horizontal/vertical mirror বাটন
5. **Measurement overlay**: hover করলে selected পিস থেকে nearest edge/পিস পর্যন্ত distance দেখায় (inch/mm)
6. **Empty space highlighter**: টগল করলে remaining holes green-tint হয়ে দেখাবে — কোথায় কী ঢুকতে পারে চোখে পড়ে
7. **"Try fit" preview**: library থেকে card hover করলে canvas-এ ghost placement দেখায় valid spots-এ
8. **Lock placements**: একটা পিস lock করে দিলে accidental move হবে না
9. **Zoom & pan**: pinch/wheel zoom, drag pan — বড় শিটে precision-এর জন্য
10. **Keyboard nudge**: selected পিস arrow keys-এ 1mm move, shift+arrow = 10mm
11. **Export sheet image**: PNG/PDF — প্রেসম্যানকে পাঠানোর জন্য, cutting lines সহ
12. **Mobile-first touch UX**: long-press = pick up, drag, release = drop; tap = select; double-tap = rotate
13. **Job grouping**: same product-এর সব placements একটা job — color-coded, sidebar-এ count দেখায়
14. **Quick qty entry**: job-এ ক্লিক করে "এই product-এর মোট দরকার ৫০০টা" — auto বলে দেবে "এখন শিটে ১২টা আছে, ৪২ শিট লাগবে"
15. **Smart suggestions panel** (পুরোনো "আরো ভরতে পারেন"-এর সঠিক replacement): শূন্য holes detect করে বলবে "এখানে visiting card ২টা, money receipt ১টা fit হবে — যোগ করব?" — ১-click accept

---

## প্রযুক্তিগত পরিকল্পনা (technical)

### নতুন ফাইল
```text
src/lib/sheet-editor/
  types.ts              — Placement, SheetState, Action types
  geometry.ts           — overlap, snap, fits-in-slot helpers
  history.ts            — undo/redo stack
  cuttingAnalyzer.ts    — guillotine-feasibility checker
  exporter.ts           — PNG/PDF export

src/components/sheet-editor/
  SheetCanvas.tsx       — SVG canvas, zoom/pan, drop handler
  PlacementNode.tsx     — single piece (drag, rotate, select)
  ProductLibrary.tsx    — left panel (presets + custom)
  SelectionToolbar.tsx  — floating toolbar (rotate/dup/del/fill)
  CuttingOverlay.tsx    — dashed cut lines + warnings
  EmptySpaceHint.tsx    — green-tint toggle
  SuggestionsPanel.tsx  — smart fill suggestions
  MeasurementTooltip.tsx
```

### Job.tsx-এ পরিবর্তন
- `mode === 'multi'` হলে পুরো বর্তমান `MultiJobTrayInterface` + `FillMorePanel` + `StepLayout` block-এর জায়গায় নতুন `<SheetEditor>` render
- CostPanel-কে editor-এর `placements` থেকে aggregated `ComboJob[]`-এ map করে feed দিবো (existing cost engine reuse — break হবে না)
- Single-mode codepath অপরিবর্তিত

### Engine reuse
- `calcCombo` / `nestJobsGuillotine` শুধু "Auto-arrange suggestion" বাটনের পেছনে — main flow থেকে disconnected
- `measureFillCapacity` → suggestions panel-এ holes detect করতে reuse
- বর্তমান buggy "আরো ভরতে পারেন" auto-panel সরে যাবে → smart manual suggestion-এ replaced

### Drag & Drop library
- HTML5 DnD touch-এ দুর্বল; ব্যবহার করব **dnd-kit** (already React-friendly, touch sensor, pointer sensor, accessibility) — `bun add @dnd-kit/core @dnd-kit/utilities`
- SVG canvas নিজে handle করবে drop coordinates → snap → placement

### State model
```ts
type Placement = {
  id: string;
  productId: string;     // links to library entry (color, name, size)
  x: number; y: number;  // inches, top-left
  rotation: 0|90|180|270; // freeform later
  locked?: boolean;
};
type SheetState = {
  sheet: { w; h; rotation };
  gripper: number;
  placements: Placement[];
  products: ProductDef[]; // qty needed per product
};
```
All state in one reducer → easy undo/redo.

### Persistence
- LocalStorage auto-save (every change, debounced) → reload-safe
- "Save template" → named entries in localStorage

---

## Phasing (একসাথে সব না, কিন্তু পুরো ফিচার পাবেন)

**Phase 1 — Core editor (must-have):**
Canvas, library, drag-drop, rotate 90°, delete, snap, error feedback, live cost, undo/redo, mobile touch।

**Phase 2 — Cutting & smarts:**
Cutting lines, guillotine warning, empty-space hint, smart suggestions panel, "Try fit" ghost preview।

**Phase 3 — Power-user:**
Multi-select, templates, mirror, measurement overlay, lock, zoom/pan, keyboard nudge, PNG/PDF export।

পুরোনো buggy auto-pack code Phase 1 deploy হওয়ার আগেই multi-mode থেকে detach হবে — তাই আজকের freeze/empty-suggestion ব্যথা গায়েব হবে।

---

## যা **স্পর্শ করব না**
- Single-job mode (cutting, layout, cost — সব আগের মতো)
- Cost engine (`calcJobCost`, `paperCatalog`, `rates`, `finishing`)
- Settings, presets storage shape, paper picker
- Quotation, PDF quote, WhatsApp share

---

## প্রশ্ন (approve করার আগে দয়া করে জানান)

1. **Phase 1 দিয়ে শুরু করব?** নাকি একসাথে Phase 1+2 চান (সময় বেশি লাগবে কিন্তু একবারে complete experience)?
2. **Freeform rotation** (যেকোনো angle) চান নাকি শুধু 90° steps যথেষ্ট? (Cutting machine-এ 90° steps-ই practical, freeform cut করা কঠিন।)
3. **পুরোনো algorithm-based auto-pack** কি "Auto-arrange suggestion" button হিসেবে থাকুক (optional helper), নাকি পুরো বাদ?

আপনি OK বললেই Phase 1 implementation শুরু করব।
