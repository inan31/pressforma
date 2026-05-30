# Plan

## What I’ll fix
1. Update the Press Tray sheet preview so the blank white areas inside the sheet are rendered as intentional leftover slots, not as broken/cut-off space.
2. Improve the preview container sizing/scroll behavior so the full sheet stays understandable when content changes.
3. Add route scroll reset so moving between pages doesn’t preserve a bad previous scroll position.

## Changes

### 1. Render internal leftover slots in the sheet preview
In `src/pages/PressTray.tsx`:
- Use `result.strips` from the guillotine layout, not only `placements`.
- For each strip, calculate the unused right-side area and draw it as a subtle dashed/shaded rectangle.
- Keep the existing bottom empty-band hint, but separate it from these internal strip leftovers.
- Only show helper text when there is enough visual space; otherwise show the shaded box only.

### 2. Fix preview container UX so it stops feeling stuck
In `src/pages/PressTray.tsx`:
- Refine the preview wrapper height rules so the SVG has enough visible space when jobs are added.
- Keep overflow available for zoomed sheets, but prevent the container from visually “trapping” the layout.
- Align the preview from the top and ensure the current sheet remains fully legible at default zoom.

### 3. Reset page scroll on route changes
Add a small `ScrollToTop` component and mount it under the router in `src/App.tsx`.
- This prevents carrying over old scroll positions between routes.
- It removes the “next part/page is stuck below” feeling when navigating back to `/tray`.

## Technical details
- Files to change:
  - `src/pages/PressTray.tsx`
  - `src/App.tsx`
  - new `src/components/ScrollToTop.tsx`
- No backend or database changes.
- No change to sheet count or combo/tray business logic.
- No change to fill-empty-space calculation; only the preview and page scroll UX are being corrected.

## Expected outcome
- The white right-side gaps inside the sheet will appear as valid leftover space.
- The preview will no longer look cut off when combinations like the screenshot are added.
- Returning to the page or switching routes won’t preserve a confusing scroll position.