## লক্ষ্য
১. Vendor popup header থেকে count badge (ছবি/ভিডিও/নোট) সরানো
২. মূল্য (Price) section-এর UI compact ও elegant করা — এখন অনেক বড় ও ভারী লাগছে

## পরিবর্তন

### 1. `src/pages/ProductDetailPage.tsx` (lines 223-227)
Vendor popup-এর `DialogHeader`-এ থাকা ৩টা count badge (`{images.length} ছবি`, `{videos.length} ভিডিও`, `{notes.length} নোট`) সম্পূর্ণ remove। Header-এ শুধু vendor name + description থাকবে।

### 2. `src/pages/ProductDetailPage.tsx` (lines 445-455) — মূল্য section redesign
বর্তমান: প্রতিটা price row বড় box, `text-xl/2xl` font, full-width border card → ভারী লাগে।

নতুন compact design:
- Price rows একটা clean inline list — boxed card নয়
- Price font `text-base sm:text-lg` (আগে 2xl), `font-bold`
- Subtle bottom divider আলাদা করবে rows কে, কোনো thick border নয়
- `py-1.5 px-2` tight spacing, hover-এ subtle bg
- Details text inline, ছোট muted

মূল `SectionShell` wrapper অপরিবর্তিত — শুধু ভেতরের price list compact হবে।

## Verification
- Vendor popup header-এ আর কোনো count chip নেই
- মূল্য section visually lighter, smaller, cleaner — pricing readable but not dominating
