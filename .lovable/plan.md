## সমস্যা
1. **Product ইমেজ**: "নতুন ইমেজ যোগ" / batch upload করলে নতুন row এ Attachment panel দেখা যায় না — কারণ row এর `id` নেই (DB তে save হওয়ার আগ পর্যন্ত)। `MediaAttachmentsPanel` `mediaId` না পেলে null return করে।
2. **Vendor section**: প্রতিটি vendor ছবি/ভিডিও তে description (caption) লেখা যায় না, এবং attachment file/link যোগ করা যায় না — অথচ product media তে এটা আছে।

## Fix Plan

### 1. Product image — Attachment panel always দেখাবে
ProductEditor এ "নতুন ইমেজ যোগ" বা batch upload এর সময়ই DB তে `product_images` row insert করে দেব (empty/placeholder url সহ যদি দরকার হয়, আর batch upload এর ক্ষেত্রে actual url সহ সাথে সাথে insert)। ফলে row immediately একটা real `id` পাবে → Attachment panel ঐ মুহূর্তেই দেখাবে।

- "নতুন ইমেজ যোগ" button → immediately `INSERT INTO product_images(product_id, sort_order)` → returned id দিয়ে local state populate
- Batch upload path → প্রতিটা upload এর পর সাথে সাথে DB row insert (এখন memory-only, save এ যায়)
- ImageUploader onChange → DB row এর url update করবে immediately (debounced ok)
- Caption Textarea onBlur → DB তে caption update
- Delete button → DB delete + storage cleanup সাথে সাথে
- Top-level "সেভ" button আগের মতোই — শুধু `is_primary` / `sort_order` / `alt_text` sync করবে

ফলাফল: একটা image যোগ করার সাথে সাথে নিচে Attachment panel দেখা যাবে, save এর অপেক্ষা করতে হবে না।

### 2. Vendor section — per-image caption + attachment panel
Vendor এর প্রতিটা image/video এর নিচে caption box + attachment panel (file/Drive/YouTube)।

**Database migration**:
- `ALTER TABLE vendor_quote_images ADD COLUMN caption text` (vendor_quote_videos এ caption আগেই আছে)
- `product_media_attachments` table এর `media_type` CHECK constraint extend করব — নতুন values: `'vendor_image'`, `'vendor_video'` যোগ করব। ফলে একই table এবং panel reuse হবে, নতুন কিছু লাগবে না।

**UI changes in `VendorQuoteManager.tsx`** (`FullImage` + `VideoBlock` components):
- প্রতিটার নিচে Textarea (caption) — onBlur এ DB update
- নিচে `<MediaAttachmentsPanel mediaType="vendor_image|vendor_video" mediaId={img.id} productId={productId} />`
- Grid এর columns কমিয়ে 1-2 কলাম করব (প্রতিটা card এ এখন caption + attachments থাকবে তাই বেশি জায়গা লাগবে)

### 3. (No change) যা touch করব না
- compression utility, ImageUploader (আগে fix করা হয়েছে)
- product caption italic fix (আগে করা হয়েছে)
- RLS — `product_media_attachments` এর existing admin policy যথেষ্ট

## Files
- `supabase` migration: caption + media_type check expand
- `src/pages/admin/ProductEditor.tsx` — image row auto-insert flow
- `src/components/admin/managers/VendorQuoteManager.tsx` — caption + attachment panel per media

## Test
1. নতুন product ইমেজ যোগ → সাথে সাথে নিচে Attachment section দেখা যাবে, save লাগবে না।
2. Vendor card → image/video এর নিচে description লেখা যাবে এবং file/Drive/YouTube attach করা যাবে।
