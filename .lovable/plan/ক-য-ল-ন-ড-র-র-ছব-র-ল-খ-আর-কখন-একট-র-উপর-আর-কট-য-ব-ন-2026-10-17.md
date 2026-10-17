# ক্যালেন্ডারের ছবির লেখা আর কখনো একটার উপর আরেকটা যাবে না

## কেন এখনো ঘিঞ্জি (সোজা উত্তর)
আগেরবার আমি শুধু হিসাবের পরীক্ষা চালিয়েছিলাম। ছবিটা নিজের চোখে খুলে দেখিনি, এটাই আমার ভুল। আপনার ছবি দেখে আসল কারণ তিনটা পাওয়া গেছে:
1. **প্রতিটা শব্দ আলাদা লাইনে যায়।** "শেষ / পরের বছরের ক্যালেন্ডার" ভেঙে ৫ লাইন হয়ে যাচ্ছে: শেষ, /, পরের, বছরের, ক্যালেন্ডার। ঘরে এত লাইনের জায়গা নেই।
2. **লেখার মাপ শুধু চওড়া দেখে ছোট হয়, উচ্চতা দেখে না।** তাই লাইনগুলো নিচে নেমে "পাতা 3" লেখার উপর চড়ে যায়।
3. **ছোট ঘরে পুরো লম্বা নাম লেখা হয়।** "সেপ্টেম্বর–অক্টোবর" এর মতো নাম এত ছোট হয়ে যায় যে পড়া যায় না।

## যা ঠিক করব
1. **ছবির ঘরে ছোট নাম**:
   - বছরের পাতা: "শেষ / পরের বছরের ক্যালেন্ডার" এর বদলে ঘরে লেখা হবে **"পরের বছর"** (Next year)
   - কভার: **"কভার"** (Cover)
   - মাস: ছোট নাম, যেমন "সেপ্টে–অক্টো", "জানু–জুন", "নভে–ডিসে" (Sep–Oct, Jan–Jun)
   - পুরো নাম আগের মতোই কার্ডের উপরে "সামনের নকশা / পিছনের নকশা" লাইনে থাকবে।
2. **সর্বোচ্চ ২ লাইন**: নাম ভাঙলে শব্দ মিলিয়ে দুই লাইনে ভাগ হবে। একা "/" বা একা একটা শব্দের লাইন আর থাকবে না।
3. **ঘরের দুই ভাগ, কখনো মিশবে না**: ঘরের উপরের দিকে মাসের নাম, নিচের দিকে "পাতা N"। লেখার মাপ চওড়া আর উচ্চতা দুটো দেখে ঠিক হবে, তাই নিজের ভাগের বাইরে যাবে না।
4. **খুব চ্যাপ্টা ঘর হলে** (যেমন ১৩ শিটের লম্বা পাতা) নাম আর "পাতা N" পাশাপাশি না বসে মাপমতো ছোট হয়ে নিজের জায়গায় থাকবে।
5. ইংরেজি বাছাই করলে ছবির ঘরের সব লেখা ইংরেজিতে আসবে।

## যা বদলাবে না
দাম, প্লেট, শিট, মেশিন বাছাই, সেভ আর PDF আগের মতোই থাকবে। শুধু ছবির লেখার সাজ বদলাবে। নোটবুক/ডাইরির ছবিতেও একই নিয়ম কাজ করবে, ফলে সেখানেও লেখা উপচে পড়বে না।

## এবার কীভাবে যাচাই করব (চোখে দেখে)
- অ্যাপে সাইন ইন করে ডেস্ক ক্যালেন্ডার খুলব: প্রতি পাশে ১, ২, ৩, ৬ মাস, আর ৭ ও ১৩ শিট। ওয়াল ক্যালেন্ডারও খুলব।
- কম্পিউটার (1280) আর মোবাইল (390) দুই মাপে, বাংলা আর ইংরেজি দুই ভাষায় ছবি তুলব।
- প্রতিটা ছবি নিজে দেখে নিশ্চিত হব যে কোনো লেখা আরেকটার উপর নেই, ঘরের বাইরে নেই। এরপরেই "ঠিক আছে" বলব।
- ক্যালেন্ডারের পুরোনো হিসাবের পরীক্ষাগুলোও চালাব।

## Technical details
- `src/lib/diary/compute.ts`: add `short` bn/en to `DeskCalendarSide` (MONTHS_SHORT_BN/EN; cover "কভার"/"Cover", year "পরের বছর"/"Next year"); add `calendarCellLabel(d, page, bn)` returning short; keep `calendarSideLabel` (full) for lists/PDF unchanged.
- `src/components/press/DiaryPart.tsx`: pass `calendarCellLabel` as FormaSheet `cellLabel` for calendar (both places); `months()` lists keep full labels.
- `src/components/magazine/FormaSheet.tsx` Side: new `wrap2(label)` = balanced split into max 2 lines on spaces/dashes (drop standalone "/"); `fit()` takes cell width and the label zone height (top ~55% of cell) so `fontSize ≤ zoneH / (lines × 1.15)`; place label block centered in zone with tspans computed from that; sub-label fixed in bottom zone (~0.8 cellH) with its own width/height fit.
- Add test in `calendar.test.ts`: short labels exist for every desk side and are ≤ 12 chars; wrap2 never returns > 2 lines or a "/"-only line.
- Playwright screenshots with session restore; check element screenshots of each FormaSheet.
