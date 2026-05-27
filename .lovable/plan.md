## Goal
Make the public product page fully mobile-friendly and remove the congested share UI problems you showed in the screenshots.

## What I’ll change

### 1) Simplify media section actions for mobile
- Remove the always-visible `All Share` action from the media section.
- Keep `All Download` always visible.
- Show `Selected Share` and `Selected Download` only after at least one item is selected.
- Add a clear `Cancel` button when selection mode is active so unselected/accidental selection can be exited fast.
- Force the action buttons to wrap onto a new line on mobile so they never squeeze into one row.
- Reduce button density and spacing so the toolbar no longer feels congested.

### 2) Fix video/source share errors (`Can't send empty message`)
- Update share logic so it never calls native share with empty text and no valid files.
- For uploaded videos/files, only share once a valid signed/downloadable URL exists.
- For link-based items, pass a proper text payload with fallback labels/URLs.
- Add guards/toasts for “link still preparing” instead of letting broken share requests go through.

### 3) Clean up per-item controls on mobile
- Rework overlay action buttons so they don’t crowd thumbnails.
- Keep only the necessary item actions visible.
- On mobile, allow controls to drop below or stack more naturally when needed instead of overlapping artwork.
- Preserve per-image/video share where it makes sense.

### 4) Fix vendor section behavior
- Remove the share button from vendor cards in the main product page.
- Keep vendor sharing only where it makes sense inside the vendor details content (notes/media), not on the vendor card header.
- Fix vendor dialog width/overflow so it stays locked to the phone width with no sideways scroll / zoom-like behavior.
- Make vendor media grids and header controls wrap properly on mobile.

### 5) Fix notes and source-files mobile actions
- Apply the same simplified action pattern there too:
  - no `All Share`
  - always keep the main default action compact
  - show selected-only actions only when something is selected
  - include `Cancel` while selection is active
- Fix source file share payloads so they share correctly without empty-message errors.

### 6) Mobile hardening pass
- Review the whole `ProductDetailPage.tsx` layout for:
  - button wrapping
  - action overflow
  - section header crowding
  - dialog width constraints
  - accidental horizontal scrolling
- Keep everything inside the viewport at 384px width.

## Files to update
- `src/pages/ProductDetailPage.tsx`
- Possibly `src/utils/share.ts` only if a small fallback fix is needed for empty-share protection.

## Technical details
- Use existing `shareNative` and `joinShareText` helpers.
- Prefer real file shares for uploaded assets and text shares for external links.
- Add defensive checks so `navigator.share` is never called with an invalid/empty payload.
- Keep styling within the existing design tokens and current component system.
- No admin editor changes, no database changes, no backend changes.

## Validation
After implementing, I’ll verify:
- no TypeScript errors in the touched code
- no empty-share errors for video/source file actions
- no horizontal overflow in vendor modal on mobile
- toolbar buttons wrap correctly and selection mode shows `Cancel` properly