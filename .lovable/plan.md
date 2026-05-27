# Plan

## Exact problem
- **Display page source file share is still wrong** because `ProductDetailPage.tsx` is opening the custom **ShareComposer** modal instead of doing a direct share.
- **Voice share is still failing** because the shared file in your screenshot is **`.webm`** (`...-rec.webm`), and apps like WhatsApp are much stricter with audio attachments.
- So the real bugs are:
  1. **Wrong share flow on display page**
  2. **Wrong voice file format for sharing**

## What I will change

### 1) Rewrite display-page source file share from scratch
- Remove the **ShareComposer modal flow** from the display page source-file section.
- Replace it with a **direct one-tap share handler** that prepares the actual file/link and immediately opens native share.
- For uploaded source files, it will share the file itself.
- For drive/external links, it will share the link directly.
- If native file share is not available, fallback will be **download/open only**, not the current composer/copy flow.

### 2) Remove the extra share interface from display-page voice share
- Delete the display-page voice share composer flow as well.
- Make voice share button behave like a direct share action.
- No intermediate modal for display-page source files or voices.

### 3) Fix voice format to a WhatsApp-safe format
- Update recording/share logic so voice is prepared as **Ogg/Opus** when possible.
- If the browser records in `webm`/another unsupported format, convert it before saving/sharing so the shared file is not sent as `*.webm`.
- Make sure filename, extension, and MIME all match the actual audio format.

### 4) Handle existing old voice files too
- Old recordings that are already stored as `.webm` should not keep failing.
- I’ll add a share-time normalization path so existing voice files can be converted/prepared into a supported format before sharing.

## Files I will update
- `src/pages/ProductDetailPage.tsx`
- `src/components/admin/VoiceRecorder.tsx`
- `src/components/admin/managers/VoiceManager.tsx`
- `src/utils/share.ts`
- possibly a small new audio helper if needed for conversion

## Technical details
- `ProductDetailPage.tsx`: remove `ShareComposer` state/import/usage for display-page file/voice sharing and replace with direct native share handlers.
- `share.ts`: tighten file-share behavior so file sharing does not silently fall back into the wrong UX.
- `VoiceRecorder.tsx` / `VoiceManager.tsx`: normalize recorded audio to a supported shareable format, with correct extension/MIME.
- If browser-side conversion is required, I’ll add a focused helper for that instead of patching random logic in multiple places.

## Expected result after implementation
- Display page **source file share button will no longer open this modal interface**.
- Display page **source files will share directly**.
- Voice share will stop sending `webm` and will use a **supported audio format** for sharing.
- The broken “file not supported” voice problem should stop for both new recordings and old shared recordings where conversion is possible.