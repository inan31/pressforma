# উর্দু (পাকিস্তান) সংস্করণ — Book Studio 4

লক্ষ্য: পুরো বই সহজ, দৈনন্দিন পাকিস্তানি উর্দুতে; বাংলা, English ও Hindi সংস্করণ একদম অক্ষত থাকবে। তাড়াহুড়ো নয় — ধাপে ধাপে, প্রতিটি ধাপ শেষে যাচাই।

## ভাষার নিয়ম (সব অধ্যায়ে এক)
- সহজ বোলচালের উর্দু, যেমন পাকিস্তানের প্রেসে কারিগর ও মালিকরা কথা বলেন; কঠিন ফার্সি/আরবি শব্দ এড়ানো।
- প্রেসের চালু শব্দ (Plate, CTP, GSM, Die, Lamination ইত্যাদি) উর্দু লিপিতে লেখা হবে, প্রথমবার ব্র্যাকেটে English — পাঠক বাজারে যে শব্দ শোনে সেটাই পাবে।
- সংখ্যা English digits (1, 2, 3); মাপ, সূত্র, মেশিনের নাম বদলাবে না।
- লেখক তথ্য অপরিবর্তিত: Inan Mohammad, Owner, Sun Printing & Packaging, Dhaka, Bangladesh; যোগাযোগ info@printingsun.com।

## ধাপগুলো
1. শব্দতালিকা ও লেখার ধরন ঠিক করা (প্রায় 150টি প্রেস-শব্দের উর্দু রূপ) + সূচিপত্র ও অধ্যায় 1 নমুনা হিসেবে। এখানে থেমে আপনাকে দেখাব।
2. অধ্যায় 2–5 অনুবাদ, তারপর যাচাই।
3. অধ্যায় 6–10 অনুবাদ, তারপর যাচাই।
4. অধ্যায় 11–14, glossary, cover/back cover লেখা।
5. ডান-থেকে-বাম (RTL) পাতা সাজানো, Nastaliq ফন্ট, PDF ডাউনলোড পরীক্ষা।
6. চূড়ান্ত audit: বাদ পড়া English লাইন, সংখ্যা মেলানো, পাতা উপচে পড়া, মোবাইল ও High Quality PDF দুটোই।

## প্রতিটি ধাপে যাচাই
- English অধ্যায়ের সাথে block সংখ্যা ও ধরন মিলবে কি না (স্বয়ংক্রিয় test)।
- সব সংখ্যা English সংস্করণের সাথে মেলে কি না।
- কোনো লাইন ইংরেজিতে রয়ে গেছে কি না।
- ধাপ শেষ না হলে "শেষ" বলব না; যা যাচাই হয়নি তা স্পষ্ট বলব।

## সৎ সীমাবদ্ধতা
- ছবির (diagram) ভেতরের লেখা ছবিতেই আঁকা, তাই ইংরেজিতে থাকবে।
- AI অনুবাদ — বিক্রির আগে একজন উর্দু-জানা মানুষ দিয়ে একবার পড়ানো উচিত।

## Technical details
- Route `/book-studio-4` (AdminRoute), `BookStudio4` wrapper; `content.ur.ts`, `src/lib/book/ur/ch1–14.ts`, `ur/front.ts`, mirroring Hindi structure.
- BookStudio gets `ur` edition: `dir="rtl"`, Noto Nastaliq Urdu font (body) with Noto Naskh fallback for tables, mirrored page layout; edits in localStorage like Hindi.
- PDF: html2canvas pipeline already used; verify Nastaliq shaping renders in captured pages.
- Test `src/lib/__tests__/urduBook.test.ts`: structure parity vs English, Urdu-script presence, numeric parity.
- Read `src/lib/book/AGENTS.md` first; add one rule for the Urdu edition.
