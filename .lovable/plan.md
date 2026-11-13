# বইয়ে ১০টা ছবি বসানো

## কেন এখন ছবি দেখা যাচ্ছে না
আগের বার আপনার পাঠানো ১০টা ছবির ফাইল আমার দিক থেকে খোলা যায়নি। তাই ছবির জায়গাগুলো ঠিক করা আছে, কিন্তু ছবিগুলো বইয়ে ঢোকানো যায়নি। এজন্য PDF-এ এখনো কোনো ছবি আসছে না।

## যা করব
1. আপনি ১০টা ছবি আবার পাঠাবেন। আগের মতো একই ক্রমে পাঠালে ভালো হয় (১ ফয়েল বক্স, ২ স্ক্র্যাচ কার্ড, ৩ করোগেটেড প্লাই, ৪ কার্টন উদাহরণ, ৫ পেস্টিং মেশিন, ৬ স্ক্রু প্রেস, ৭ ফ্লাশ কাটিং, ৮ নন-ফ্লাশ কাটিং, ৯ কাঠের ডাই, ১০ ফয়েল/এমবোস ব্লক)।
2. প্রতিটা ছবি আগে থেকে ঠিক করা জায়গায় বসাব। ছবিগুলো পাতার পুরো চওড়ায় থাকবে, কোনো অংশ কাটা যাবে না, আর নিচে ছবির নম্বর ও ছোট বর্ণনা থাকবে।
3. বইয়ের পাতা খুলে দেখব প্রতিটা ছবি আসছে কি না, আর ছবির লেখা পড়া যাচ্ছে কি না।
4. PDF নামিয়ে খুলে দেখব ছবিগুলো PDF-এও আসছে কি না।

## Technical details
- The previous upload mount returned I/O errors, so no asset pointers exist in src/assets/book.
- On resend: lovable-assets create for each file to src/assets/book/img1..img10.<ext>.asset.json (names already referenced by fig "img" keys in content.ts).
- Verify with Playwright on /book-studio, then trigger PDF export and check images render (same-origin asset URLs).
