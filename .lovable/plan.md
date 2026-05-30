## Problem

Looking at the screenshot:
1. Labels overflow rectangles — "প্রেসক্রিপশন ..." spills past the right edge, looks messy.
2. Same name repeats on every box (cluttered) — should only show the product name once per group, or use a clipped/cleaner style.
3. No way to zoom in/out to inspect the layout — user wants pinch / wheel / button zoom.

Only the `SheetPreview` component in `src/pages/PressTray.tsx` needs to change. No business logic, no engine changes.

## Changes

### 1. Fix label rendering (no more overflow)
- Wrap each rectangle's text in an SVG `<clipPath>` so text physically cannot escape the box.
- Reduce font size formula and add ~4px horizontal padding before truncation.
- Show product name on **the first/largest rectangle of each color group only**; other rectangles of the same group just show a small `n×` count or stay clean. This stops the visual repetition.
- Add `<title>` tooltip on each rect so hovering shows the full name + ups/sheet.

### 2. Add zoom in/out
- Add zoom state (`zoom`, default `1`, range `0.4`–`3`).
- Place SVG inside an `overflow-auto` scrollable container with fixed visible size (e.g. `max-h-[480px]`).
- Multiply the existing `scale` by `zoom` when sizing the SVG.
- Controls (top-right of preview):
  - `–` button (zoom out by 0.2)
  - percentage label (click to reset to fit / 100%)
  - `+` button (zoom in by 0.2)
  - "Fit" button (resets to 1)
- Wheel zoom: `onWheel` with `ctrlKey` or pinch-to-zoom on trackpad adjusts zoom (preventDefault).
- Touch pinch: simple two-finger distance tracking on `onTouchMove` to update zoom (mobile pinch).

### 3. Safety
- No changes to `calcCombo`, presets, papers, or any other component.
- No prop signature changes outside `SheetPreview`.

## Technical details

File touched: `src/pages/PressTray.tsx` only.

`SheetPreview` becomes:
- Local state `const [zoom, setZoom] = useState(1)`.
- `vw = W * baseScale * zoom`, `vh = H * baseScale * zoom`.
- For label dedup: compute `firstRectIdByJobId` once (the largest placement per jobId) — only that rect renders the name; the rest render nothing (still have hover `<title>`).
- ClipPath: `<defs><clipPath id={`clip-${i}`}><rect .../></clipPath></defs>`, text uses `clipPath={`url(#clip-${i})`}`.
- Wheel handler on the scroll container: if `e.ctrlKey` → `setZoom(z => clamp(z + delta, 0.4, 3))`; otherwise let scroll happen naturally.
- Touch pinch: track `lastDist` ref; on 2-finger move compute new distance and update zoom proportionally.

No new dependencies. No memory changes needed.