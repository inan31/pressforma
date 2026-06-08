# Phase 3 Plan — Sheet Editor Power Tools

ভাই, Phase 2-তে hints/cuts/snap/measurements/quick actions দাঁড়িয়ে গেছে। Phase 3-এর লক্ষ্য: editor-কে **production-grade** করা — যাতে press operator আসলে কাজে লাগাতে পারে, layout save করে আবার ব্যবহার করতে পারে, এবং cutting machine-এ একটা প্রিন্টযোগ্য plan নিয়ে যেতে পারে।

## লক্ষ্য (User-facing)

1. **Zoom + Pan** — বড় sheet-এ (25×38″) ছোট ভিজিটিং কার্ড দেখা কঠিন। Ctrl/pinch দিয়ে zoom, drag দিয়ে pan, "Fit" button।
2. **Rubber-band selection** — খালি জায়গায় mouse/touch drag করে rectangle, ভেতরের সব pieces select।
3. **Saved layouts (templates)** — পুরো sheet layout নাম দিয়ে save করা যাবে, পরে এক ক্লিকে load। localStorage-এ।
4. **Cut-plan PDF export** — Sheet diagram + numbered cut sequence + per-piece dimensions + paper info, A4 PDF — operator-এর হাতে দেওয়ার জন্য।
5. **Auto-arrange suggestion** — একটা button: "Suggest layout" → existing cost engine call করে preview দেখাবে, user "Apply" করলে current state replace হবে (suggestion-only, default নয়)।
6. **Per-piece lock** — selected piece-এ lock toggle, locked pieces drag/delete হবে না (accidental move prevent)।
7. **Mobile polish** — pinch-zoom canvas only, two-finger pan, larger touch targets, bottom-sheet toolbar।

## ফাইল পরিকল্পনা

### নতুন
- `src/lib/sheet-editor/templates.ts` — save/load/delete templates from localStorage (key: `sheetEditor.templates`)। Shape: `{id, name, sheetW, sheetH, gripper, products, placements, createdAt}`।
- `src/lib/sheet-editor/pdfExport.ts` — pdf-lib দিয়ে A4 page render: header (job info), sheet diagram (scaled), cut sequence list, footer (Sun Printing branding)। Optional: pdf-lib আগে থেকে install থাকলে use, না থাকলে jspdf fallback।
- `src/lib/sheet-editor/zoomPan.ts` — viewport state helpers (clamp, fit-to-sheet, zoom-around-point)।
- `src/components/sheet-editor/ZoomControls.tsx` — +/- buttons + percent indicator + Fit button।
- `src/components/sheet-editor/TemplateMenu.tsx` — dropdown: Save current / Load saved / Delete।
- `src/components/sheet-editor/SuggestionPreview.tsx` — modal: side-by-side current vs suggested + Apply/Cancel।

### Edit
- `src/components/sheet-editor/SheetEditor.tsx` —
  - viewport state (`zoom`, `panX`, `panY`)
  - SVG transform group wraps everything
  - wheel + pinch + drag-pan handlers
  - rubber-band: empty-area pointerdown starts marquee → on up, intersects placements → setSelectedIdsState
  - `locked` flag on Placement guards drag/delete
  - Toolbar gets: ZoomControls, TemplateMenu, "Export PDF" button, "Suggest" button, Lock toggle for selected
- `src/lib/sheet-editor/types.ts` — `Placement.locked?: boolean`; `SheetTemplate` type
- `src/pages/Job.tsx` — pass `mode==='multi'` callback for "Suggest" that re-uses existing cost engine combo result

কোনো single-job mode, cost engine, presets, settings — আগের মতোই untouched।

## Technical Details

### Zoom / Pan
- Single `<g transform={`translate(${panX} ${panY}) scale(${zoom})`}>` wraps sheet+placements+overlays।
- Wheel + Ctrl: zoom around cursor (compute world point under cursor, adjust pan to keep it fixed)।
- Touch: pinch via 2-pointer distance ratio। 2-finger drag = pan।
- Zoom range: 0.25× – 5×। "Fit" sets zoom = wrapW / canvasW, pan = 0,0।
- Overlays (hints/cuts/measurements) stay sharp because they're SVG inside the transform; stroke-width compensated via `vectorEffect="non-scaling-stroke"`।

