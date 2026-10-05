# ছোট সমস্যাগুলোর সমাধান

## 1. English বাছলে কোথাও বাংলা থাকবে না
- ভাষা English থাকলে এসব লেখা ইংরেজিতে দেখাবে: অর্ডারের নাম ("অর্ডার 1" → "Order 1"), "নিজের মাপ" → "Custom size", "নিজের দাম" → "Custom price", "শিট, কাটিং ও ছাপার সারাংশ" → "Sheet, cutting & print summary", "অন্য খরচ / যোগ" → "Other costs / Add" ইত্যাদি।
- Job, এক শিটে অনেক কাজ, অটো গ্যাং, ম্যাগাজিন, ডাইরি, সেটিং, কাটিং — সব জায়গায় খুঁজে প্রতিটা স্থির বাংলা লেখার পাশে ইংরেজি দেওয়া হবে।
- আপনার নিজের লেখা নাম (কাস্টমার, কাজের নাম) যেমন লিখবেন তেমনই থাকবে।

## 2. মোবাইলে চাপা ছোট বাক্স ঠিক করা
- "অন্য খরচ"-এর লাইন: নাম এক সারিতে, তার নিচে দাম আর মুছার বোতাম — দামের বাক্স পুরো চওড়া হবে, সংখ্যা পুরোটা দেখা যাবে।
- কোটেশনের লাইন আইটেম: বিবরণের ঘর উপরে পুরো চওড়া, নিচে Qty আর Rate পাশাপাশি। বড় পর্দায় আগের মতো এক সারিতে থাকবে।
- একই ধরনের অন্য চাপা বাক্সও খুঁজে ঠিক করা হবে।

## 3. কোটেশন PDF-এ বিবরণ ফাঁকা আসা
- প্রথমে আসল কারণ যাচাই: বিবরণ লিখে PDF বানিয়ে দেখা হবে লেখা হারাচ্ছে কোথায় (সেভ না হওয়া, নাকি বাংলা/বিশেষ অক্ষর PDF-এ না আঁকা)।
- তারপর ঠিক করা হবে যাতে বাংলা ও ইংরেজি দুই ধরনের বিবরণই PDF-এ পরিষ্কার আসে, লম্বা হলে পরের লাইনে যায়।
- মোট টাকা ও বাকি সব আগের মতো থাকবে।

## যাচাই
- English চালু করে মোবাইল মাপে প্রতিটা পাতা দেখে কোনো বাংলা লেখা বাকি আছে কিনা।
- মোবাইলে বাক্সগুলোর ছবি তুলে দেখা।
- বাংলা ও ইংরেজি বিবরণ দিয়ে কোটেশন PDF নামিয়ে মিলিয়ে দেখা।

## Technical notes
- Hardcoded Bangla strings in Job.tsx, orders.ts (default tab label rendered per lang), PresetSelect, ProductionSummary, StepUI, JobSegment, SimpleSegment extra-cost rows, PaperMachineBox, DiaryPart, AutoGang, ManualGang, Magazine get `bn ? … : …` pairs.
- Extra-cost row and Quotation line grid (`grid-cols-[1fr_80px_100px]`) become stacked on small screens (`grid-cols-2` / `sm:` breakpoints).
- PDF: inspect `src/lib/quotation/index.ts` line drawing (`splitText` of description) and `pdfText.ts` font handling; fix whichever path drops the text.
