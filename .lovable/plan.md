# Phase 4 Plan — Sheet Editor: Final Polish

ভাই, Phase 1–3 দিয়ে editor অনেকটা production ready। Phase 4 হলো **শেষ stage** — এর পরে আর কোনো structural phase লাগবে না, শুধু bug fix / feedback-based tweak থাকবে (নিচে "এর পরে কী" দেখো)।

## লক্ষ্য (User-facing)

1. **Auto-arrange Suggestion** — "Suggest" button: existing cost engine চালিয়ে optimal layout preview, side-by-side comparison, Apply/Cancel।
2. **Undo / Redo** — Ctrl+Z / Ctrl+Y এবং toolbar buttons। সব placement-changing action history-তে যাবে (add, move, rotate, delete, lock, fill-row, suggestion-apply, template-load)।
3. **Keyboard shortcuts** — Arrow keys (1px / Shift=10px nudge), R (rotate), L (lock), Delete, Ctrl+A (select all), Ctrl+D (duplicate selected), Esc (deselect)। Help modal "?" দিয়ে।
4. **Cloud-synced templates** — localStorage-এর পাশাপাশি Lovable Cloud-এ optional save (user logged in হলে)। অন্য device থেকে access।
5. **Real mobile touch polish** — pinch-zoom canvas only, two-finger pan, larger 36px touch targets, long-press = context menu (rotate/lock/delete), bottom-sheet collapsible toolbar।
6. **Cut-plan PDF v2** — operator-friendly: bigger cut numbers, color-coded pieces by product, "cutting machine guide" page (each cut listed with measurement from sheet edge, not relative)।
7. **Job integration polish** — saved layout auto-restore যখন user same job reopen করে; cost engine output থেকে "Open in editor" pre-fills placements।

## ফাইল পরিকল্পনা

### নতুন
- `src/lib/sheet-editor/history.ts` — undo/redo stack (max 50 entries), debounced snapshot, applies SheetState snapshots।
- `src/lib/sheet-editor/autoArrange.ts` — existing `calcCombo` → Placement[] converter; returns `{placements, utilization, sheetCount}`।
- `src/lib/sheet-editor/keyboard.ts` — pure shortcut → action mapper।
- `src/lib/sheet-editor/cloudTemplates.ts` — Supabase CRUD wrapper (list/save/delete), graceful fallback if not logged in।
- `src/components/sheet-editor/SuggestionPreview.tsx` — modal: current vs suggested mini-SVGs + stats + Apply/Cancel।
- `src/components/sheet-editor/ShortcutHelp.tsx` — "?" modal listing all shortcuts (bilingual)।
- `src/components/sheet-editor/MobileToolbar.tsx` — bottom-sheet collapsible toolbar, sub-`lg` viewport only।
- `src/components/sheet-editor/PieceContextMenu.tsx` — long-press / right-click menu।
- `supabase/migrations/<ts>_sheet_templates.sql` — `sheet_templates` table (user_id, name, payload jsonb, created_at) + RLS + GRANTs।

### Edit
- `src/components/sheet-editor/SheetEditor.tsx` — hook into history, keyboard, mobile toolbar, suggestion modal, context menu, restore-on-mount।
- `src/components/sheet-editor/TemplateMenu.tsx` — "Local" / "Cloud" tabs।
- `src/lib/sheet-editor/pdfExport.ts` — v2 layout: product color legend, absolute-from-edge cut measurements, separate "Operator Guide" page।
- `src/pages/Job.tsx` — `onOpenInEditor` pre-fill, persist last layout per-job (localStorage key includes job id)।

কোনো single-job mode, cost engine, presets — untouched।

## Technical Details

### History (Undo/Redo)
- `useHistory<SheetState>()` hook: `{state, set, undo, redo, canUndo, canRedo, push}`।
- Mutating actions call `pushHistory(prev)` before state update; debounced 300ms for drag (single snapshot per drag, not per pixel)।
- Stack capped at 50; oldest dropped। Redo cleared on new branch।
- Ctrl+Z / Cmd+Z / Ctrl+Y / Cmd+Shift+Z।

