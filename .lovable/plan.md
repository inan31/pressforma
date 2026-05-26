## পরিবর্তনগুলো

### 1. Pricing simplify (Product Editor)
"নিজস্ব মূল্য (Sun Printing)" ট্যাবে শুধু **একটি ফিল্ড** রাখা হবে — `Price Name` (price_text)। বাকি সব ডিলিট:
- UI থেকে: Min Price, Max Price, ইউনিট, ইউনিট টেক্সট সব রিমুভ
- DB কলাম ড্রপ: `products.my_price_min`, `my_price_max`, `my_price_unit`, `price_unit_text`, `price_range_min`, `price_range_max`, `original_price_text`, `discount_percentage`
- `ProductDetailPage` / `ProductCard` থেকে এসব রেফারেন্স সরানো, শুধু `price_text` দেখাবে

### 2. Quantity Slabs বাদ
- `Slabs` ট্যাব ও `PricingSlabManager.tsx` ডিলিট
- DB টেবিল `product_pricing_slabs` ড্রপ
- `ProductDetailPage` থেকে slabs সেকশন রিমুভ

### 3. Multiple Notes
বর্তমানে একটাই note (single upsert)। পরিবর্তন:
- `NotesManager` রিরাইট → list-style: "নতুন নোট যোগ করুন" বাটন, প্রতিটা note আলাদা card (edit/delete সহ)
- ডেটা স্কিমা একই থাকছে (`product_internal_notes` row প্রতি একটা note), শুধু upsert বাদ দিয়ে insert/update/delete হবে; constraint থাকলে unique-on-product_id রিমুভ
- ProductDetailPage এ সব notes লিস্ট আকারে দেখাবে

### 4. Vendor Quotes — vendor-wise grouping
এখন প্রতিটা ছবি = আলাদা row। নতুন মডেল: **এক vendor entry = অনেক image + caption/note**।

নতুন স্কিমা:
- `vendor_entries` টেবিল: `id, product_id, vendor_name, notes, created_at`
- `vendor_quote_images` টেবিল: `id, vendor_entry_id, screenshot_url, sort_order, created_at`
- পুরোনো `vendor_quotes` টেবিল ড্রপ (data মাইগ্রেট দরকার নেই — user বলেছে শুধু products রাখা আছে)

UI:
- Vendor ট্যাবে "নতুন Vendor যোগ করুন" — vendor name + notes ইনপুট
- প্রতিটা vendor card list-এ দেখাবে (নাম + thumbnail count)
- card-এ click → modal/expand খুলবে → ওই vendor-এর সব images gallery + notes + multi-upload + paste + download
- ProductDetailPage এ একই pattern (vendor list → click → gallery+notes)

### 5. ProductDetailPage ordering
নতুন ক্রম:
1. প্রোডাক্ট নাম (header)
2. মূল্য (`price_text`)
3. ইমেজ গ্যালারি
4. নোটস (multiple)
5. Vendor entries (clickable cards)
6. Source Files

### ফাইল পরিবর্তন
- DB migration: drop columns, drop `product_pricing_slabs`, drop old `vendor_quotes`, create `vendor_entries` + `vendor_quote_images` (RLS + GRANTs)
- Edit: `src/pages/admin/ProductEditor.tsx` (pricing tab + slabs tab remove)
- Rewrite: `src/components/admin/managers/NotesManager.tsx` (multi)
- Rewrite: `src/components/admin/managers/VendorQuoteManager.tsx` (grouped)
- Delete: `src/components/admin/managers/PricingSlabManager.tsx`
- Edit: `src/pages/ProductDetailPage.tsx` (reorder + new vendor view + multi notes + slabs সরানো + price simplify)
- Edit: `src/components/marketplace/ProductCard.tsx` (only price_text)
- Edit: `src/hooks/useProducts.ts` (Product interface থেকে dropped fields সরানো)
