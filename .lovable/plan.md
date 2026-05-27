## লক্ষ্য

Admin Product Editor-এর প্রতিটি প্যানেলে — Notes, Vendor Notes, Vendor Media, Media Attachments, Source Files — **per-item Share** + **section header-এ Share All / Selected Share + Download All / Selected Download** যোগ করব। সব কিছু আগের তৈরি করা `shareNative` (one-tap native share, desktop-এ auto-copy / download) ব্যবহার করবে।

## কোথায় কী যোগ হবে

### 1. `NotesManager.tsx` (Product → অভ্যন্তরীণ নোট)
- প্রতিটি `NoteCard`-এ কপি বাটনের পাশে **Share** বাটন — note text share করবে।
- উপরে section header বার যোগ:
  - "Share All" — সব note একসাথে এক text-এ join করে share।
  - "Selected Share" — checkbox দিয়ে selected note-গুলো share।
  - প্রতিটি card-এ select checkbox।

### 2. `VendorQuoteManager.tsx` → `NoteRow` (Vendor → নোট)
- প্রতিটি note-এ Share বাটন।
- নোট section header-এ "Share All" + Select-based "Selected Share" toolbar।

### 3. `VendorQuoteManager.tsx` → মিডিয়া section
- প্রতিটি `FullImage` / `VideoBlock` overlay-এ **Share** বাটন (Download-এর পাশে)।
- মিডিয়া section header-এ **Share All / Download All** + select mode → **Selected Share / Selected Download**।
- Video link/YouTube/Facebook হলে Share করবে শুধু URL text হিসেবে।

### 4. `MediaAttachmentsPanel.tsx` (প্রতি image/video-এর attachments)
- প্রতিটি attachment row-এ Share button (Download-এর পাশে)।
- Header-এ "Share All" (uploaded files → native share files; link types → joined text URLs)।

### 5. `SourceFileManager.tsx`
- ইতিমধ্যে per-row Share আছে — কিন্তু header-এ **Share All / Download All** নেই। যোগ করব।
- Select checkbox + "Selected Share / Selected Download" toolbar যোগ করব।

### 6. Shared helper
- `src/utils/share.ts`-এ ছোট helper `joinShareText(items: string[])` যোগ — clean `\n\n` separator সহ।
- Bulk file share-এর জন্য existing `shareNative({ fileUrls: [...] })` reuse — multiple URL একসাথে যাবে।

## UX নিয়ম

- Select mode সক্রিয় না হলে শুধু "Share All / Download All" দেখাবে।
- কোনো item select করলে toolbar বদলে যাবে — "X selected • Share • Download • Clear"।
- কোনো number/id input prompt কোথাও থাকবে না — শুধু native share sheet।
- Desktop fallback আগের মতোই: text → clipboard copy, files → auto-download।

## ফাইল পরিবর্তন
- edit: `src/components/admin/managers/NotesManager.tsx`
- edit: `src/components/admin/managers/VendorQuoteManager.tsx`
- edit: `src/components/admin/managers/MediaAttachmentsPanel.tsx`
- edit: `src/components/admin/managers/SourceFileManager.tsx`
- edit: `src/utils/share.ts` (joinShareText helper)

কোনো DB / RLS / schema change নেই — শুধু frontend।
