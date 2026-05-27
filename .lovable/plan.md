## লক্ষ্য

Admin editor-এ না — **public product page** (`/product/:slug` → `src/pages/ProductDetailPage.tsx`)-এ সব মিডিয়া/নোট/source/vendor section-এ per-item Share button + section-level "All Share / Selected Share / All Download / Selected Download" toolbar যোগ করা। Voice আলাদা section হিসেবে না (homepage Quick Media-তে আগেই আছে); product page-এ voice আপলোড flow নেই বলে scope-এর বাইরে।

## File এডিট হবে

শুধু একটাই: `src/pages/ProductDetailPage.tsx` (utility আগে থেকে আছে — `src/utils/share.ts` → `shareNative`, `joinShareText`)।

## Section-wise কী হবে

### 1) Media section (images + videos) — already has Select/Download
- প্রতিটা image tile + video tile-এ ছোট **Share** button (Download-এর পাশে, একই hover/visible pattern)।
- Header toolbar-এ existing "সব সিলেক্ট / ডাউনলোড"-এর পাশে যোগ:
  - **All Share** — সব image URL + mp4 signed URL একসাথে native share (mobile = files, desktop = copy URLs)
  - **Selected Share** — শুধু সিলেক্ট করা items
  - (existing) Selected Download আগের মতই

### 2) অভ্যন্তরীণ নোট (admin only) — এখন শুধু Copy আছে
- প্রতি note-এ Copy-এর পাশে **Share** button (text share)।
- Header-এ **All Share** (সব নোট `\n\n` দিয়ে join → text share) + checkbox-based **Selected Share**।

### 3) Vendor Pricing Log (admin only) — card click দিলে `VendorView` modal খোলে
- প্রতি vendor card-এ overlay **Share** button (vendor name + description + image/video signed URLs join করে text share)।
- Section header-এ **All Share** (সব vendor info একসাথে)।
- `VendorView` modal-এর ভেতরেও:
  - প্রতি note-এ Share (Copy-এর পাশে)
  - প্রতি image/video-তে Share (Download-এর পাশে)
  - "All Share / Selected Share / All Download / Selected Download" toolbar (existing checkbox-style media grid-এ যোগ)

### 4) Source Files — এখন শুধু row-click → open
- প্রতি row-এ ছোট **Share** + **Download** icon (URL share / drive link share)।
- Header-এ checkbox-based selection + **All Share / All Download / Selected Share / Selected Download**।

## Technical details

- Mobile → `navigator.share` দিয়ে file/text attach (Web Share API)
- Desktop → fallback: text share (clipboard copy + WhatsApp Web caption) এবং files-এর জন্য sequential download — যেটা `shareNative` ইতিমধ্যে handle করে
- Signed URLs:
  - `product-videos` bucket → mp4 video share/download-এর আগে signed URL fetch
  - `vendor-screenshots` bucket → vendor image/mp4-এর জন্য signed URL fetch
  - `product-source-files` bucket → upload-type source file share/download-এর আগে signed URL (drive link হলে raw URL)
- UI tokens — existing `bg-primary/10`, `border-primary/30`, `text-primary`, `h-7/h-8/h-9`, `touch-manipulation` pattern follow করব, কোনো নতুন color/token না।
- কোনো DB/RLS/schema change নেই, কোনো admin editor file touch হবে না।

## Out of scope

- Admin editor (`/admin/products/.../edit`) — ওখানে কিছুই বদলাবে না।
- Product-specific voice/audio আপলোড — এই product page-এ schema নেই; চাইলে পরে আলাদা request।
