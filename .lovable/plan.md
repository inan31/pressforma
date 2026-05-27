## Goal
Make any pasted URL in notes actually clickable, instead of showing only `youtube.com` / `facebook.com` chips or leaving the URL as plain text.

## What I’ll change

### 1. Replace the current hostname-chip behavior
- Remove the current note link strip behavior that converts detected URLs into small hostname chips like `youtube.com`.
- Stop relying on a separate clickable-strip under the textarea as the main experience.

### 2. Make note text render with real clickable URLs
- Add a small reusable renderer that:
  - keeps normal note formatting and line breaks
  - finds any `http://`, `https://`, or `www.` URL inside the note text
  - renders the full URL itself as a clickable `<a>` link
- This will make the exact pasted link clickable, which matches your requirement.

### 3. Apply it in both note areas
- **Internal notes** in `NotesManager.tsx`
- **Vendor notes** in `VendorQuoteManager.tsx`

For saved notes and edit views, I’ll make sure the user can still edit in textarea, but there is also a proper rendered preview / display where the actual links are clickable.

### 4. Fix the public/vendor note display too
- In `ProductDetailPage.tsx`, vendor notes are already shown as plain text in the dialog.
- I’ll update that note rendering so pasted URLs are clickable there as well.

## Files to update
- `src/utils/extractLinks.ts`
- `src/components/admin/managers/NotesManager.tsx`
- `src/components/admin/managers/VendorQuoteManager.tsx`
- `src/pages/ProductDetailPage.tsx`
- likely replace `src/components/admin/managers/NoteLinksStrip.tsx` with a proper inline note-content renderer, or remove its usage

## Technical details
- Build a reusable `renderTextWithLinks` / `LinkedText` helper component.
- URL detection will support:
  - `https://...`
  - `http://...`
  - `www....`
- Preserve line breaks using `whitespace-pre-wrap` or equivalent segmented rendering.
- Open links in a new tab with safe link attributes.
- Keep copy button behavior unchanged.

## Expected result
After this change, if you paste something like:

```text
https://www.youtube.com/watch?v=...
https://www.facebook.com/...
```

those exact full URLs will be visible and directly clickable wherever notes are shown.