## লক্ষ্য

যখনই তুমি Admin থেকে ছবি upload করবে — সেটা automatically browser এর ভিতরেই compress হয়ে ছোট হয়ে যাবে, তারপর Supabase storage এ যাবে। 2-5MB এর ছবি ~100-200KB হবে, quality প্রায় same থাকবে।

## যা যা apply হবে

- ✅ **Product images** (ProductEditor এর gallery upload)
- ✅ **Vendor screenshots** (Vendor section এর image list)

বাকি জায়গাগুলো (Quick Media, Article, Review, Showcase) — এই দফায় বাদ, পরে চাইলে same util দিয়ে এক লাইনে যোগ করা যাবে।

## Settings

| বিষয় | Value |
|---|---|
| Output format | **WebP** (JPEG এর চেয়ে ৩০% ছোট, same quality) |
| Max dimension | 1600px (longest side) |
| Target file size | ~150KB |
| Quality | 0.82 (auto-adjust করে target এ আসবে) |
| Original | রাখব না — শুধু compressed version storage এ যাবে |

**WhatsApp এ পাঠাতে সমস্যা হবে?** না। WhatsApp ২০২১ থেকে WebP fully support করে (sticker format ই তো WebP)। Messenger, Email, browser — সবাই দেখাতে পারে। তবু safety এর জন্য transparent PNG (যেমন logo) auto-detect করে PNG রাখব, বাকি সব WebP।

## কাজের ধাপ (Technical)

1. **নতুন util**: `src/utils/imageCompression.ts`
   - Input: `File` (যেকোন image)
   - Process: Canvas এ draw → resize (max 1600px) → WebP encode → loop with quality ভাবে adjust করে ~150KB এ আনা
   - Transparent PNG হলে PNG-ই রাখবে
   - Output: নতুন compressed `File` object (same filename, .webp extension)
   - Library: browser-native Canvas API (কোন npm package দরকার নাই — bundle ছোট থাকবে)

2. **ProductEditor এর image upload hook এ wire করা**
   - Upload হওয়ার আগে util call হবে
   - Toast দেখাবে: "Compressed: 3.2MB → 142KB ✓"

3. **Vendor screenshot upload এও same wire**

4. **Edge cases handle**:
   - File আগে থেকেই <200KB হলে skip (re-encode করব না)
   - GIF/SVG হলে untouched পাঠাব
   - Compression fail হলে original upload হবে (fallback)

## যা পরিবর্তন হবে না

- কোন database migration নাই
- কোন existing ছবি touch হবে না (শুধু future uploads)
- Storage bucket, RLS, UI কিছুই change হবে না
- Customer যা দেখে সেটা একই রকম থাকবে, শুধু load fast হবে

## Confirm করলে

Implement করব — ৩-৪ টা file edit, ১৫ মিনিটের কাজ। তারপর তুমি একটা বড় ছবি upload দিয়ে test করতে পারবে।
