# ফ্রি ট্রায়ালের অপব্যবহার ঠেকানো (একজন = একবার ট্রায়াল)

## সমস্যা
একজন মানুষ ১০টা Gmail খুলে প্রতিবার নতুন ফ্রি ট্রায়াল নিতে পারে। শুধু ইমেইল দিয়ে এটা আটকানো যায় না, কারণ Gmail খোলা বিনা খরচে।

## আমার পরামর্শ — তিন স্তরের পাহারা (কাল লঞ্চের জন্য যথেষ্ট)

1. **একটা মোবাইল/ডিভাইস = একবার ট্রায়াল**
   - যে ফোন বা কম্পিউটার থেকে একবার ট্রায়াল নেওয়া হয়েছে, সেখান থেকে নতুন ইমেইলে অ্যাকাউন্ট খুললে ট্রায়াল পাবে না।
   - অ্যাকাউন্ট খুলবে, তবে "আটকে রাখা" অবস্থায় — চালাতে হলে টাকা দিতে হবে বা আপনি খুলে দেবেন।

2. **একটা মোবাইল নম্বর = একবার ট্রায়াল**
   - রেজিস্ট্রেশনে যে নম্বর দেয়, একই নম্বর দিয়ে আগে ট্রায়াল নেওয়া থাকলে আবার ট্রায়াল পাবে না।
   - এখনই SMS কোড (OTP) লাগবে না, তাই খরচ নেই। পরে চাইলে Twilio/বাংলাদেশের SMS গেটওয়ে দিয়ে কোড যাচাই যোগ করা যাবে।

3. **Admin-এ সতর্ক চিহ্ন**
   - সন্দেহজনক নতুন অ্যাকাউন্টের পাশে লাল লেবেল: "একই ডিভাইস আগে ব্যবহৃত" বা "একই নম্বর আগে ব্যবহৃত", আগের অ্যাকাউন্টের ইমেইলসহ।
   - আপনি চাইলে এক চাপে ট্রায়াল দিতে বা আটকে রাখতে পারবেন।

## ইমেইল আর মোবাইল দুটোই কি লাগবে?
হ্যাঁ — মানুষ সাধারণত দুটোই দেয়, এটা স্বাভাবিক। ইমেইল দিয়ে লগইন, মোবাইল দিয়ে ট্রায়াল একবারই। এতে সৎ ব্যবহারকারীর কোনো ঝামেলা নেই।

## যা বদলাবে না
- হিসাব, দাম, পুরোনো সদস্য, admin-এর বানানো অ্যাকাউন্ট — কিছুই বদলাবে না।
- পুরোনো সদস্যদের ট্রায়াল কেড়ে নেওয়া হবে না।

## Technical details
- New table `trial_claims` (phone_normalized, device_id, user_id, created_at), admin-only read via RLS.
- Device id: random id kept in localStorage + reuse existing device-seen record; sent at signup.
- Trial-start trigger (email confirmation) checks phone/device against `trial_claims`; on match, sets trial_ends_at null (account stays on hold) and stores a `duplicate_reason`.
- Admin member list shows the badge and linked earlier account.
- Tests for the "already used" rule.
- Limitation: browser data clear + new number can still bypass; OTP can be added later.
