## Goal
Make product URLs cleaner as `/product/<product-name>` and fix the stale-update problem so product edits show immediately when you leave and re-enter, without needing a manual refresh.

## What I’ll change

### 1. Clean up product URL generation
- Update product links so every product card routes to `/product/<slug>` using only the product slug/name format.
- Review the product editor slug flow so saving a product always keeps a valid clean slug.
- Add a safe fallback only where needed so existing products without a slug do not break.

### 2. Make product detail loading more reliable
- Improve the product detail query so it can resolve products more safely from the route value.
- Keep routing compatible with current links while normalizing everything toward the clean `/product/<product-name>` structure.

### 3. Fix stale data after editing a product
- After product save, invalidate the public-facing query keys too, not just the admin ones.
- Refresh the cached data for:
  - product detail page
  - product lists/search/category pages
  - related product media where needed
- This should remove the current behavior where changes appear only after a hard refresh.

### 4. Fix stale data from nested product managers
- Review the managers used inside product edit flow (specs, notes, videos, vendor data, source files).
- Add the same public-query refresh pattern there so edits inside those sections also show immediately on the product page.

### 5. Tighten navigation flow after save
- Check the current post-save redirect behavior and make sure it lands in a state where the newest data is shown consistently.
- If needed, update the redirect/cache flow so going out and back in does not show old cached content.

## Technical details
- Files likely involved:
  - `src/components/marketplace/ProductCard.tsx`
  - `src/hooks/useProducts.ts`
  - `src/pages/admin/ProductEditor.tsx`
  - `src/components/admin/managers/SpecManager.tsx`
  - `src/components/admin/managers/NotesManager.tsx`
  - `src/components/admin/managers/VideoManager.tsx`
  - `src/components/admin/managers/SourceFileManager.tsx`
  - `src/components/admin/managers/VendorQuoteManager.tsx`
- No database migration is needed.
- Root cause found:
  - public pages use different React Query keys than the admin editors invalidate
  - app-level query cache keeps data fresh for 5 minutes, so old values persist until refresh unless those keys are invalidated properly

## Expected result
- Product URLs become clean and consistent.
- After editing a product or its related sections, the updated content appears immediately when reopening the product.
- Fewer “looks unchanged until refresh” problems across the product flow.