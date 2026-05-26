## পরিবর্তনগুলো

### ১. Specifications এর UI নতুন format (ছবির মতো)
এখন প্রতিটা spec এ আলাদা করে name+value আছে। নতুন format হবে:
- **Spec name** (যেমন: "কাপড়ের ধরন") = group label
- **একাধিক values** (Tetron, Silk, Cotton) = chip বাটন

**Admin Editor (SpecManager):**
- প্রতিটা spec row এ থাকবে: একটা label ইনপুট (bn+en) + একাধিক value chip যোগ করার ব্যবস্থা (+ বাটন দিয়ে নতুন value যোগ, প্রতিটার পাশে delete)
- Database এ একই row এর জন্য `spec_value_bn` field এ values গুলো `|` separator দিয়ে save হবে (যেমন: "Tetron|Silk|Cotton") — schema change ছাড়াই কাজ করবে
- পুরনো একক value automatically migrate হবে (split করে দেখাবে)

**ProductDetailPage:**
- Specs table এর বদলে label এর নিচে chip-style বাটন গুলো দেখাবে (bg-muted, rounded, border, padding)

### ২. Price ঘর — একাধিক price যোগ করার সুবিধা
এখন `price_text` একটাই field। নতুন system:
- Price tab এ "+ নতুন price যোগ করুন" বাটন
- প্রতিটা entry তে দুটো field: **Price** (যেমন "৳৫০০ / piece") + **Details** (যেমন "Tetron কাপড়ের জন্য")
- দুটোর যেকোনো একটা/দুটোই লিখতে পারবে, blank ও থাকতে পারে
- Drag/sort + delete

**Storage:** `products.price_text` field এ JSON array string হিসেবে save হবে: `[{"price":"৳৫০০ / piece","details":"Tetron"},...]`। Backwards-compatible — পুরনো plain text হলে single entry হিসেবে load হবে। ফলে কোনো DB migration লাগবে না, search/card display logic আগের মতই কাজ করবে (প্রথম entry কে primary ধরবে)।

**ProductDetailPage:** সবগুলো price entry আলাদা লাইনে দেখাবে (price + details পাশাপাশি)।

### ৩. "MOQ / নোট" field সম্পূর্ণ বাদ
- `ProductEditor.tsx` থেকে MOQ input remove
- form state থেকে `moq_bn` remove
- Save payload থেকে remove
- **Database cleanup:** সব products এর `moq_bn` ও `moq` column NULL করে দেয়া হবে (column রাখা হবে, শুধু data clear)
- ProductDetailPage এ MOQ render হলে remove

### ৪. প্রতিটা নোটের নিচে Copy বাটন
- `NotesManager.tsx` — প্রতিটা note card এর নিচে ডানদিকে ছোট "📋 Copy" বাটন (ghost variant, h-7, text-xs)
- ক্লিক করলে `navigator.clipboard.writeText(note.content)` + toast "কপি হয়েছে"
- Same change `VendorQuoteManager.tsx` এর নোটেও

### ৫. Save এর পরে redirect — homepage এ যাবে
`ProductEditor.tsx` এর `handleSave()` এ:
- এখন: save এর পর শুধু edit page এ থাকে (নতুন হলে edit এ navigate করে)
- নতুন behavior: save সফল হলে `navigate("/")` — homepage এ চলে যাবে
- "নতুন প্রোডাক্ট তৈরি" case এও same — homepage এ যাবে

## পরিবর্তিত files
- `src/components/admin/managers/SpecManager.tsx` — multi-value chip editor
- `src/components/admin/managers/NotesManager.tsx` — copy বাটন
- `src/components/admin/managers/VendorQuoteManager.tsx` — copy বাটন
- `src/pages/admin/ProductEditor.tsx` — MOQ remove, multi-price UI, save redirect to "/"
- `src/pages/ProductDetailPage.tsx` — specs chip render, multi-price render, MOQ remove
- Database update (insert tool): সব products এ `moq_bn=NULL, moq=NULL`

## যাচাই
- Spec এডিটরে label + একাধিক chip যোগ/ডিলিট কাজ করে
- Product page এ spec ছবির মতো দেখা যায়
- Price tab এ একাধিক entry যোগ করা যায়, save এর পর সব ফেরত আসে
- MOQ ঘর কোথাও নেই, পুরনো data DB তে clear
- নোটের Copy বাটনে clipboard কাজ করে
- Save দিলে "/" page এ চলে যায়
