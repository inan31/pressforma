# মোবাইল নম্বরের ঘর ও গ্যাং হিসাবের দাম ঠিক করা

## ১. লগইন / পাসওয়ার্ড ভুলে গেছেন: মোবাইল নম্বরের ঘর
- দেশের কোড (+880) আলাদা ঘরে আগে থেকেই থাকে, তাই নম্বরের ঘরে শুরুর 0 আর লাগবে না।
- নমুনা লেখা "যেমন 01850 880083" বদলে হবে "যেমন 1850 880083" (ইংরেজিতে "e.g. 1850 880083")।
- কেউ ভুল করে শুরুতে 0 লিখলে সেটা নিজে থেকেই মুছে যাবে, তাই 1 দিয়েই শুরু হবে। অন্য দেশের নম্বরও একইভাবে কাজ করবে।
- আগের অ্যাকাউন্টে লগইন আগের মতোই চলবে।

## ২. গ্যাং (হাতে সাজানো ও অটো লেআউট): দামের অংশ
**"শিট, কাটিং ও ছাপার সারাংশ"-এর "সব দাম এক জায়গায়" অংশ (এটাই মূল জায়গা):**
- কাগজ, প্লেট আর ছাপা সবসময় দেখাবে, দাম ৳0 হলেও (এখন প্লেট ৳0 হলে লুকিয়ে যায়)।
- এর নিচে প্রতিটা কাজের খরচের ভাগ আসবে, যেমন Cash Memo ৳1,909 আর Visiting Card ৳555।
- তারপর মোট।

**"প্রতিটা কাজের দাম":**
- কাজ 1, কাজ 2 এর কার্ড আগের মতোই থাকবে।
- কাজগুলোর নিচের "সব দাম এক জায়গায়" বক্সটা (যেটা লাল দাগে মার্ক করেছেন) পুরো সরিয়ে দেওয়া হবে।

**শেষে লাভ ও ভ্যাটের পরের মোট:**
- এখনকার ছোট সাদা "মোট খরচ" ঘরের বদলে চওড়া নীল পট্টি থাকবে, ঠিক আগের "সব মিলিয়ে মোট দাম"-এর মতো। এতে লাভ ও ভ্যাট যোগ করে দাম দেখাবে।
- লাভ বা ভ্যাট 0 হলে পট্টিতে মোট খরচই দেখাবে।
- অটো লেআউটের শেষের "বিক্রি দাম" লাইনও একই নীল পট্টি হবে।

হিসাবের অঙ্ক কোথাও বদলাবে না, শুধু কোথায় কী দেখায় সেটা বদলাবে।

## Technical details
- Auth.tsx (sign-in + forgot-password phone inputs): placeholder without 0; onChange strips leading zeros/spaces.
- ProductionSummary: always render prices passed (no zero filter when new `keepZero` prop); optional `split` rows (per-product shares) rendered after the cost rows and before Total.
- ManualGang: pass keepZero + split from r.cost.shares; replace the cost/sell cards with a full-width bg-primary bar showing r.cost.sell; keep the alt-mode note.
- AutoGang: keepZero; split rows from the per-product shares in that group; final "বিক্রি দাম" becomes the same bar.
- JobPriceList: remove the bottom summary block (and the now-unused `summary` prop at call sites).
- Add autoTxDict entries for any new fixed labels; run englishCoverage/langCoverage tests.
