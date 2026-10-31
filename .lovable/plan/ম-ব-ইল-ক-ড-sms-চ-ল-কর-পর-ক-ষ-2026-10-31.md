# মোবাইল কোড (SMS) চালু করে পরীক্ষা

SMS অ্যাকাউন্টের যাচাই শেষ হয়েছে, আর 1000টি SMS ব্যালেন্স দেখা যাচ্ছে। এখন আসল পরীক্ষা করা হবে।

## ধাপ
1. SMS কোম্পানির সঙ্গে সংযোগ আবার পরীক্ষা করা হবে (৩–৪টি SMS খরচ হতে পারে)। "Please verify account" উত্তর আর আসে কি না, সেটা দেখা হবে।
2. সংযোগ ঠিক থাকলে অ্যাপের পাসওয়ার্ড রিসেটের "মোবাইল" পথ দিয়ে একটি বাংলাদেশি নম্বরে আসল কোড পাঠানো হবে। কোড এলে আপনি জানাবেন, তারপর কোড মিলিয়ে দেখা হবে।
3. মোবাইল দিয়ে সাইন-ইন ও নতুন অ্যাকাউন্ট খোলার কোডও একইভাবে পরীক্ষা করা হবে।
4. কোনো ভুল হলে (ভুল নম্বরের ধরন, বাংলা লেখা ভেঙে যাওয়া, কোম্পানির নতুন কোনো ত্রুটি) তখনই ঠিক করা হবে।
5. শুধু বাংলাদেশি নম্বরে SMS যাবে; বিদেশি নম্বরে আগের মতোই ইমেইলের পথ দেখাবে।

## যা আপনার কাছ থেকে লাগবে
- কোড পাঠানোর জন্য আপনার একটি বাংলাদেশি মোবাইল নম্বর (পরীক্ষার সময় অ্যাপেই লিখবেন, চ্যাটে দিতে হবে না)।
- আগের চাবি চ্যাটে দেখা গিয়েছিল, তাই কাজ ঠিক হলে SMS সাইট থেকে নতুন API key নিয়ে বদলে দেওয়া ভালো।

## Technical details
- Re-probe 24BulkSMSBD send endpoint via the existing `phone-auth` edge function (secret already stored); check response body for success / remaining errors.
- Verify OTP insert, expiry, attempt limits through curl_edge_functions; then browser flow on /signin forgot-password mobile path.
- Remove the `sms_not_ready` fallback path only once provider returns success.
