# Admin সদস্যের "সংরক্ষিত কাজ" গুছানো

## যা বদলাবে
- উপরের সারিতে থাকবে শুধু: **হিসাবের কাজ · বিল / ক্যাশ মেমো · অর্ডারের খাতা · কর্মচারী ও অন্যান্য খাতা · নোট**।
- উপর থেকে "অটো লেআউট", "ডিজিটাল প্রিন্ট", "কালার লেজার", "বই ও ম্যাগাজিন" বাটন সরে যাবে।
- "হিসাবের কাজ"-এর নিচের ছোট সারিতে সব আসবে, একবারই:
  সব · একক জব · এক শিটে অনেক কাজ · অটো লেআউট · ম্যাগাজিন / বই · ডাইরি / নোটবুক · ক্যালেন্ডার · ডিজিটাল ব্যানার · কালার লেজার · ব্ল্যাংক হিসাব
- "বক্স" বাদ যাবে।
- প্রতিটার পাশে সঠিক সংখ্যা, "সব"-এ সবগুলোর মোট।
- কাজের কার্ড আগের মতোই দেখাবে; কোনো সংরক্ষিত কাজ বদলাবে বা মুছবে না।

## Technical
- `MemberDetail.tsx`: `workTypes` থেকে gang/digital/laser/magazine বাদ; job tab খুললে job_quotations + gang_layouts + digital_jobs (digital/laser engine) + magazine_plans সব পাতা এনে একসাথে রাখা, প্রতিটা row-এ type ও নিজের table ট্যাগ করে `WorkCard`-এ সঠিক table পাঠানো।
- `JOB_SUBS` = single, many, auto, magazine, diary, calendar, digital, laser, blank (box বাদ)। job_quotations-এর magazine subtype আর magazine_plans একই "ম্যাগাজিন / বই"-তে গোনা।
- Sub-filter ও pagination client-side (২৫ করে)।
