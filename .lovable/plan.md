## Goal
Remove the custom share popup from the product display page. When the user taps Share for voice or source files, it should go straight to the phone/browser native share sheet only.

## What I’ll change
1. Update `src/pages/ProductDetailPage.tsx` so voice share no longer opens `ShareComposer`.
2. Update the same page so source-file share also skips `ShareComposer` and goes directly to native share.
3. Keep download behavior separate: Download stays download, Share stays direct share.
4. Limit the change to the product display page only, since that is the page you’ve been emphasizing.

## Technical details
- Remove the display-page composer state/render path.
- Replace display-page share handlers with direct `shareNative(...)` calls.
- Use the same signed URLs / share text already being prepared for files and voice items.
- Do not touch editor share UI in this step.

## Expected result
- Tapping Share on a voice item opens the system share page directly.
- Tapping Share on a source file opens the system share page directly.
- No more extra popup with WhatsApp, Messenger, Email, Copy, or Download buttons on the product display page.