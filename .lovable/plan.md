# নোটিশ এক ফোনে পড়লে অন্য ফোনেও "পড়া" দেখানো

## সমস্যা কোথায় (যাচাই করা)
- নোটিশ "পড়া হয়েছে" চিহ্নটা দুই জায়গায় রাখার কথা: ফোনের ভেতরে, আর অনলাইনে (যাতে অন্য ফোনও জানে)।
- অনলাইনের ঘরটায় এখন পর্যন্ত **একটাও** "পড়া" চিহ্ন জমা হয়নি — সব নোটিশেই পড়া = 0। কারণ ওই ঘরে লেখা ও পড়ার অনুমতি দেওয়া নেই; আগের বার অনুমতির ফাইল বানানো হয়েছিল কিন্তু আসলে চালু হয়নি।
- ফলে প্রতিটা ফোন শুধু নিজের মনে রাখে। নতুন ফোনে লগইন করলে পুরোনো "SOB CHAGOL" ধরনের নোটিশ আবার নতুন হিসেবে ১ দেখায়।
- এছাড়া রিমাইন্ডার (ট্রায়াল/মেয়াদ শেষ ইত্যাদি) গুলোর পড়া চিহ্ন কখনোই অনলাইনে যায় না — সেগুলোও নতুন ফোনে আবার ১ দেখাবে।

## যা করব
1. অনলাইনের "পড়া" ঘরে নিজের পড়া চিহ্ন লেখা ও দেখার অনুমতি সত্যিই চালু করা (শুধু নিজেরটা; অন্যের নয়)।
2. রিমাইন্ডার ও ব্যানারের পড়া/বন্ধ করা চিহ্নও অনলাইনে রাখা, যাতে যেকোনো ফোনে একবার দেখলে সব ফোনে পড়া হয়।
3. ঘণ্টা খোলার সাথে সাথে চিহ্ন অনলাইনে পাঠানো; ব্যর্থ হলে পরের বার আবার চেষ্টা।
4. নতুন ফোনে লগইন করলে আগে অনলাইনের চিহ্ন আনা, তারপর লাল সংখ্যা দেখানো — যাতে এক মুহূর্তের জন্যও ভুল ১ না দেখায়।

## যাচাই
- দুইটা আলাদা ব্রাউজারে একই একাউন্টে লগইন: প্রথমটায় ঘণ্টা খুলে পড়া, দ্বিতীয়টায় নতুন করে খুললে লাল সংখ্যা না আসা — চোখে দেখে নিশ্চিত হব।
- নতুন নোটিশ পাঠালে তখনো সব ফোনে ১ আসে কিনা দেখব।

## Technical details
- Root cause: `public.notice_reads` has RLS policies but zero table grants (migration 0054 GRANTs not present in DB), so client select/upsert silently fail.
- New migration: `GRANT SELECT, INSERT ON public.notice_reads TO authenticated; GRANT ALL ... TO service_role;` plus a new owner-scoped table `notice_seen_keys(user_id uuid, item_key text, seen_at, pk(user_id,item_key))` with RLS (own select/insert) and grants, for non-UUID items (`rem-*`, `acc-*`).
- `NoticeCenter.tsx`: `useServerReads` loads both tables; track a `loaded` flag so the unread badge renders only after server reads arrive (fallback to local after timeout/offline); write UUID ids to `notice_reads`, others to `notice_seen_keys`; check upsert errors and retry pending ids from localStorage on next load.
- Verify with Playwright: two fresh contexts using the minted session.
