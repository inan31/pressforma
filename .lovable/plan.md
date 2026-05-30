# Plan

## What I’ll fix
1. Make the Press Tray preview use the actual packed sheet size from the engine, not just the selected paper label.
2. Correct the right-side hidden/clipped area so the full packed layout is visible.
3. Recheck leftover-slot rendering and per-job visual counts against the actual packed sheet.

## Changes

### 1. Use actual packed sheet dimensions in `SheetPreview`
In `src/pages/PressTray.tsx`:
- Stop using `sheet.w` / `sheet.h` as the drawing canvas size inside `SheetPreview`.
- Use `currentSheet.stockW` and `currentSheet.stockH` (or `result.chosenStock`) for:
  - SVG width/height
  - zoom scale calculation
  - gripper band sizing
  - empty-band / leftover-slot calculations
  - top dimension label
- Keep the selected paper dropdown label unchanged, but make the visual preview follow the real chosen orientation.

### 2. Fix clipping on the right side of the preview
In `src/pages/PressTray.tsx`:
- Recalculate all preview overlays from the same actual sheet dimensions so nothing is drawn outside the SVG.
- Ensure strip leftover rectangles and placements share one coordinate space.
- Keep the preview container scrollable for zoom, but remove the false “stuck” feeling caused by off-canvas rendering.

### 3. Validate the visual data shown in the preview
In `src/pages/PressTray.tsx`:
- Confirm the `upsPerSheet` values shown below the preview match what is visually possible on the displayed sheet.
- Keep only one label per job if needed, but make sure the visible layout no longer hides part of the packed result.
- Recheck the dashed leftover-slot layer after the coordinate fix so internal blank areas appear in the correct location.

## Technical details
- File to update: `src/pages/PressTray.tsx`
- No backend or database changes.
- No change to pricing, combo logic, sheet count logic, or tray rules.
- This is a preview/rendering fix only: the main target is the mismatch between selected paper dimensions and the engine’s actual packed stock orientation.

## Expected outcome
- The right side of the sheet will stop disappearing.
- The full packed layout will be visible instead of looking cut off.
- The preview will match the real packing result and feel stable for users.