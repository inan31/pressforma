# Internal Product Intelligence Hub — Implementation Plan

পুরো কাজটা **৬ phase**-এ ভাগ করব। প্রতিটা phase আলাদাভাবে test করা যাবে, এবং একটার উপর আরেকটা build হবে।

---

## Phase 1: Cleanup (Public-facing সব সরানো)

**লক্ষ্য:** Project থেকে সব public feature সরিয়ে clean foundation তৈরি।

**Code সরাবো:**
- Blog: `BlogPage`, `BlogPostPage`, পুরো `blog/` folder, `BlogAdminLayout`, `ArticlesManagement`, `ArticleEditor`, `BlogDashboard`, `BlogHubAdmin`, `ArticleImageUploader`
- WhatsApp: `FloatingWhatsApp`, `CTABanner`, `BottomNavigation`-এর WA, ProductCard-এর WA button
- Quotation: `QuotationsAdmin`, quotation form components
- Reviews: `ProductReviewsTab`, `CustomerReviewsSection`, `ReviewsAdmin`, `useCustomerReviews`
- Showcase: `CustomerShowcasesAdmin`, `OurCustomersPage`, `TrustedBySection`
- Promotional: `PromoBannerCarousel`, `OffersTickerAdmin`, `PromoBannersAdmin`, news ticker
- SEO infra: `usePrerenderReady`, JSON-LD, `generate-sitemap` edge function, `PageSeoAdmin`, og_image logic, heavy meta tags
- FAQ: `FAQSection`, `FAQAdmin`, FAQ videos
- Edge functions: `format-article-content`, `batch-humanize`, `generate-sitemap`
- Footer: `ProfessionalFooter`, `WhyChooseUs`, `HowToOrderSteps`, `TrustBadgesBar`
- Misc: `BottomNavigation` (mobile), `HeroBanner`, `ProductSearchBanner`

**Database সরাবো (migration):**
- Tables: `blog_posts`, `hubs`, `customer_reviews`, `product_reviews`, `customer_showcases`, `client_logos`, `faqs`, `faq_videos`, `news_ticker`, `promo_banners`, `featured_slides`, `page_seo`, `quotation_requests`
- Buckets: `seo-images`, `article-images`, `review-images`, `quotation-files`, `customer-showcases`
- Products column: `whatsapp_message_template`, `og_image`, `meta_*` fields, `is_featured_slide`, `is_popular`

**রাখবো:** Design system (Hind Siliguri, color tokens), `products`, `product_categories`, `product_images`, `product_specifications`, `product_features`, `product_options`, `product_sections`, admin product editor + reordering, search page + URL filters, ProductCard layout, Supabase auth, `user_roles`, `profiles`, `site_settings`.

---

## Phase 2: Auth Wall (Login ছাড়া কেউ ঢুকতে পারবে না)

- Public signup **disable** (`supabase--configure_auth`)
- Existing `useAdminAuth` extend করে `staff` role যোগ
- `app_role` enum-এ `staff` add (migration)
- নতুন `RequireAuth` wrapper component — সব route এটার ভিতরে
- Roles:
  - **admin** (তুমি): সব edit/delete
  - **staff** (3 employees): view + download, edit/delete নাই
- Login page redesign: internal tool look, "Sun Printing — Internal Hub" branding
- Routes restructure: সব `/` route auth-gated, only `/login` public
- Admin route `/badmin` → `/admin` (আর hidden রাখার দরকার নেই, যেহেতু সব behind auth)

---

## Phase 3: Database Schema for Detail Page

নতুন tables (migration with RLS — admin all access, staff read-only):

```
product_videos (id, product_id, url, type [youtube/vimeo/mp4], caption, sort_order)
product_source_files (id, product_id, file_type [AI/PSD/EPS/PS/OTHER],
                      storage_type [upload/drive], url, label, file_size, sort_order)
vendor_quotes (id, product_id, screenshot_url, caption, created_at)
product_pricing_slabs (id, product_id, min_qty, max_qty, price, unit, sort_order)
product_internal_notes (id, product_id, content, updated_by, updated_at) -- unique on product_id
```

