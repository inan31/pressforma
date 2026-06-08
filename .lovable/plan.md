# Recovery Plan — Sheet Editor "Simple Auto-Fill" Mode

ভাই, তোমার আসল চাওয়া পরিষ্কার বুঝেছি — আগের মতো simple flow চাই:

1. কাগজ select (e.g. 18×23)
2. Product click → **auto-fill, যত পিস ধরে সব বসে যাবে**
3. qty দিলে count auto-update ("৫০০ শিট লাগবে")
4. আরেকটা product add → **খালি জায়গায় auto-fill**
5. বসানো পিস **easy drag** করে এদিক-ওদিক সরানো যাবে, rotate/copy/delete হবে
6. সাইজ না মিললে toast: "এই কাগজে সম্ভব না"
7. সব advanced clutter (marquee, lock, suggestion, template, PDF, hints, cuts, measure, help, zoom) সরাও

## কাজ

### একটাই file edit
**`src/components/sheet-editor/SheetEditor.tsx`** — পুরোটা rewrite করব simple version-এ। বাকি কোনো file touch করব না।

### Core behavior change
- **Library preset click = auto-fill**: existing single-piece `placeNewPiece` সরিয়ে `autoFillProduct` — `findFreeSlot` loop চালিয়ে যতগুলো ধরে সব বসায়।
- **Custom add = auto-fill** একই behavior।
- **Right pane "+" button** = "একটা আরো বসাও" (existing behavior, polished)।
- **0টা বসলে toast.error** "এই কাগজে সম্ভব না — সাইজ মিলছে না"।
- **বসানোর পর toast.success** "৩টা বসানো হয়েছে → ৩৩৪ শিট লাগবে"।

### Toolbar reset — শুধু ৫ button
```
[↺ Undo] [↻ Redo] | [⟳ Rotate] [📋 Copy] [🗑 Delete]
```
Text label visible সব size-এ। বাকি সব hide।

### সরাবো (UI/import থেকে)
- Marquee selection (rubber-band) — পুরো logic, state, handlers
- Lock toggle, lock badge SVG, lock confirm dialog
- Layer toggles: Hints / Cuts / Measure
- Zoom controls + +/- buttons
- Suggest, Template, PDF export, Help, ShortcutHelp, SuggestionPreview, QuickActionsBar — import + JSX hide
- Obstacle amber stroke (cutting analyzer flag)
- Keyboard shortcuts: শুধু **Delete, R, Ctrl+Z, Ctrl+Y** রাখব। বাকি (L, D, ?, Ctrl+A, arrow nudge, Esc) সরাও।
- Multi-select (selectedIds[]) — single `selectedId` রাখব

### রাখব as-is
- Library cards (left pane) — preset list, custom add
- Right pane — qty input, ups, sheets-needed, color picker, finishing picker
- Drag with magnetic snap (snapping.ts থেকে — কাজ ভালো করে)
- Undo/Redo logic
- Empty area click → deselect (simple, no marquee)
- `comboBridge.ts`, `Job.tsx`, cost engine — কিচ্ছু touch না, calc untouched

### Delete করব না
`autoArrange.ts`, `pdfExport.ts`, `templates.ts`, `cuttingAnalyzer.ts`, `emptySpace.ts`, `ShortcutHelp.tsx`, `SuggestionPreview.tsx`, `TemplateMenu.tsx`, `ZoomControls.tsx`, `CuttingOverlay.tsx`, `EmptySpaceHints.tsx`, `MeasurementOverlay.tsx`, `QuickActionsBar.tsx` — file রেখে দেব। পরে চাইলে এক click-এ ফেরাব।

## ফাইল

- **Rewrite:** `src/components/sheet-editor/SheetEditor.tsx`
- **Untouched:** সব

## Validation

- Paper 18×23 → Prescription preset click → auto ২টা বসে, toast "২টা বসানো হয়েছে → ৫০০ শিট লাগবে" (qty 1000 হলে)
- Cash memo preset click → অবশিষ্ট জায়গায় auto-bসে
- একটা পিস drag → snap কাজ করে, drop হয়
- R press → rotate, conflict হলে original ই থাকে
- Delete press → silent মুছে, Ctrl+Z ফেরায়
- Big size add → toast "এই কাগজে সম্ভব না"
- Toolbar simple, ৫ button, label সহ
- Right pane qty change → sheets-needed live update

## Out of Scope

- Calculation logic, cost engine, Job.tsx — পরিবর্তন না
- Algorithm replace না — existing `findFreeSlot` দিয়েই auto-fill
- Advanced features delete করব না, শুধু hide

এই simple base stable হলে তুমি বলবে কোন feature actually দরকার — তখন একটা একটা করে polish করে আনব।
