## Goal
Product display page-এ source file share আর voice share editor-এর মতো reliable করতে হবে, যাতে:
- source file share দিলে clipboard fallback না হয়ে consistent share path কাজ করে
- voice share-এ unsupported audio format issue কমে
- editor/display দুই জায়গায় আলাদা logic থেকে same bug repeat না হয়

## What I found
- **Editor source files** use `SourceFileManager.tsx` + `ShareComposer.tsx` and prepare signed/open URLs first, then share through one controlled composer flow.
- **Editor voices** use `VoiceManager.tsx` + `ShareComposer.tsx`; the share action is centralized and recorded audio is already being saved with extension mapping (`m4a` / `ogg` / `webm`).
- **Display page** (`ProductDetailPage.tsx`) bypasses that flow and calls `shareNative()` directly for source files and voices.
- Current `shareNative()` in `src/utils/share.ts` falls back to **clipboard text** when native file share fails or is unsupported. That matches your current problem: source file share shows **copy to clipboard** instead of the expected share behavior.
- Voice sharing is still vulnerable because old or unsupported recordings can end up as formats/apps reject, and the display page is not using the safer editor-style sharing path.

## Plan
### 1) Unify display-page source file sharing with the editor pattern
- Remove the current direct share behavior in `ProductDetailPage.tsx` for source files.
- Add a controlled share state there and open `ShareComposer` with prepared items, exactly like the editor does.
- For uploaded files, pass signed URLs as file attachments.
- For drive/link files, pass them as link items instead of trying to force file attachment behavior.

### 2) Unify display-page voice sharing with the editor pattern
- Replace the display page’s direct `shareNative()` voice call with the same share-composer flow used in `VoiceManager.tsx`.
- Build voice share items from signed URLs with correct filename + caption.
- This preserves a stable fallback path for apps that reject direct attachment sharing.

### 3) Tighten shared native share fallback behavior
- Adjust `src/utils/share.ts` so native file-share failure does **not** silently degrade into an ambiguous clipboard-only experience for these display-page flows.
- Keep clipboard as the last-resort fallback only when native text share itself is unavailable.
- Make the fallback path explicit and compatible with the composer-driven flow.

### 4) Verify voice format handling end-to-end
- Re-check `VoiceRecorder.tsx` and `VoiceManager.tsx` together so new recordings prefer compatible formats and filenames/extensions stay aligned.
- If needed, normalize MIME-to-extension mapping in one place to avoid future mismatch.

## Files to update
- `src/pages/ProductDetailPage.tsx`
- `src/utils/share.ts`
- `src/components/admin/managers/VoiceManager.tsx` (only if small extraction/reuse is needed)
- `src/components/admin/VoiceRecorder.tsx` (only if MIME mapping needs final alignment)

## Expected result
- Display page source file share opens the intended share flow instead of only copying text.
- Display page voice share follows the same reliable path as the editor.
- New voice recordings use the safest available format more consistently.
- Share behavior becomes consistent across editor and display, reducing repeated regressions.

## Technical notes
- I will **not** rewrite unrelated UI.
- I will target only the broken share paths.
- If there is duplicate share-item preparation logic, I may extract a tiny helper instead of leaving two separate implementations.