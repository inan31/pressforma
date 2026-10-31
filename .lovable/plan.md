# বিদেশি গ্রাহকদের মোবাইলে OTP (Telnyx দিয়ে)

## জরুরি নিরাপত্তা
আপনি চাবিটি (API key) চ্যাটে লিখে দিয়েছেন, তাই এটি আর গোপন নেই। Telnyx-এ গিয়ে এই key মুছে একটি নতুন key বানান। নতুন key একটি নিরাপদ ফর্মে বসাবেন, চ্যাটে লিখবেন না। চ্যাটে দেওয়া key আমি ব্যবহার করব না।

## কী হবে
- বাংলাদেশি নম্বর (+880): আগের মতোই 24BulkSMSBD দিয়ে কোড যাবে, কিছু বদলাবে না।
- বিদেশি নম্বর: Telnyx-এর কেনা US নম্বর থেকে কোড যাবে।
- একই নিয়ম দুই জায়গায়: কোড ৫ মিনিট টিকবে, ৫ বার ভুলে বাতিল, ৬০ সেকেন্ড পরে আবার পাঠানো, দিনে সর্বোচ্চ ৫টি।
- খরচ বাঁচাতে শুধু Telnyx-এ যে দেশগুলো চালু রেখেছেন সেখানেই পাঠানো যাবে; বাকি দেশে "ইমেইল ব্যবহার করুন" বার্তা দেখাবে।
- বিদেশি রেজিস্ট্রেশনেও মোবাইল কোড মিলানো বাধ্যতামূলক হবে, যাতে বিভিন্ন ইমেইল দিয়ে বারবার ফ্রি ট্রায়াল নেওয়া না যায়; একটি যাচাই করা নম্বর দিয়ে একবারই ট্রায়াল।
- Telnyx-এর ব্যালান্স শেষ হলে বা ত্রুটি হলে গ্রাহক সহজ ভাষায় বার্তা পাবেন।

## ধাপ
1. নিরাপদ ফর্ম খুলব: নতুন Telnyx key এবং আপনার Telnyx নম্বর (+1 239 445 1280) সেখানে বসাবেন।
2. মোবাইল কোড পাঠানোর ব্যবস্থায় বিদেশি নম্বরের জন্য Telnyx যুক্ত করব।
3. রেজিস্ট্রেশন পাতায় বিদেশি নম্বরেও কোড পাঠানো/মিলানো চালু করব।
4. আপনার অনুমতি নিয়ে একটি পরীক্ষামূলক কোড পাঠাব (১টি SMS খরচ হবে)।

## Technical details
- Secrets: TELNYX_API_KEY, TELNYX_FROM_NUMBER (via add_secret).
- phone-auth edge function: route by E.164 prefix; +880 → 24BulkSMSBD, else → POST https://api.telnyx.com/v2/messages {from,to,text}. Reuse existing OTP table, rate limits, claim_signup.
- Register.tsx: require verified OTP for intl numbers too; map Telnyx destination-not-allowed errors to an email-fallback message; add translations (coverage tests).
