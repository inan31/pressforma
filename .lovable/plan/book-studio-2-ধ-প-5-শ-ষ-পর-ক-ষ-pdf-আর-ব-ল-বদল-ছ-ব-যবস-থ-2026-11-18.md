# Book Studio 2 — ধাপ 5: শেষ পরীক্ষা, PDF আর "বাংলা বদলেছে" ব্যবস্থা

রং বা নকশা বদলাবে না।

## 1. ছবির ভেতরের বাংলা লেখার তালিকা
- বইয়ের সব ছবি একটা একটা করে দেখব।
- কোন ছবির ভেতরে বাংলা লেখা আছে, তার তালিকা দেব: ছবির নম্বর, পাতা নম্বর আর কী লেখা আছে।
- এই ধাপে ছবি বদলাব না। তালিকা দেখে আপনি বলবেন কোনগুলো নতুন করে বানাতে হবে।

## 2. খালি পাতা ঠিক করা
- পরিভাষা কোষের শেষ পাতায় মাত্র 2টা লাইন আছে। লাইনের ফাঁক সামান্য কমিয়ে আগের পাতায় তুলব।
- অন্য কোনো পাতা অর্ধেকের বেশি খালি থাকলে খুঁজে বের করে একই উপায়ে ঠিক করব।

## 3. ইংরেজি PDF পরীক্ষা
- High Quality PDF নামিয়ে খুলে দেখব: সব পাতা আছে কিনা, font ঠিক আসছে কিনা, ছবি ঝাপসা হচ্ছে কিনা।
- ফাইলের নাম হবে Printing-Press-Handbook-EN.pdf।

## 4. "বাংলা বদলেছে" চিহ্ন আর আবার অনুবাদের বোতাম
- বাংলা Book Studio-তে কোনো লেখা বদলালে Book Studio 2-তে সেই অংশের পাশে হলুদ চিহ্ন দেখাবে: "Bangla changed"।
- পাশে বোতাম থাকবে: "আবার অনুবাদ"। চাপলে শুধু ওই অংশটা সহজ ইংরেজিতে নতুন করে লেখা হবে।
- চাইলে ইংরেজি লেখা নিজের হাতেও বদলাতে পারবেন।
- Book Studio 2-এর নিজের হাতে করা পরিবর্তন অনলাইনেও জমা থাকবে, যাতে অন্য ফোন বা কম্পিউটার থেকেও দেখা যায়।
- খরচ: প্রতিবার "আবার অনুবাদ" চাপলে আপনার workspace-এর credit থেকে খুব সামান্য খরচ হবে। আমার কাজের credit লাগবে না।

## Technical details
- Change detection: English edits live in `book-edits-en`; Bangla edits in `book-edits-bn`/cloud `book_edits`. Book Studio 2 loads the Bangla edit map read-only; a block is "changed" when a Bangla edit exists for its key and differs from the `src:<key>` value stored when that block was last retranslated.
- Cloud for English: add `lang` column (default 'bn') to `book_edits` with unique (user_id, lang), or a separate row keyed by lang; keep existing bn rows working.
- Retranslate: new edge function `book-translate` (admin-only check via has_role), Lovable AI Gateway Responses API, model `openai/gpt-6-astra`, same simple-English rules as the batch script; returns the English string(s) for the block; client saves to English edits plus `src:<key>`. Handle 402/429 with a clear message.
- Pagination tweak: reduce glossary table row padding in `.bk-en` only if needed; no colour changes.
- Picture audit: screenshot every figure, OCR/visual check for Bangla script, report list in chat.
