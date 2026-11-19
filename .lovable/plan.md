# Amazon KDP-র জন্য তৈরি কভার ও ভেতরের পাতার ফাইল

## যা বানিয়ে দেব
1. **পুরো কভার PDF (এক ফাইলে)**: বাঁ দিকে Back cover, মাঝে Spine (বইয়ের পিঠ), ডান দিকে Front cover। বইয়ের এখনকার কভারের রঙ, ছবি আর লেখা অপরিবর্তিত থাকবে।
   - Spine-এ লেখা: বইয়ের নাম + Inan Mohammad।
   - Back cover-এর নিচে ডানে barcode-এর জায়গা ফাঁকা রাখা হবে, যাতে Amazon নিজেই ISBN barcode বসাতে পারে।
   - মাপ: A4 trim, চারদিকে 0.125 inch bleed, Premium color কাগজ অনুযায়ী spine-এর চওড়া ঠিক করা হবে।
2. **শুধু ভেতরের পাতার PDF (Interior)**: সামনের ও পেছনের কভার পাতা বাদ দিয়ে, কারণ Amazon-এ ভেতরের ফাইলে কভার থাকলে বইয়ে কভার দুইবার ছাপা হবে। আপনি আগে যে ফাইল upload করেছেন, সেটির বদলে এটা দেবেন।
3. দুটো ফাইলই Files-এ রেখে দেব, আপনি সরাসরি ডাউনলোড করতে পারবেন।

## পরীক্ষা
- প্রতিটা ফাইল ছবিতে রূপান্তর করে দেখব: লেখা কাটা যাচ্ছে কিনা, spine-এ লেখা মাঝখানে কিনা, barcode-এর জায়গা ফাঁকা কিনা।
- ভেতরের পাতার সংখ্যা গুনে সেই অনুযায়ী spine-এর মাপ মেলাব।

## আপনার কাজ (পরে)
- KDP-তে Manuscript-এ নতুন Interior PDF আবার upload।
- Cover-এ "Upload a cover you already have" বেছে কভার PDF upload।
- KDP-তে A4, Bleed, Premium color নির্বাচিত আছে কিনা মিলিয়ে নেবেন।

## Technical details
- Existing BookStudio KDP cover/interior export logic (`BookStudio.tsx`) reuse; render via Playwright on the running preview, save to `/mnt/documents/`.
- Spine width = pages × 0.002347 in (premium color); cover width = 2×(8.268+0.125) + spine; height = 11.693+0.25 in.
- QA with pdftoppm on every output.
