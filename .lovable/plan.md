# ডাইরির বাকি পরীক্ষাগুলো নিজে চালিয়ে দেখা

## যা পরীক্ষা করব
1. **তিন মেশিন একসাথে** (GTO, ডিমাই, ডাবল ডিমাই) আপনার উদাহরণ দিয়ে: পাতা 4×7, শুরুর 8 পৃষ্ঠা আলাদা, ভেতরে 50 পাতা, 100 কপি, 4 রং, কাগজ 23×36 ৳5।
   - মোট দাম আপনার স্ক্রিনশটের সাথে মেলে কিনা: ডিমাই ৳5,330, ডাবল ডিমাই ৳6,650, GTO ৳7,570।
   - প্রতিটা লাইনে লেখা টুকরার সংখ্যা আর কেনা ফুল শিট মেলে কিনা।
2. **অন্য কাগজের পাতা** (যেমন মাঝে 4 পৃষ্ঠা আর্ট পেপার) যোগ করে একই মিল পরীক্ষা।
3. **সেলাই/গ্লু বাঁধাই** দিয়েও একবার একই পরীক্ষা।
4. **পাতায় চোখে দেখা:** ব্রাউজারে ডাইরি পাতা খুলে এই কাজ বসিয়ে কম্পিউটার আর মোবাইল দুই মাপে ছবি তুলে দেখব — ডিমাইতে "2 ভাগ (23×18) … এক প্লেটে সামনে-পিছন" লেখা ও নির্দেশ আসছে, GTO-তে "আলাদা প্লেট" আসছে।
5. কোথাও গরমিল পেলে সেখানেই ঠিক করব, তারপর আবার পরীক্ষা চালাব।

দামের নিয়ম বদলাবে না; শুধু ভুল পেলে লেখা/ছবি ঠিক হবে।

## Technical details
- Extend `src/lib/diary/__tests__/wtlabel.test.ts` (bun run) with 3 machines incl. dd at the rates seen in screenshots, insert case and `binding: "forma"` case; assert card totals and `ceil(pressSheets/parts) === fullSheets` for unique, inner and insert lines.
- Playwright on `/job?mode=diary` (sign in via `lovable auth-session` if the route needs it), fill inputs, click each machine card, screenshot layout step at 1280 and 390 widths.
