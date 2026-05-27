## Plan

1. Fix vendor media descriptions showing in the public vendor popup
- Update the public vendor modal in `src/pages/ProductDetailPage.tsx` so each vendor image/video card renders its own saved caption under the media.
- Extend the existing public media info rendering to support vendor media types as well, so image/video descriptions and attachments both appear consistently.
- Keep the current admin-only visibility pattern intact for attachments if that is already expected there, but ensure caption text itself always shows when saved.

2. Make the vendor popup mobile-compatible with a 2-column layout
- Change the vendor media grid in the public popup from single-column on mobile to 2 small cards side-by-side, matching your request.
- Reduce media card height and use containment/aspect rules so oversized images no longer dominate the screen on phones.
- Keep controls usable on touch devices and prevent content overflow inside the popup.

3. Align admin vendor media cards with the same compact mobile layout
- Update `src/components/admin/managers/VendorQuoteManager.tsx` so vendor media cards also use a tighter 2-column mobile layout instead of large full-width cards.
- Preserve the description textarea and attachment area while making the overall card smaller and more balanced on phones.
- Ensure caption save behavior still works after the layout update.

4. Validate the exact reported issues
- Check that a saved description like “hello vai” appears in the vendor media view after reload/refetch.
- Check that mobile vendor popup cards render two per row and no longer appear excessively large.

## Technical details
- Likely files:
  - `src/pages/ProductDetailPage.tsx`
  - `src/components/admin/managers/VendorQuoteManager.tsx`
- No database migration is needed.
- This is a frontend-only fix focused on rendering and responsive layout.