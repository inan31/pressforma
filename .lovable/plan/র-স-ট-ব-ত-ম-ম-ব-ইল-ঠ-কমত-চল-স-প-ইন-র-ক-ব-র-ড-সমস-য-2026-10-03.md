# রিসেট বোতাম, মোবাইলে ঠিকমতো চলা, স্পাইনের কিবোর্ড সমস্যা

## ১. রিসেট বোতাম (Job, Gang অটো, Gang হাতে সাজানো, Magazine)
- প্রতিটা পাতার উপরে লাল দাগের "রিসেট" বোতাম।
- চাপলে ছোট নিশ্চিতকরণ আসবে: "সব হিসাব মুছে নতুন করে শুরু করবেন?" — হ্যাঁ দিলে পাতা একদম শুরুর অবস্থায় ফিরবে।
- শুধু ওই পাতার চলতি হিসাব মুছবে। সেভ করা কাজ, মেশিনের রেট, দামের তালিকার সেটিং মুছবে না।

## ২. মোবাইলে পুরোপুরি ঠিকমতো চলা
- জুম বন্ধ: দুই আঙুলে বা ডাবল-ট্যাপে আর জুম হবে না; ইনপুটে চাপ দিলে নিজে নিজে জুম হবে না (ইনপুটের লেখা মোবাইলে ১৬px)।
- ডানে-বামে নড়বড়ে ভাব বন্ধ: যেসব বাক্স/টেবিল/ছবি স্ক্রিনের চেয়ে চওড়া, সেগুলো স্ক্রিনের ভেতরে আটকানো; বড় টেবিল শুধু নিজের বাক্সের ভেতরে সরবে, পুরো পাতা নড়বে না।
- Magazine পাতা মোবাইলে: কোন অংশ বাইরে চলে যায় তা ছোট পর্দায় পরীক্ষা করে এক কলামে সাজানো, ফর্মার ছবি পর্দার মাপে ছোট হবে।
- Job ও Gang পাতাও ৩৯০px মোবাইলে পরীক্ষা করে একই ঠিক করা।
- নিচের মোবাইল মেনুতে Magazine ও Spine সহজে পাওয়া যাবে (More তালিকায় Magazine যোগ)।

## ৩. স্পাইন পাতায় কিবোর্ড বন্ধ হয়ে যাওয়া
- কারণ পাওয়া গেছে: প্রতিটা অক্ষর লেখার পর ঘরটা নতুন করে তৈরি হচ্ছিল, তাই কিবোর্ড বন্ ধ হতো। ঘরগুলো স্থির করে দেওয়া হবে — টানা লেখা যাবে।
- অন্য পাতায় একই ধরনের সমস্যা আছে কিনা খুঁজে একসাথে ঠিক।

হিসাব, দাম, সেভ, PDF — কিছুই বদলাবে না।

## Technical details
- Reset: Job (state reset + clear its localStorage draft), Gang manual (`KEY` → default state), AutoGang (`emptyAuto()`), Magazine (default `st`); shared `ResetButton` in StepUI.tsx using AlertDialog.
- index.html viewport: add `maximum-scale=1, user-scalable=no`; CSS `touch-action: manipulation`, mobile inputs `font-size:16px`; no `overflow-x:hidden` on html/body (memory rule) — instead `max-w-full`/`min-w-0` on grids and `overflow-x-auto` wrappers on tables/SVGs; `overscroll-behavior-x: none`.
- Spine: move `Field` outside component; grep for components defined inside render elsewhere.
- Verify with Playwright at 390px: `scrollWidth <= clientWidth` on each page.
