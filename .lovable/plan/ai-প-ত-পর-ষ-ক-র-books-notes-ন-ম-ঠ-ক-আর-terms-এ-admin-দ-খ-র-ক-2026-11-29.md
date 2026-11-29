# AI পাতা পরিষ্কার, "Books & notes" নাম ঠিক, আর Terms-এ admin দেখার কথা

## ১. AI পাতা খুললেই বড় "How PressForma Hybrid AI works" বাক্স আর আসবে না
- AI পাতা প্রথমে খুললে শুধু লোগো, "What are we planning today?", ছোট লেখা আর প্রশ্নের বাক্স থাকবে।
- উপরের "How Hybrid AI works" বোতাম থাকবে। চাপলে তিন ধাপের ব্যাখ্যা (ডিভাইসে AI → Google Cloud → হিসাবের ইঞ্জিন) খুলবে। এটা বিচারকদের দেখানোর জন্য, তাই বোতামেই থাকবে।

## ২. "Books & notes" নামটা বদলানো
এই পাতায় আসলে টাকার হিসাব নেই — আছে Quick Tasks, অর্ডারের খাতা, স্টাফ/পার্টি নোট আর নোট। তাই ইংরেজিতে "Books" (মানে বই) শুনতে বেমানান।
- ইংরেজি নাম হবে: **"Orders & Notes"**
- বাংলা নাম আগের মতোই "হিসাব ও নোট" থাকবে।
- উপরের মেনু, মোবাইল মেনু, পাতার শিরোনাম আর AI-এর উত্তর — সব জায়গায় একই নতুন নাম।

## ৩. Terms-এ admin তথ্য দেখার কথা লেখা
একত্রিত Terms + Privacy + Refund পাতায় (বাংলা ও English) একটি ছোট অংশ যোগ হবে:
- account চালু রাখা, সাহায্য, পেমেন্ট যাচাই ও নিরাপত্তার জন্য অনুমোদিত admin ব্যবহারকারীর account তথ্য (নাম, email, ফোন, plan, ব্যবহারের তথ্য ও সেভ করা কাজ) দেখতে পারেন;
- এই তথ্য অন্য কাউকে বিক্রি বা দেখানো হয় না, শুধু ওই কাজেই ব্যবহার হয়।
- Admin আগে থেকে লেখা বদলে থাকলে সেই সেভ করা লেখার শেষে অংশটি যোগ হবে, বাকি লেখা অক্ষত থাকবে।

## Technical details
- `EstimatorWorkspace.tsx`: empty state থেকে `<HybridAiGuide />` সরানো; `AiEstimator.tsx`-এর toggle অপরিবর্তিত।
- Label "Books & notes"/"Books & Notes" → "Orders & Notes": `Books.tsx`, nav/menu, `autoTxDict` ("হিসাব ও নোট"), `appGuide.ts`, `schema.ts`; `src/lib/tx/*.json`-এ নতুন key যোগ যাতে englishCoverage/langCoverage tests pass করে। Route `/books` অপরিবর্তিত।
- Terms: `src/lib/sitePages` default 'terms' content-এ admin-access section; live `site_pages` row থাকলে migration দিয়ে section append (idempotent, already present হলে skip)।
- যাচাই: tests, build, browser-এ `/ai-estimator` ও Terms পাতা।
