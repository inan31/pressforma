# একই মোবাইল/ইমেইলে দ্বিতীয় অ্যাকাউন্ট আটকানো

## সমস্যা
Admin থেকে নতুন সদস্য খোলার সময় অন্য সদস্যের (বা সদস্য-আবেদনের) মোবাইল নম্বর দিলেও অ্যাকাউন্ট খুলে যায়। এতে মোবাইল দিয়ে সাইন-ইন করলে দুজনের অ্যাকাউন্ট গুলিয়ে যেতে পারে।

## যা করা হবে
1. **Admin নতুন সদস্য খোলা:** সংরক্ষণের আগে সব মোবাইল নম্বর (মূল + অতিরিক্ত) শেষ ১০ সংখ্যা দিয়ে মিলিয়ে দেখবে — সদস্য তালিকা ও সদস্য-আবেদন দুই জায়গায়। মিললে অ্যাকাউন্ট খুলবে না, লাল লেখা: "এই মোবাইল নম্বরে আগে থেকেই একটি অ্যাকাউন্ট আছে: (নাম/ইমেইল)"। ইমেইল মিললেও একইভাবে স্পষ্ট লেখা।
2. **Admin সদস্যের তথ্য বদলানো:** অন্য কারো নম্বর বসিয়ে সংরক্ষণ করা যাবে না, একই বার্তা।
3. **গ্রাহক নিজে My Account-এ নম্বর বদলানো/যোগ করা:** অন্য অ্যাকাউন্টের নম্বর হলে আটকাবে।
4. **Database-এ শেষ পাহারা:** profile-এ এমন নম্বর সেভ হতে দেবে না যেটা অন্য কারো profile-এ আছে (যেকোনো পথ দিয়ে এলেও)।
5. **পুরোনো ডুপ্লিকেট খোঁজা:** এখন যেসব অ্যাকাউন্টে একই নম্বর আছে, তার তালিকা বের করে আপনাকে দেখাব — কোনটা রাখবেন আপনি ঠিক করবেন; নিজে থেকে কিছু মুছব না।
6. **মোবাইল সাইন-ইন:** একই নম্বরে একাধিক অ্যাকাউন্ট থাকলে ভুল অ্যাকাউন্টে ঢোকানোর বদলে বার্তা দেবে "ইমেইল দিয়ে সাইন ইন করুন"।

## Technical details
- admin-control `create-user`/`save-member`: profiles.phone + phones[] last-10-digit match, plus intl_signups.phone (excluding the same user) → 409 with owner name/email.
- Migration: trigger on profiles (BEFORE INSERT/UPDATE) raising on duplicate last-10 key across phone/phones; Account UI shows friendly message.
- phone-auth login: if login_emails_for_phone returns >1, return `ambiguous`.
- Read-only query to list existing duplicates before adding the trigger (trigger only checks changed rows so old data never blocks unrelated saves).
- Add a test for the phone-key matching rule.
