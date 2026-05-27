# Voice + Source File Share Fix

## সমস্যা

- **Desktop browser**-এ native Share API নেই → `shareNative()` শুধু text copy আর file download করে দেয়। তাই "share" বাটনে কিছুই share হয় না, খালি download + clipboard copy।
- **VoiceManager (admin)**-এ কোনো Share বাটনই নেই — admin product editor থেকে voice কাস্টমারকে পাঠানো যাচ্ছে না।
- **SourceFileManager**-এর Share বাটন সরাসরি `shareNative` কল করে — তাই desktop-এ একই সমস্যা; ShareComposer-ও use করছে না, mobile-এ message edit করার সুযোগ নেই।

## সমাধান

ShareComposer-কে "share hub" বানানো হবে — native share + explicit WhatsApp/Messenger/Email deep-link বাটন থাকবে। Desktop-এ native share না থাকলেও user এক ক্লিকে WhatsApp Web-এ text নিয়ে চলে যেতে পারবে, files auto-download হবে attach করার জন্য।

### 1. ShareComposer-এ extra share বাটন (`src/components/ShareComposer.tsx`)

বর্তমান `Share / Copy / Download / Cancel` row-এর সাথে যোগ:
- **WhatsApp** বাটন → `https://wa.me/?text=<encoded text>` open করবে নতুন tab-এ। সাথে সাথে সব file attachment auto-download হবে যাতে user WhatsApp window-এ drag/attach করতে পারে।
- **Messenger** বাটন → `https://www.facebook.com/dialog/send?...` বা `fb-messenger://share?link=...` (mobile)। Files download হবে।
- **Email** বাটন → `mailto:?subject=...&body=<text>` open করবে; files download হবে।
- Mobile-এ native share সুবিধামতো কাজ করে — main "Share" বাটন আগের মতই থাকবে।

সব বাটনে toast message: "Files download হচ্ছে — WhatsApp-এ attach করুন।"

### 2. VoiceManager-এ Share বাটন (`src/components/admin/managers/VoiceManager.tsx`)

- প্রতিটি voice row-এ একটা `<Share2>` icon বাটন যোগ — click করলে signed URL তৈরি করে `ShareComposer` open হবে (voice file attachment হিসেবে, caption default text হিসেবে)।
- উপরে toolbar-এ "Share All" বাটন — সব voice একসাথে composer-এ load হবে।
- ShareComposer state local (`useState`) ম্যানেজ হবে component-এর ভিতরে।

### 3. SourceFileManager → ShareComposer ব্যবহার (`src/components/admin/managers/SourceFileManager.tsx`)

- `handleShare(row)` ও `bulkShare(rows)` থেকে direct `shareNative` সরিয়ে `ShareComposer` ব্যবহার করা হবে।
- File signed URL আগে fetch করে ShareItem-এ pass হবে (kind: "file")।
- Single Share + Bulk Share + Selected Share — সবগুলো composer খুলবে, message edit করা যাবে, তারপর native share / WhatsApp / Messenger / Email এক ক্লিকে।

## Technical details

- ফাইল edit হবে ৩টা: `ShareComposer.tsx`, `VoiceManager.tsx`, `SourceFileManager.tsx`। নতুন file বা DB migration লাগবে না।
- Deep links:
  - WhatsApp: `https://wa.me/?text=${encodeURIComponent(text)}`
  - Messenger (mobile detect): `fb-messenger://share/?link=...`, fallback `https://www.facebook.com/dialog/send?...`
  - Email: `mailto:?subject=&body=${encodeURIComponent(text)}`
- File attachment limitation: WhatsApp Web / Messenger Web link sharing-এ file inline attach করার public API নেই — তাই files browser-এ download করে user-কে drag করতে বলা হবে (toast দিয়ে guide)। এটাই industry standard workaround।
- Native `navigator.share({ files })` যেখানে কাজ করে (Android Chrome, iOS Safari, modern mobile) — সেখানে main Share বাটন আগের মতই file সহ share করবে। শুধু desktop fallback-এ deep link কাজে আসবে।

## Limitation user-কে জানানো

Desktop browser-এ কোনো website সরাসরি WhatsApp-এ file পাঠাতে পারে না (security restriction)। তাই desktop-এ flow: **(১)** WhatsApp বাটনে click → text নিয়ে WhatsApp Web খুলবে + file download হবে → **(২)** WhatsApp window-এ file drag করে attach। Mobile-এ এক ক্লিকে full native share (text + files একসাথে)।
