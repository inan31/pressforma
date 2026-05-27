## লক্ষ্য

সব জায়গায় শুধু **একটা Share button** — চাপ দিলেই ফোনের native share sheet খুলবে (WhatsApp / Messenger / Email / যেকোনো app — user ওখান থেকেই বাছবে)। কোনো number/id input নেই। Copy আলাদা button হিসেবে থাকবে।

## কী পরিবর্তন হবে

### 1. `src/utils/share.ts` — simplify
- `openWhatsApp`, `openMessenger`, `openEmail`, phone/messenger localStorage helpers — সব **মুছে** ফেলব।
- নতুন একটা helper রাখব:
  - `shareNative({ text?, title?, files? })` — `navigator.share` কল করবে। Mobile-এ system sheet খোলে (WhatsApp/Messenger/Email সব option আসে)।
  - Desktop / unsupported browser-এ fallback: text হলে clipboard-এ copy + toast; files থাকলে download হয়ে যাবে।
- `urlToFile`, `canShareFiles` helper রেখে দেব (media share-এ দরকার)।

### 2. `src/components/ShareMenu.tsx` → `ShareButton.tsx` (rewrite)
- Popover, Input, WhatsApp/Messenger/Email button — সব বাদ।
- শুধু একটা button: **Share** (icon + text)। চাপলেই `shareNative({ text, title })`।
- Props: `text`, `subject?`, `files?`, `className?`, `iconOnly?`।

### 3. `QuickSnippetsSection.tsx`
- প্রতিটি snippet card-এ এখন `<ShareMenu>` + `Copy` দুটো আছে → `<ShareButton>` + `Copy` দুটোই থাকবে (UI same)। শুধু behavior simple — Share চাপলে সরাসরি system sheet।

### 4. `QuickMediaSection.tsx`
- প্রতিটি tile-এ `handleWA` (যেটা `prompt()` দিয়ে number চাইত) সরাব। বদলে `shareNative({ text: caption, files: [urlToFile(url)] })` — fallback-এ file download।
- Multi-select bar-এ "WhatsApp এ পাঠান" → "Share" — same `shareNative` logic, multiple files সহ।
- কোনো `prompt` থাকবে না।

### 5. `SourceFileManager.tsx` — "Send to Designer"
- Designer WhatsApp number-এর hard dependency সরাব। চাপলে signed URL generate করে `shareNative({ text: "Source file: ...\n<url>", title })` কল হবে — mobile-এ user designer-কে বাছবে, desktop-এ link clipboard-এ copy হয়ে toast দেখাবে।

### 6. Cleanup
- `setLastPhone/getLastPhone/setLastMessenger/getLastMessenger` import — সব file থেকে সরাব।
- `SettingsAdmin.tsx`-এ `designer_whatsapp` field থাকতে পারে (data হিসেবে), কিন্তু share flow আর এর উপর depend করবে না।

## যা *এই* turn-এ করব না (তোমার কথা মতো পরে)
- Vendor Media multi-select Share bar
- `MediaAttachmentsPanel`-এ Share button

(এই দুটো পরে আলাদা ছোট কাজ হিসেবে যোগ করব।)

## ফল

- যেকোনো জায়গায় Share চাপলে → ফোনের native sheet → WhatsApp/Messenger/Email/যেকোনো app — এক ট্যাপে।
- কোনো number/username type করার ঝামেলা নেই।
- Desktop-এ গেলে text auto-copy, file auto-download — তুমি নিজে paste/attach করবে।
