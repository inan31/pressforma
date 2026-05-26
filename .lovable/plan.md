## কী করব

প্রতিটি প্রোডাক্ট ছবি ও ভিডিওর জন্য Alt Text বাদ দিয়ে একটা **Description / ক্যাপশন বক্স** এবং **একাধিক attachment** (file upload / Google Drive link / YouTube link) যোগ করব। এগুলো শুধু admin (logged-in) user-রা দেখবে — public visitor কিচ্ছু দেখবে না।

---

## ১. Database পরিবর্তন

**`product_images` টেবিল:**
- `alt_text` কলাম DB থেকে রাখব (SEO-র জন্য `<img alt>` এ এখনো লাগবে), কিন্তু UI থেকে সরিয়ে নতুন কলাম যোগ করব:
  - `caption` (text, nullable) — admin-এর জন্য description

**`product_videos` টেবিল:**
- `caption` কলাম তো আগে থেকেই আছে — সেটাই ব্যবহার করব।

**নতুন টেবিল `product_media_attachments`:**
- `id`, `created_at`
- `media_type` ('image' | 'video') — কোন ধরনের media-র সাথে যুক্ত
- `media_id` (uuid) — product_images.id বা product_videos.id
- `attachment_type` ('upload' | 'drive' | 'youtube')
- `url` (text) — storage path বা external link
- `label` (text) — file name বা link এর নাম
- `file_size` (bigint, nullable)
- `sort_order` (int)
- RLS: admin manage + authenticated read (existing pattern)
- GRANT statements (authenticated + service_role; no anon — public visitor access পাবে না)

Upload-এর জন্য existing `product-source-files` private bucket-ই reuse করব — আলাদা bucket লাগবে না।

---

## ২. Admin Editor (ProductEditor / Image manager)

- প্রতিটি ছবি/ভিডিওর row-এর নিচে একটি expandable panel:
  - **Description / Caption** — textarea (Bangla + English mixed OK)
  - **Attachments section**:
    - "ফাইল আপলোড" বাটন (multi-file, 50MB max, existing `product-source-files` bucket)
    - "Drive Link যোগ" বাটন (URL + label input)
    - "YouTube Link যোগ" বাটন (URL + label input)
    - নিচে list view: প্রতিটি attachment-এ icon (📎 file / 🔗 drive / ▶ youtube), label, delete বাটন
- Drag/clipboard paste কাজ করবে file upload-এ।

---

## ৩. Product Detail Page (admin-only display)

- ছবি / ভিডিওর ঠিক নিচে:
  - **Caption** থাকলে দেখাব (ছোট italic text)
  - **Attachments** থাকলে compact list:
    - "📎 ফাইল আছে — [label]" (click → signed URL download)
    - "🔗 Drive Link — [label]" (click → new tab)
    - "▶ YouTube — [label]" (click → new tab বা inline play)
- এই পুরো block-টি `useAuth` থেকে `user && isAdmin` check করে wrap করা থাকবে — public visitor কিছুই দেখবে না, এমনকি indicator-ও না।
- Existing image lightbox-এও caption + attachment list দেখাব।

---

## ৪. কোথায় কোথায় change হবে

- `supabase/migrations/<new>.sql` — `caption` কলাম + `product_media_attachments` টেবিল
- `src/integrations/supabase/types.ts` (auto-regenerate after migration)
- `src/components/admin/ImageUploader.tsx` — প্রতি image row-এ caption + attachments expandable panel
- `src/components/admin/managers/VideoManager.tsx` — same expandable panel ভিডিওর জন্য
- নতুন reusable: `src/components/admin/managers/MediaAttachmentsPanel.tsx` — image/video দুটোতেই reuse হবে
- `src/pages/ProductDetailPage.tsx` — Media section-এ admin-only caption + attachments render
- `src/components/ui/image-lightbox.tsx` — lightbox-এ caption + attachments footer

---

## ৫. Validation

- Admin: ছবি/ভিডিওতে caption লিখে save → product page-এ ঐ caption ছবির নিচে দেখাচ্ছে কি না
- Admin: ছবিতে file upload, Drive link, YouTube link — তিনটাই add → product page-এ তিনটাই indicator হিসেবে দেখাচ্ছে কি না, click করলে কাজ করছে কি না
- Logout করে public হিসেবে product page দেখলে caption / attachments / indicator কিচ্ছুই দেখা যাবে না
- একাধিক attachment delete / reorder ঠিকমতো কাজ করছে
- পুরনো alt_text data যেন break না করে (DB-তে রেখে দেব, UI থেকে শুধু সরিয়ে নেব)