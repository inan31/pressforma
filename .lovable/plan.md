## Goal
Fix the product display page so:
1. Source file Share stops triggering downloads.
2. Voice Share stops failing with unsupported audio formats as much as possible.

## What I’ll change
1. Update `src/pages/ProductDetailPage.tsx` source-file share flow so display-page Share uses direct native text/link sharing instead of trying to attach remote files that the browser keeps falling back from.
2. Keep upload files and drive links on the display page on one consistent share path: share sheet opens immediately with product/file text + link, not download fallback.
3. Update display-page voice sharing to detect unsupported recorded formats and avoid sending bad attachments to apps like WhatsApp.
4. Update recorder/save logic for future voice recordings to prefer a more compatible audio format when the browser supports it.

## Root cause
- **Source files on display page:** the current display-page flow calls `shareNative()` with remote file URLs. In that utility, if the browser cannot share the fetched files, it falls back to download. That is why tapping Share becomes download.
- **Voice files:** recorded voices are commonly saved as `audio/webm` on many phones/browsers. Apps like WhatsApp often reject those as unsupported, even though playback inside the app works.

## Technical details
- Files to update:
  - `src/pages/ProductDetailPage.tsx`
  - `src/utils/share.ts`
  - `src/components/admin/VoiceRecorder.tsx`
  - possibly `src/components/admin/managers/VoiceManager.tsx` if filename/mime normalization needs to match the recorder change
- Planned implementation:
  - Add a reliable **text/link-only native share path** for display-page source files so Share never degrades into download there.
  - Change display-page source-file share handlers (`shareOne`, `shareList`) to use that reliable path.
  - Improve `shareNative()` so file-share fallback behavior is more explicit and does not masquerade as a successful share when the browser really cannot share that file type.
  - Prefer more compatible recorder MIME candidates before `webm`, and preserve correct filename extensions.
  - For existing voice files already stored as `webm`, share the signed link text instead of attaching the unsupported file when needed.

## Expected result
- On the product display page, tapping Share on any source file opens the system share sheet instead of downloading.
- Bulk source-file share on the display page also opens the share sheet instead of downloading.
- Voice share will stop sending unsupported `webm` attachments where they break, and future recorded voices will use a more compatible format whenever the browser allows it.