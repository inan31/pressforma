## পরিবর্তনগুলো

### ১. Product detail page এর notes এ Copy বাটন
`src/pages/ProductDetailPage.tsx` এ দুই জায়গায়:
- **অভ্যন্তরীণ নোট section** (~line 425-437) — প্রতিটা note card এর ডান-উপরে ছোট "📋 কপি" বাটন (ghost variant, h-7, text-xs)
- **Vendor modal notes** (~line 217-229) — vendor open করলে যে notes দেখায় সেখানেও একই কপি বাটন

ক্লিক করলে `navigator.clipboard.writeText(n.content)` + toast "কপি হয়েছে"। `Copy` icon ও `toast` import যোগ করতে হবে।

### ২. SpecManager — single box (Bn/En আলাদা বাদ)
`src/components/admin/managers/SpecManager.tsx`:
- **Label:** এখন দুটো input (`nameBn` + `nameEn`)। বদলে একটাই input। DB তে `spec_name_bn` ও `spec_name` দুই কলামেই একই value save হবে।
- **Values chip:** এখন `newBn` + `newEn` দুটো input। বদলে একটাই input। Chip এ "/ english" suffix বাদ। `valsBn` ও `valsEn` দুটোতেই একই array save হবে।
- পুরনো data load এ `spec_value_bn` থাকলে সেটা, না থাকলে `spec_value` দেখাবে।
- ProductDetailPage এর spec render এ change লাগবে না।

### ৩. "Drive Link" → শুধু "Link"
- `src/components/admin/managers/SourceFileManager.tsx`:
  - line 86: `"Drive link যোগ হয়েছে"` → `"Link যোগ হয়েছে"`
  - line 121: বাটন `"Drive Link"` → `"Link"`
- `src/pages/ProductDetailPage.tsx` line 114: `"Drive Link"` → `"Link"` (attachment label render)
- `MediaAttachmentsPanel.tsx` — কোথাও "Drive Link"/"Drive link"/"ড্রাইভ লিংক" থাকলে → "Link"

## পরিবর্তিত files
- `src/pages/ProductDetailPage.tsx`
- `src/components/admin/managers/SpecManager.tsx`
- `src/components/admin/managers/SourceFileManager.tsx`
- `src/components/admin/managers/MediaAttachmentsPanel.tsx`

## যাচাই
- Product page এ প্রতিটা internal note ও vendor note এ কপি বাটন কাজ করে
- Spec editor এ একটাই label box + একটাই value input, chip যোগ/ডিলিট ঠিক
- কোথাও "Drive Link"/"Drive link"/"ড্রাইভ লিংক" শব্দ নেই — শুধু "Link"
