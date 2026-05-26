# Internal Product Hub — Remaining Work

বাকি কাজ ৩ ভাগে শেষ করব। Error গুলো প্রথম phase-এই ঠিক হয়ে যাবে।

---

## Phase A — Stale reference cleanup + runtime error fix

Network logs দেখাচ্ছে এখনো কিছু hook/component delete হওয়া table call করছে (`client_logos`, `customer_reviews`, `faq_videos`, `news_ticker`, `promo_banners`, `faqs`, `page_seo`) আর `products.is_featured_slide` column চাইছে। এগুলো খুঁজে remove করব।

The `useContext` null error LoginPage-এ — actual code ঠিক আছে (useNavigate BrowserRouter-এর ভিতরে), এটা মূলত Vite-এর stale dep cache deleted file গুলোর কারণে। Stale imports clean হলে restart-এ চলে যাবে।

Cleanup tasks:
- `rg` দিয়ে খুঁজে বের করব যেসব file এখনো deleted table/hook reference করছে (`useClientLogos`, `useCustomerReviews`, `useNewsTicker`, `usePromoBanners`, `useFaqs`, `usePageSeo`, `is_featured_slide`, `og_image`, `meta_title`, `meta_description`, `whatsapp_message_template`)।
- প্রতিটা file থেকে dead reference সরিয়ে দেব বা file টাই delete করব যদি পুরোটাই dead হয়।
- `useProducts.ts` থেকে `is_featured_slide` filter সরাব।
- `index.html` থেকে SEO bloat (multiple meta tags, JSON-LD, sitemap link, prerender script) সরিয়ে minimal internal-tool head রাখব।
- Dev server restart → useContext error চলে যাবে।

---

## Phase B — Phase 4 detail page + Phase 5 admin extensions

### B1. Products list page in admin

`/admin/products` — searchable table (name, category, SKU, my_price range, edit/delete buttons), "+ New Product" button → `/admin/products/new`. AdminSidebar-এ link যোগ করব।

### B2. Product Detail page — full sections

`ProductDetailPage.tsx` এখন শুধু image grid দেখায়। নিচের section গুলো add করব (read-only for staff, edit button only for admin):

1. **Images** — already exists, just polish
2. **Videos** (`product_videos`) — YouTube embed (iframe with extracted video ID) বা uploaded mp4 (`<video>` tag)
3. **Source files** (`product_source_files`) — list with icon by `file_type` badge (PSD/AI/PDF/CDR/OTHER), label, file size, download button. `storage_type='upload'` → direct signed URL; `storage_type='drive'` → external link icon
4. **My Pricing** — `my_price_min` – `my_price_max` `my_price_unit` + slabs table (`product_pricing_slabs`: min_qty–max_qty → price/unit)
5. **Vendor Pricing Log** (`vendor_quotes`) — screenshot grid (signed URLs from `vendor-screenshots` bucket), caption, timestamp, newest first
6. **Specifications** — already in DB, just render as 2-col table (Bn + En)
7. **Internal Notes** (`product_internal_notes`) — free-form rich text (textarea with `whitespace-pre-wrap`), shows `updated_at` + updater email

### B3. ProductEditor — new tabs

ProductEditor-এ Tabs add করব: **Basic | Images | Videos | Source Files | Pricing Slabs | Vendor Quotes | Specs | Notes**

প্রতিটা tab-এর জন্য reusable manager component:
- `VideoManager` — Add/Edit/Delete rows (url, type select [youtube/mp4], caption); mp4 upload → `product-videos` bucket
- `SourceFileManager` — Two modes: **Upload** (file → `product-source-files` bucket, auto-detect file_type from extension, 20MB soft warning, 50MB hard limit) or **Drive link** (URL + label + manual file_type select)
- `PricingSlabManager` — table editor (min_qty, max_qty, price, unit)
- `VendorQuoteManager` — screenshot upload (paste-from-clipboard supported) + caption; show grid, delete button per item
- `SpecManager` — already partial, ensure spec_name_bn + spec_value_bn editable
- `NotesManager` — single textarea, auto-save on blur, upsert on `product_id`

### B4. User management note

Staff invite manually backend-এ — admin sidebar-এ একটা static info card add করব ("নতুন user যোগ করতে Lovable Cloud → Users-এ যান, তারপর `user_roles` table-এ `admin` বা `staff` role insert করুন")। কোনো UI/edge function না।

---

## Phase C — Polish

- AppHeader: search bar + category dropdown + user menu (logout, current email shown)
- Index dashboard: category grid + recent products + quick stats (total products, total categories)
- ProductCard: show `my_price_min–max` range (admin/staff only, internal pricing badge)
- Loading skeletons for all data fetches
- Empty states (no products yet → "Add your first product" CTA)
- Mobile responsive sweep (header collapse, sidebar drawer, detail page sections stack)
- Final dead-code sweep

---

## Technical notes

- **Signed URLs**: private buckets → `supabase.storage.from(bucket).createSignedUrl(path, 3600)` for vendor screenshots, source files, videos. Cache via React Query.
- **File type detection**: extension regex (`.psd|.ai|.pdf|.cdr|.eps|.svg`) → enum badge.
- **YouTube ID extract**: regex on `youtube.com/watch?v=` and `youtu.be/`.
- **Notes upsert**: `.upsert({ product_id, content, updated_by }, { onConflict: 'product_id' })` — need unique constraint on `product_id`; add it via migration if not present.
- **Multi-image download**: existing `downloadFiles` sequential fetch-blob trick already works.
- **Role check**: reuse `useAuth().isAdmin` for edit buttons; everyone authenticated can view+download.
- **No phase split beyond this** — A → B → C sequential, single conversation.

কাজ শুরু করব Phase A দিয়ে (cleanup + error fix), তারপর B, তারপর C। কোনো clarifying question নাই — approve করলেই start.
