# আবেদন বা সদস্য মুছলে কিছুই যেন না থাকে

## যা পেলাম
- মুছলে লগইন, প্রোফাইল, হিসাবের কাজ, অর্ডার, নোট ঠিকমতোই মুছে যায়।
- কিন্তু কিছু জিনিস বাদ পড়ে থাকে:
  - **সদস্য মুছলে** থেকে যায়: কুইক কাজ, তার সেটিং (কাগজ/রেট), নোটিশ পড়ার চিহ্ন, admin-এর লেখা নোট, রেজিস্ট্রেশনের তথ্য, সাবস্ক্রিপশন বাতিলের অনুরোধ, পাসওয়ার্ড লিংক।
  - **আবেদন মুছলে** থেকে যায়: ছবি/ভিডিও/অডিও ফাইল, তার সেটিং, নোটিশ পড়ার চিহ্ন, বাতিলের অনুরোধ, পাসওয়ার্ড লিংক।
- আগে মোছা মানুষদের কিছু অবশিষ্ট এখনো আছে: ৩টা কুইক কাজ, ২টা সেটিং, ৬টা নোটিশ-চিহ্ন, ১টা রেজিস্ট্রেশন, ১টা ডিভাইস, ১টা বাতিলের অনুরোধ।
- ৫৭টা পুরোনো ফাইল আছে Printingsun আমলের পুরোনো ফোল্ডারে, এই অ্যাপের নয় — এগুলো ছোঁব না।

## যা করব
1. আবেদন মোছা আর সদস্য মোছা — দুটোই একই পূর্ণ তালিকা দিয়ে সব মুছবে, ফাইলসহ।
2. কোনো ধাপ ব্যর্থ হলে "মোছা যায়নি" দেখাবে, আধা-মোছা অবস্থায় চুপচাপ থাকবে না।
3. আগে মোছা মানুষদের ওপরের অবশিষ্টগুলো একবার পরিষ্কার করব।
4. একজন পরীক্ষার ব্যবহারকারী বানিয়ে মুছে দেখব কিছু থাকে কিনা।
5. Admin-এর কাজের ইতিহাসে (audit) "কে কাকে মুছেছে" লেখা থাকবে — এটা ইচ্ছা করেই রাখা।

## Technical details
- `supabase/functions/admin-control/index.ts`: shared `purgeUser(id)` — tables: আগের সব + `quick_tasks, user_settings, notice_seen_keys, admin_member_notes, intl_signups, subscription_cancel_requests, password_link_codes, user_roles`; buckets: note-images, note-audio, work-videos, order-files, quotation-files, quick-media, admin-files; error check per table; then `auth.admin.deleteUser` + profiles. Redeploy.
- One-off data cleanup of rows whose user_id no longer exists in auth.users (listed tables only).