### Rubber-band
- Empty SVG pointerdown (left button only, no Shift) → start marquee at world coords (unproject pan/zoom)।
- Move → draw cyan dashed rect; on up, find placements whose rects intersect marquee → setSelectedIdsState।
- Shift held while finishing → additive (union with existing)।

### Templates
- localStorage `sheetEditor.templates`: array of `SheetTemplate`।
- Save dialog asks name (default = "Untitled YYYY-MM-DD HH:mm")।
- Load replaces current SheetState fully (with confirm if current has placements)।
- Sheet size mismatch warning: "এই template ১৮×২৩″ এর জন্য — তোমার বর্তমান কাগজ ২৫×৩৮″"। Allow load but show warning।

### PDF Cut-plan
- A4 landscape, 3 sections:
  1. **Header**: Job name, paper size, total sheets, gripper, date, Printingsun branding
  2. **Sheet diagram**: scaled to fit ~70% page width, all placements drawn with labels + cut lines + numbered cut order badges
  3. **Cut sequence table**: ordered list `1. H@5.25″ (full width) → 2. V@3.5″ (top region) → …`
  4. **Per-product summary**: product name, ups on sheet, total qty needed, sheets required
- Use existing pdf-lib (used elsewhere?) — check first; if absent use `jspdf` (already common in similar projects)। If neither, add `jspdf` (~50KB)।

### Auto-arrange Suggestion
- Button calls existing `calcCombo` with current products (qtyNeeded) + sheet — returns optimal `ComboResult`।
- Convert ComboResult strips → Placement[] (existing logic in fillAllocation.ts or similar)।
- Show side-by-side preview (current vs suggested) with utilization %, sheet count, cost diff।
- "Apply" → commit suggested placements (user can undo)। "Cancel" → close।
- Strictly opt-in — no auto-replacement।

### Per-piece Lock
- Toolbar: when selected, show Lock icon → toggles `placement.locked`।
- Locked: drag handler returns immediately, delete skips, but rotation/quick-actions still work (user explicit intent)।
- Render: small lock badge top-right of piece, slightly muted fill।

### Mobile Polish
- Canvas wrapper: `touch-action: none` already there (pinch handled in JS)।
- Toolbar: on `<lg` viewport, becomes scrollable horizontal strip; layer toggles + zoom + actions in single row।
- Hint badges + cut numbers: minimum readable size enforced via `vectorEffect`।
- Touch targets ≥ 32px even when zoomed out (compensate piece stroke + hit area)।

## Validation

- Sheet 25×38, place 1 visiting card → zoom in, drag-pan, fit button works
- Rubber-band: select 5 pieces, group rotate, group delete
- Save template "card-12up" → reset → load → identical layout
- Place 6 cards, export PDF → check cut order numbering matches on-screen
- "Suggest" button on 3-product job → preview shows different layout → Apply works, undo restores
- Lock a piece → drag attempt blocked → unlock → drag works
- Mobile (380px): toolbar scrolls, pinch zooms canvas only (page does not zoom)

## Out of Scope (later)

- Multi-sheet layouts (multiple sheets in one job)
- Real-time collaboration
- Cloud-synced templates (would need DB table + RLS)
- Advanced cut optimization (rotate-to-improve-guillotine auto-fix)
- DXF / SVG export for plotter

## প্রশ্ন (approve করার আগে)

1. **PDF library**: existing pdf-lib আছে কিনা check করব — না থাকলে jspdf (~50KB) add করব OK?
2. **Templates storage**: localStorage যথেষ্ট, নাকি future-proof করতে Lovable Cloud (Supabase) table এখনই বানাব? (Cloud = sync across devices but RLS + auth needed for editor route)
3. **Auto-arrange suggestion**: এই Phase-এ ঢুকাব, নাকি Phase 4-এ আলাদা feature হিসেবে? (Phase 3 already বড়)
