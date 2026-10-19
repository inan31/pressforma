# অনলাইন দেখা, সদস্য মুছে ফেলা, আর একক জবের ছোট ঠিক

## ১. কে অনলাইনে আছে — কেন দেখা যাচ্ছে না
কারণ পেয়েছি: সদস্যের অ্যাপ প্রতি মিনিটে "আমি আছি" সংকেত পাঠানোর কথা, কিন্তু সংকেতটা আসলে কখনো পাঠানোই হচ্ছিল না। তাই ডিভাইসের তালিকা একদম খালি (০টা), সবাই অফলাইন দেখায়। এটা ঠিক করব। তারপর সদস্য তালিকায় সবুজ বিন্দু, "এখন অনলাইন", ডিভাইসের সংখ্যা ঠিকমতো আসবে।

## ২. সদস্যের অ্যাকাউন্ট মুছে ফেলা (শুধু অ্যাডমিন)
- সদস্যের পাতায় "অ্যাকাউন্ট নিয়ন্ত্রণ"-এর বোতামগুলোর পাশে লাল **"অ্যাকাউন্ট মুছে ফেলুন"** বোতাম।
- সদস্য তালিকার প্রতিটা সারিতেও একটা ছোট মুছে ফেলার বোতাম।
- চাপলে আগে সতর্কবার্তা আসবে: সব কাজ, নোট, খাতা, ছবি চিরতরে মুছে যাবে। নিশ্চিত করতে সদস্যের ইমেইল লিখতে হবে। আগে "তথ্য ডাউনলোড" করে রাখার পরামর্শও দেখাবে।
- নিজের অ্যাকাউন্ট বা অন্য অ্যাডমিনকে মোছা যাবে না।
- কে, কখন মুছেছে — অ্যাডমিনের হিসাবের খাতায় লেখা থাকবে।

## ৩. অ্যাডমিনের পিন: "সদস্য মুছতে পিন চাইবে"
- আমার অ্যাকাউন্ট → নিরাপত্তা — পিন কোড-এ, শুধু অ্যাডমিন দেখবেন নতুন সুইচ: **"সদস্য মুছতে পিন চাইবে"** (চালু/বন্ধ)।
- চালু থাকলে সদস্য মুছতে গেলে পিন চাইবে। ভুল পিন দিলে মুছবে না। পিনটা সার্ভারেও আবার যাচাই হবে।

## ৪. প্রিন্টিং ছাড়া কাটিং (বক্স, ফোম)
- "কাটার গ্যাপ" নাম বদলে হবে **"প্রতিটা প্রোডাক্টের মাঝে গ্যাপ"**। হিসাব বদলাবে না।

## ৫. একক জব
- "আরও সেটিং (গ্রিপার, মার্জিন, প্রোডাক্টের মাঝে গ্যাপ)" বোতাম চোখে পড়ার মতো হবে: চারপাশে মোটা রঙিন দাগ, হালকা রঙের পেছন, বড় লেখা, পাশে খোলার তীর।
- "অন্যান্য খরচ" বাক্সের চারপাশের দাগ পরিষ্কার হবে, নিচের দাগও দেখা যাবে। নিচের মোট খরচের বাক্স থেকে একটু ফাঁক থাকবে।
- আরও সেটিং-এর ভেতর থেকে **"কাটিং (মোট টাকা)"** ঘর সরানো হবে। পুরোনো সেভে কাটিংয়ের টাকা লেখা থাকলে সেটা দামে আগের মতোই থাকবে, শুধু নতুন করে লেখার ঘর থাকবে না।

## যাচাই
- পরীক্ষা অ্যাকাউন্টে ঢুকে দেখব ডিভাইস তালিকায় সংকেত আসছে আর অ্যাডমিন তালিকায় সবুজ বিন্দু দেখাচ্ছে।
- একটা পরীক্ষার সদস্য বানিয়ে, পিন চালু রেখে মুছে দেখব।
- একক জব আর কাটিং পাতা খুলে ছবি তুলে দেখব।

## Technical details
- Root cause (confirmed: `user_devices` has 0 rows): `DeviceHeartbeat` calls `void supabase.from("user_devices").upsert(...)` without awaiting/`.then` — PostgREST builders are lazy, so no request is sent. Add `.then(() => {})`. Grants/RLS already allow it.
- Delete: new `admin-control` action `delete-member` — requires admin role (existing check), rejects self/admins, confirms email match, verifies admin PIN server-side when lock `member_delete` is on (via `check_app_pin` under the caller's auth client), removes storage objects for the user in known buckets, deletes rows in the 13 work tables + profile/access/notes/devices, then `auth.admin.deleteUser`; audit `member_deleted`. Redeploy function.
- PIN: add `member_delete` to `LockArea`/`LOCK_AREAS`, shown only when `isAdmin`; `set_app_locks` stores arbitrary keys in `locks` jsonb (verify before relying; extend if it whitelists keys).
- `SimpleSegment.tsx` label rename; `JobSegment.tsx` summary styling, remove cutting field (keep `s.cutting` in compute for old saves), other-costs box `border-2` + `mb-4`.
