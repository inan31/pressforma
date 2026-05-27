## লক্ষ্য

এক প্রোডাক্ট = এক জায়গায় সব ডাটা। Image / Video / Voice / Source File সব একই Media section-এ থাকবে। Customer-কে ১০-২০ সেকেন্ডে পাঠানো যাবে — যেটা পাঠাব, ঠিক সেটাই যাবে (vendor name বা extra text auto যোগ হবে না, আমি composer-এ edit করে পাঠাব)। মোবাইলে কোনো button overflow, zoom, scroll-jump, "Can't share empty message", বা auto-download issue থাকবে না।

---

## 1) Quick Media পুরো বাদ

- `/admin/quick-media` route, sidebar item, homepage section — সব remove।
- ফাইল মুছবে: `src/pages/admin/QuickMediaAdmin.tsx`, `src/components/QuickMediaSection.tsx`, `src/hooks/useQuickMedia.ts`।
- `src/App.tsx`, `src/components/admin/AdminSidebar.tsx`, `src/pages/Index.tsx` থেকে reference বাদ।
- Homepage এখন শুধু: ক্যাটাগরি + Quick Snippets।
- DB tables / `quick-media` bucket touch করব না (data safe রইল); শুধু UI/code dead path বন্ধ।

## 2) Product-এর ভেতরে Voice (নতুন)

- নতুন table `product_voices` (id, product_id, url=storage path, caption, mime_type, file_size, duration, sort_order, created_at) + RLS (authenticated read / admin write) + GRANTs।
- Storage: existing **private** bucket reuse করব — নতুন `product-voices` bucket তৈরি করব (private)।
- Admin → Product Editor-এ নতুন tab **"ভয়েস"**:
  - Voice **record** (existing `VoiceRecorder` reuse)
  - Audio file **upload** (mp3/m4a/ogg/webm)
  - List: caption edit, play, reorder, delete।
- Product page-এ voices একই Media section-এর ভেতরে আলাদা চিপ "🎙 Voice" হিসাবে দেখাবে — same checkbox select, same share/download flow।

## 3) Unified Media on Product Page

এক **Media** section-এর ভেতরে ৪ ধরনের item একসাথে selectable:
- Image, Video (mp4 upload + youtube/fb/link), Voice, Source File (upload + drive/link)।

Toolbar (মোবাইল-clean):
- Default: শুধু `Cancel select` hidden + একটা ছোট "Select" toggle। `All Download` থাকবে যেহেতু কাজের।
- যখন কিছু selected: `Share (N)`, `Download (N)`, `Cancel` — buttons wrap, কখনোই row-overflow হবে না।
- Per-item হোভার action ছোট 28px icon, mobile-এ overlay-এর বদলে নিচে compact bar।

External-link (youtube/fb/drive/link) items downloadable না — share text হিসেবে যাবে, checkbox দেখাবে but "as link" badge।

## 4) Custom Share Composer (সব share এক flow-এ)

নতুন component `ShareComposer` (modal/sheet):
- Items selected হলে এটা খুলবে।
- উপরে: editable `<Textarea>` — default value = item caption(গুলো) join, না থাকলে filename/link। আমি যা ইচ্ছা edit করব (যেমন: "Metal Card Holder")।
- নিচে: attached files preview (filename + type chip)। ✕ দিয়ে individual file বাদ দেওয়া যাবে।
- Bottom: `Share` (native sheet → WhatsApp / Messenger / Email) | `Copy text` | `Download all` | `Cancel`।
- Vendor name, "Source file:", URL — কোনোটাই auto-prepend হবে না। যা composer-এ দেখব, ঠিক সেটাই যাবে।
- Empty guard: text+files দুটোই খালি হলে Share disabled (no more "Can't share empty message")।
- Source file `download: true` flag বাদ → mobile-এ আর forced download হবে না; native share sheet ঠিকঠাক ফাইল pass করবে।

## 5) Vendor section সংশোধন

- Vendor card / vendor header থেকে share button সরানো।
- Vendor modal: notes, images, videos — তিনটাই same `ShareComposer` flow ব্যবহার করবে; vendor name বা heading auto inject হবে না।
- Modal width fix already আছে — verify, কিছু থাকলে clean up। কোনো item-এ horizontal scroll / "zoom" effect থাকবে না।
- Vendor video bulk share-এ video file properly attach হবে (currently signed URL race) — composer খোলার আগেই সব signed URL await করব।

## 6) Mobile compatibility hardening (সব page)

- প্রতিটা toolbar: `flex flex-wrap gap-2`, button height 32, font 12। কোনো `min-w` overflow না।
- Dialog: `w-[calc(100vw-1rem)] max-w-5xl overflow-x-hidden`।
- কোনো image/video/section সেট viewport (384px) cross করবে না।
- Touch targets ≥ 36px। `user-scalable=no` memory-rule অপরিবর্তিত।
- Per-item action overlay মোবাইলে সবসময় visible (hover-only না)।

## 7) Share errors finally fix

- `shareNative`: কোনো valid file আনা না গেলে fallback হিসেবে text+links copy + URL open — কখনো empty `navigator.share` call হবে না।
- Source file share → আর কোনো forced download না; composer থেকে user নিজেই Download বা Share বেছে নেবে।
- Video signed URL ready না হলে composer "প্রস্তুত হচ্ছে…" দেখাবে, button disabled।

---

## Files

**Add**
- `supabase/migrations/...` — `product_voices` table + bucket + RLS/GRANTs
- `src/components/admin/managers/VoiceManager.tsx`
- `src/components/ShareComposer.tsx`
- `src/hooks/useProductVoices.ts`

**Edit**
- `src/pages/admin/ProductEditor.tsx` — নতুন "ভয়েস" tab
- `src/pages/ProductDetailPage.tsx` — voice render, unified select, ShareComposer wiring, vendor share button remove, mobile toolbar cleanup
- `src/components/admin/managers/VendorQuoteManager.tsx` — composer wiring, race-free signed URLs
- `src/components/admin/managers/SourceFileManager.tsx` — remove forced `download:true`, route share through composer
- `src/utils/share.ts` — final empty/fallback guards
- `src/App.tsx`, `src/components/admin/AdminSidebar.tsx`, `src/pages/Index.tsx` — Quick Media references বাদ

**Delete**
- `src/pages/admin/QuickMediaAdmin.tsx`
- `src/components/QuickMediaSection.tsx`
- `src/hooks/useQuickMedia.ts`

## Validation

- TS clean, dev server clean
- Mobile (384px) তে: media toolbar wraps, কোনো horizontal scroll নেই, vendor modal viewport-এ আটকে
- Voice record + upload + play + share/download — সব কাজ করে
- Image+video+voice+source file mixed select → composer-এ সব দেখা যায়, edit text → share/copy/download সবই কাজ করে
- "Can't share empty message" এবং source file auto-download আর হবে না
- Vendor share করলে vendor name auto যোগ হবে না — composer-এ যা থাকবে, ঠিক সেটাই যাবে

## Out of scope

- Public marketing site changes (none)
- DB content migration of existing Quick Media items (data থাকবে, UI বাদ)
