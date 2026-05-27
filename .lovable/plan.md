## Goal
Make voice sharing and source file sharing work from the product display page, not the product editor.

## What I’ll change
1. Update the product display page to use the existing share composer for voice items so the share dialog actually opens there.
2. Replace direct native share calls for source files on the product display page with the same composer-based flow used elsewhere.
3. Update bulk and selected source-file sharing on the display page so uploaded files and external links both go through one consistent share dialog.
4. Verify the display page no longer falls back straight to copy/download for these actions unless the user explicitly chooses those buttons in the composer.

## Technical details
- File to update: `src/pages/ProductDetailPage.tsx`
- Likely fixes inside that file:
  - Render `ShareComposer` using the existing `composer` state already defined in the page.
  - Change `SourceFileRow` from `shareNative(...)` to a callback that opens `ShareComposer`.
  - Refactor source-file section helpers (`shareList`, single-file share) to build `ShareItem[]` and pass them to the composer.
  - Keep download buttons as download-only; only share buttons will open the composer.
- No backend or database changes needed.

## Expected result
- On the main product display page, tapping Share on a voice opens the share dialog.
- On the main product display page, tapping Share on a source file opens the share dialog.
- Selected Share / bulk Share for source files on the display page also open the same dialog instead of immediately copying text or downloading files.