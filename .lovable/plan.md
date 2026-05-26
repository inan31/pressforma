## কী কী হবে

### ১. প্রোডাক্ট ডেসক্রিপশন (`description_bn`) সম্পূর্ণ বাদ
- DB migration: `products.description_bn` কলাম drop, পাশাপাশি unused `description`, `short_description`, `short_description_bn` ও drop (notes দিয়েই হবে)।
- Admin `ProductEditor.tsx`: "বিবরণ" Textarea + form state + save payload থেকে field সরানো।
- Frontend কোথাও আর use হচ্ছে না — যদি কোনো reference থাকে clean করব।

### ২. Vendor সেকশন বড় upgrade
**a) Multi-note per vendor**
- নতুন table `vendor_notes` (vendor_entry_id, content, created_at)। পুরানো `vendor_entries.notes` (single text) drop।
- VendorQuoteManager: প্রতি vendor-এ "নোট যোগ করুন" button — একাধিক note add/edit/delete (NotesManager-এর মতো pattern)।

**b) Vendor-এ ভিডিও আপলোড**
- নতুন table `vendor_quote_videos` (vendor_entry_id, video_type, url, sort_order)। `vendor-screenshots` bucket-এই mp4 যাবে (separate bucket লাগবে না), অথবা YouTube link।
- Manager-এ "ভিডিও যোগ" button (mp4 upload + YouTube link), preview সহ।

**c) সুন্দর UI**
- Vendor card grid আরও polished: cover thumb (image বা video first-frame), name, image-count + video-count badge, hover effect।
- Vendor detail dialog: header → notes list (stacked cards) → media grid (image + video mixed, preview-able, downloadable)।

### ৩. ProductDetailPage UI
**a) Image + Video merged into ONE "মিডিয়া" section** (একদম শুরুতে, price-এর পরে)
- একই grid-এ image thumbnails + video thumbnails (play icon overlay)।
- ছবিতে click → lightbox preview (zoom/navigate)।
- ভিডিওতে click → modal player (YouTube embed বা mp4 controls)।
- প্রতিটায় download button (mp4-ও signed URL দিয়ে ডাউনলোড)।
- পুরানো আলাদা "ভিডিও" section বাদ।

**b) Vendor dialog**
- Multi-note list + image/video preview-able grid (download সহ)।

### ৪. ছবি Lightbox
- `src/components/ui/image-lightbox.tsx` ইতিমধ্যে আছে — সেটা ProductDetailPage media gallery-তে wire করব।

---

## টেকনিক্যাল ফাইল লিস্ট

**Migration:**
- Drop `products.description_bn`, `description`, `short_description`, `short_description_bn`
- Drop `vendor_entries.notes`
- Create `vendor_notes` table (+ GRANT + RLS: admin manage, authenticated read)
- Create `vendor_quote_videos` table (+ GRANT + RLS)

**Edit:**
- `src/pages/admin/ProductEditor.tsx` — description field সরানো
- `src/components/admin/managers/VendorQuoteManager.tsx` — multi-note + video upload UI
- `src/pages/ProductDetailPage.tsx` — media merge + lightbox + vendor view-এ notes list + videos
- `src/hooks/useProducts.ts` — `description_bn` field type থেকে সরানো (যদি থাকে)

**No changes to:** ProductCard, CategoryPage, Index (description কোথাও list-এ show হয় না)।

---

## নিশ্চিতকরণের জন্য
উপরের সবগুলোই করব — আপনি যা যা বলেছেন। শুধু একটা ছোট কনফার্মেশন:

**Vendor-এ video upload**-এর জন্য existing `vendor-screenshots` bucket-এই mp4 রাখব (নাম misleading হলেও কাজ করবে, max 50MB রাখব)। আলাদা bucket না বানালেও চলবে — ঠিক আছে?
