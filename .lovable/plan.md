## সমস্যা
১. প্রিভিউতে `শিট 1 / 334` দেখাচ্ছে কিন্তু পরের শিটে যাওয়ার বোতাম নেই → "পরের পেজ আটকে গেছে" মনে হচ্ছে।
২. শিটের নিচের খালি অংশ সাদা থাকায় মনে হচ্ছে UI কাটা পড়ে গেছে — আসলে ওটা leftover empty space, কিন্তু কোনো ভিজ্যুয়াল ইঙ্গিত নেই।
৩. `items-center` থাকায় ছোট zoom-এ উপরে-নিচে অসম গ্যাপ তৈরি হচ্ছে।

## পরিবর্তন — শুধু `src/pages/PressTray.tsx` এর `SheetPreview` component

### ১. Sheet pagination
- নতুন state `sheetIdx`। জুম কন্ট্রোলের পাশে `‹  শিট N/total  ›` নেভিগেশন বাটন।
- `firstSheet` → `result.sheets[sheetIdx] ?? result.sheets[0]`।
- jobs বদলালে `sheetIdx` 0-এ reset।

### ২. খালি জায়গা ভিজ্যুয়ালাইজ
- সব placements আঁকার পর শিটের অব্যবহৃত অংশ (gripper এর নিচ, placements এর পর) detect করে dashed gray rectangle আঁকা (low opacity fill)।
- মাঝখানে ছোট italic টেক্সট: "খালি জায়গা — আরো ঢোকানো যাবে" (height যথেষ্ট হলে)।
- এতে ব্যবহারকারী বুঝবেন এটা কাটা না, leftover space — যা ডান পাশের "খালি জায়গা ভরুন" সেকশনের সাথে সরাসরি সম্পর্কিত।

### ৩. Layout ঠিক
- preview wrapper-এ `items-center` → `items-start`।
- `min-h-[320px]` যোগ যাতে container collapse না করে।

## প্রভাবিত ফাইল
- `src/pages/PressTray.tsx` — শুধু `SheetPreview` (≈ লাইন 579–722)।

কোনো backend, business logic বা অন্য ফাইলে পরিবর্তন নেই। Tray/leftover-fill algorithm অপরিবর্তিত।
