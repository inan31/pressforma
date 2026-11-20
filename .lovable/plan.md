# উর্দু বই সম্পূর্ণ করা — বাকি সব কাজ

১ নম্বর অধ্যায় শেষ। বাকি কাজগুলো একই যত্নে, ধাপে ধাপে করা হবে। প্রতিটি ধাপ শেষে যাচাই হবে, তারপর পরের ধাপ। বাংলা, English আর Hindi বই আগের মতোই থাকবে।

## ধাপ ১ — অধ্যায় 2 থেকে 5
- কাগজ ও বোর্ড, CTP ও কালার, মেশিন, ইম্পোজিশন: সহজ উর্দুতে পুরো লেখা, টেবিল আর নোট।
- যাচাই: সব অংশ ইংরেজির সঙ্গে একই ক্রমে আছে কি না, সব সংখ্যা মেলে কি না, কোনো লাইন ইংরেজিতে রয়ে গেছে কি না।

## ধাপ ২ — অধ্যায় 6 থেকে 10
- ফ্ল্যাট কাজ, ফোল্ডিং, বই আর ডায়েরি, কভার আর স্পাইন, প্যাকেজিং আর ডাই।
- একই যাচাই।

## ধাপ ৩ — অধ্যায় 11 থেকে 14
- ফিনিশিং, চেকলিস্ট, সমস্যা আর সমাধান, শব্দকোষ (শব্দকোষে ইংরেজি শব্দের পাশে উর্দু মানে থাকবে)।
- একই যাচাই।

## ধাপ ৪ — বইয়ের শুরুর আর শেষের পাতা
- সামনের cover, ভেতরের title পাতা, ভূমিকা, লেখকের পরিচয় (Inan Mohammad, Owner, Sun Printing & Packaging, Dhaka, Bangladesh; info@printingsun.com — কোনো বাড়তি দাবি নয়), disclaimer, back cover।
- "CHAPTER 1"-এর জায়গায় "باب 1", "Figure"-এর জায়গায় "تصویر", পাতার মাথার লেখা আর বইয়ের ভেতরের অন্য সব স্থায়ী লেখা উর্দুতে।
- সূচিপত্র নিজে থেকেই পুরো উর্দু হয়ে যাবে।

## ধাপ ৫ — চেহারা আর PDF
- ডান থেকে বামে পড়ার ঠিকঠাক সাজ: লাইনের ফাঁক, টেবিল, তীর চিহ্ন, তালিকার বিন্দু।
- কোনো পাতায় লেখা উপচে পড়ছে কি না পুরো বই ঘুরে দেখা।
- Small PDF (মোবাইল), High Quality PDF আর Amazon ভেতরের পাতা ও cover — তিনটাই ডাউনলোড করে খুলে দেখা যে উর্দু অক্ষর ঠিক জোড়া লাগছে।

## ধাপ ৬ — শেষ যাচাই
- পুরো বইয়ে কোথাও ইংরেজি লাইন বাকি আছে কি না খোঁজা (মেশিনের নাম, মাপ, সূত্র ইচ্ছা করেই ইংরেজিতে থাকবে)।
- কয়েকটি পাতার ছবি আপনাকে দেখানো।
- কী যাচাই হয়েছে আর কী হয়নি — স্পষ্ট করে জানানো।

## যা বদলানো সম্ভব নয়
- ছবির (diagram) ভেতরের লেখা ছবির মধ্যেই আঁকা, তাই ইংরেজিই থাকবে; ছবির নিচের ক্যাপশন উর্দু হবে।
- AI অনুবাদ — বিক্রির আগে একজন উর্দু-জানা মানুষ দিয়ে পড়ানো উচিত।

## Technical details
- Translate via /tmp/ur/chN.py lists → build.py writes src/lib/book/ur/chN.ts from English structure (asserts block/table/flow shape); register in content.ur.ts BLOCKS_UR.
- urduBook.test.ts: run after every chapter batch; extend to require all 14 chapters and an English-leftover scan (Latin-only blocks flagged unless allow-listed).
- Front/back matter: ur/front.ts mirroring hi/front.ts (titles + blocks by index), BackUr component, UR_UI label map like HI_UI; L() picks UR_UI when UR; cover strings via UR branches.
- CSS: tune .bk-ur line-height/list bullet side/flow arrows (← for RTL horizontal flows); check html-to-image font embedding for Nastaliq in PDFs.
- Playwright: page count, overflow scan, PDF downloads (small + HQ + KDP) and page-count check.
