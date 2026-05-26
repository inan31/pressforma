## ফিক্স করার বিষয়গুলো

### ১. সাব-ক্যাটাগরিতে চাপ দিলে নতুন পেজে চলে যাচ্ছে — এটা ঠিক করা

বর্তমানে `/category/banner-festoon` থেকে কোনো সাব-ক্যাটাগরি card-এ চাপ দিলে `/category/cloth-banner` পেজে navigate করে যায় (পুরো নতুন পেজ লোড)। আপনার রেফারেন্স স্ক্রিনশটে দেখা যাচ্ছে — same পেজেই সাব-ক্যাটাগরি চিপ গুলো select হয় এবং নিচে শুধু সেই সাব-এর প্রোডাক্ট দেখায়।

**সমাধান:** `CategoryPage.tsx` কে পুরোপুরি SearchPage-style layout এ নতুন করে বানানো হবে:

```text
┌─────────────────────────────────────────────┐
│  Parent ক্যাটাগরি চিপ (banner ও festoon...) │  ← top
├─────────────────────────────────────────────┤
│  🔍 সার্চ বার                       [রিসেট] │
├─────────────────────────────────────────────┤
│  14 টি প্রোডাক্ট পাওয়া গেছে               │
├─────────────────────────────────────────────┤
│  সাব-ক্যাটাগরি:                            │
│  [সব] [কাপড়] [PVC] [ফেস্টুন] [X ব্যানার]   │  ← cards grid
├─────────────────────────────────────────────┤
│  Product grid (filtered)                    │
└─────────────────────────────────────────────┘
```

- সাব-ক্যাটাগরি select হবে URL query `?sub=cloth-banner` দিয়ে (same page, no navigation)
- "সব" select করলে parent + সব sub-এর প্রোডাক্ট
- নির্দিষ্ট sub select করলে শুধু সেই sub-এর প্রোডাক্ট
- Selected sub card-এ purple border + ring (স্ক্রিনশটের মতো)

### ২. হোম পেজ থেকে "সাম্প্রতিক প্রোডাক্ট" section বাদ দেওয়া

`Index.tsx` থেকে recent products block পুরোপুরি সরানো হবে। শুধু ক্যাটাগরি গ্রিড থাকবে।

### ৩. প্রোডাক্ট কার্ডে যে ছবি দেখাবে — Image section-এর প্রথম ছবি

বর্তমানে: `is_primary` খুঁজে, না পেলে first।  
সমস্যা: `useProducts` hook এ `product_images(*)` order ছাড়া আসে — তাই "first" unpredictable।

**সমাধান:**
- `useProducts` ও `useProductBySlug` এ `product_images(*)` কে explicitly `sort_order` দিয়ে order করানো
- `ProductCard` এ `sort_order` দিয়ে sort করে প্রথমটাকেই display image হিসেবে নেওয়া (is_primary check বাদ — শুধু order)
- `ProductEditor` এর Image tab এ drag-to-reorder সম্ভব না হলেও — উপরে যেটা সেটাই index 0, সেটাই কার্ডে দেখাবে। Save করার সময় `sort_order: idx` already set হয় ✓

### ৪. Vendor Quote section-এ multiple images upload + download অপশন

বর্তমানে `VendorQuoteManager` এ একবারে শুধু ১টা ফাইল upload হয়।

**সমাধান:**
- File input এ `multiple` attribute যোগ — একসাথে অনেকগুলো image select করা যাবে
- Loop করে সবগুলো sequentially upload হবে (একই caption সব ছবির সাথে যাবে, বা caption খালি রাখলে blank)
- Clipboard paste ও multi-image support
- প্রতিটা vendor quote card এ **Download button** যোগ — signed URL থেকে directly download

### ৫. সব জায়গায় Image Download অপশন

যেসব জায়গায় image/file দেখানো হয় সেখানে download button যোগ:
- **Vendor Quotes** (signed URL → download)
- **Product Images** tab (ProductEditor) — প্রতিটা image-এর পাশে download
- **Source Files** — already URL based, download icon যোগ
- ছবি যেহেতু external/Supabase URL থেকে আসে, anchor `<a href download>` দিয়েই কাজ হবে; cross-origin বাঁধা এড়াতে fetch→blob→object URL pattern ব্যবহার করা হবে

## Technical Changes Summary

**Files to edit:**
- `src/pages/CategoryPage.tsx` — rewrite (SearchPage-style, URL `?sub=` filter, no navigation)
- `src/pages/Index.tsx` — recent products section বাদ
- `src/hooks/useProducts.ts` — `product_images(*)` কে `order('sort_order')` দিয়ে fetch
- `src/components/marketplace/ProductCard.tsx` — primary check বাদ দিয়ে sort_order-ভিত্তিক first image
- `src/components/admin/managers/VendorQuoteManager.tsx` — multiple file upload + download button
- `src/components/admin/managers/SourceFileManager.tsx` — download button
- `src/pages/admin/ProductEditor.tsx` — Images tab এ download button

**No database changes needed.**

## যেটা এই plan এ নাই (পরে করব):
- প্রতিটা manager-এ (Spec, Pricing slab, Notes) image upload করার option — vendor/source বাদে এখন image নাই, তাই multi-upload এর প্রসঙ্গ আসে না
- যদি অন্য কোনো ছবির জায়গা থেকে download দরকার থাকে — বলে দিন