### Auto-arrange
- Button visible only in `mode==='multi'` with ≥1 product।
- Calls `calcCombo(products, sheet, gripper)` (existing)। Convert combo strips → Placement[] using strip x/y/w/h + product mapping।
- `SuggestionPreview` shows two mini-SVGs (current, suggested) + utilization %, sheets-needed delta, est. cost diff।
- Apply commits via single history push (undo restores previous)। Cancel discards।

### Keyboard
- Bind global `keydown` while editor mounted; ignore when focus is in input/textarea।
- Help modal lists shortcuts, opens on "?" or "Help" toolbar button।

### Cloud Templates
- Table:
  ```sql
  CREATE TABLE public.sheet_templates (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name text NOT NULL,
    payload jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  );
  GRANT SELECT, INSERT, UPDATE, DELETE ON public.sheet_templates TO authenticated;
  GRANT ALL ON public.sheet_templates TO service_role;
  ALTER TABLE public.sheet_templates ENABLE ROW LEVEL SECURITY;
  CREATE POLICY "own templates" ON public.sheet_templates
    FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  ```
- `cloudTemplates.ts`: graceful — if `supabase.auth.getUser()` null, hides Cloud tab। Errors → toast।
- `TemplateMenu` tabs: "এই Device" (localStorage) / "Cloud" (Supabase)।

### Mobile Polish
- Detect `<lg` viewport → render `MobileToolbar` (bottom sheet, collapsible chevron)।
- Touch targets bumped to 36px min via wrapper padding (not visual change)।
- Long-press 500ms on piece → `PieceContextMenu` (Rotate / Lock / Duplicate / Delete)।
- Pinch only on canvas SVG (already from Phase 3); page-zoom blocked।

### PDF v2
- Page 1: visual diagram (existing v1)
- Page 2 NEW: "কাটিং গাইড / Cutting Guide" — numbered list with absolute measurement from sheet's top-left edge for each cut, plus piece labels affected by that cut। Color swatch beside product names।
- Color palette: 8 distinct hues cycled per product।

### Job Integration
- localStorage key `sheetEditor.lastLayout.<jobId>` saves current placements on every commit।
- On editor mount with matching jobId + sheet size, prompt: "আগের layout পাওয়া গেছে — restore করব?"।
- Cost engine result already has combo → "Open in Editor" button on cost screen pre-fills।

## Validation

- Place 3 pieces → Ctrl+Z thrice → empty → Ctrl+Y thrice → restored
- Arrow keys nudge selected by 1px / Shift=10px
- Suggest button on 4-product job → preview shows higher utilization → Apply → undo restores manual
- Login → save template to Cloud → logout → login on different account → not visible (RLS)
- Mobile 380px: bottom toolbar collapses, long-press shows menu, pinch zooms canvas not page
- PDF export → 2 pages, page 2 has absolute measurements from sheet edge
- Reopen same job → restore prompt appears → accept → layout intact

## Out of Scope (deferred / never)

- Multi-sheet jobs (separate Phase if ever needed)
- Real-time multi-user collaboration
- DXF / SVG plotter export
- AI-based layout optimization
- Print-shop ERP integration

## এর পরে কী? (Will there be more stages?)

**না ভাই, Phase 4 শেষ structural phase।** এর পরে শুধু থাকবে:
- Bug fixes (user feedback অনুযায়ী)
- Small UX tweaks (color/spacing/wording)
- Performance tuning যদি sheet 100+ pieces হয়

বড় কোনো নতুন capability লাগলে সেটা আলাদা feature হিসেবে আসবে (যেমন multi-sheet jobs বা plotter export) — সেগুলো এই Sheet Editor scope-এর বাইরে।

## প্রশ্ন (approve করার আগে)

1. **Cloud templates** এখনই ঢুকাব নাকি শুধু localStorage রাখব? (Cloud মানে DB migration + RLS, user login করতে হবে template sync-এর জন্য)
2. **Undo/Redo limit** 50 enough, নাকি বেশি/কম চাও?
3. **PDF Page 2 (Operator Guide)** আলাদা page-এ চাও নাকি একই page-এ table আকারে?