`products` table-এ columns add:
- `my_price_min` (numeric), `my_price_max` (numeric), `my_price_unit` (text)

নতুন private storage buckets + RLS:
- `product-source-files` (private, only authenticated)
- `vendor-screenshots` (private, only authenticated)
- `product-videos` (private, only authenticated, for mp4 uploads)

---

## Phase 4: Full Product Detail Page (Modal-এর replacement)

`ProductModal` সরিয়ে full page `/product/:slug` route। Sections:

1. **Header:** name (Bn + En), category breadcrumb, edit button (admin only)
2. **Image gallery:**
   - Grid view, প্রতিটা image-এ checkbox + download icon
   - "Select All" + "Download Selected" (browser একসাথে multi-file download, ZIP না — sequential anchor click trick)
3. **Video section:** YouTube/Vimeo embed render, অথবা mp4 upload preview
4. **Source files:** small file = direct upload, বড় file = Drive link + label, file type badge (AI/PSD/EPS/PS)
5. **My Pricing:** range + unit + optional quantity slabs
6. **Vendor Pricing Log:** screenshot grid + caption (freeform), timestamped, edit/delete, newest first
7. **Specifications:** existing `product_specifications` table reuse
8. **Internal notes:** free-form rich text (Textarea, auto-save)

**Card click behavior:** modal না খুলে `/product/:slug` route এ navigate। নতুন tab-এ ও কাজ করবে।

---

## Phase 5: Admin Extensions

Product editor-এ tabs add করে নতুন sections-এর CRUD:
- Videos tab (add/edit/reorder/delete)
- Source files tab (upload OR Drive link)
- Vendor quotes tab (screenshot + caption)
- Pricing tab (my price + slabs)
- Internal notes tab

নতুন route `/admin/users`:
- Email দিয়ে staff invite (Supabase Admin API via edge function with service role)
- Role assign/revoke
- শুধু admin access

Cleanup: Blog admin sidebar items সরানো, admin sidebar redesign — Products / Categories / Users শুধু।

---

## Phase 6: Polish & Quality

- Desktop-first layout for detail page (sidebar + main content split)
- Mobile responsive fallback (stacked)
- Loading states, error boundaries
- "Quick share" feature stub রাখব (future expansion — temporary public link generation)
- Final cleanup: unused imports, dead code, types
- Empty state designs for fresh products

---

## Technical Notes

- **Multi-file download trick:** loop over selected URLs, create temporary `<a download>` element per file, click sequentially with small delay। Browser prompt আসতে পারে — first time "Allow multiple downloads" select করতে হবে।
- **Source file upload limit:** Supabase storage default 50MB; UI-তে 20MB warning + Drive link fallback suggest।
- **Auth role check:** existing `has_role(uuid, app_role)` security definer function reuse, RLS policies-এ `staff` কে SELECT, `admin` কে ALL access।
- **Routes:** React Router v6, all routes wrapped in `<RequireAuth>` except `/login`।
- **Drive link validation:** simple regex check for `drive.google.com` prefix, no API integration।

---

## প্রশ্ন approval-এর আগে

1. **Existing data:** এই Printingsun project-এর সব products, categories, images — Phase 1 cleanup-এর সময় কি **রেখে দিব** (যাতে তুমি পরে edit করে internal hub-এর data বানাবে), নাকি সব **wipe করে clean start** করব?
2. **`/badmin` route:** auth-এর পর-ও কি hidden রাখতে চাও, নাকি `/admin` করে দিব?
3. **Staff invite:** নতুন user invite Supabase Auth Admin API লাগবে — edge function বানাব service role দিয়ে। OK?

Approve করলে Phase 1 দিয়ে শুরু করব।
