# SEO: আপনার দেওয়া চূড়ান্ত লেখা + হোমপেজে নতুন লেখা

নিয়ম: টাইটেল 60 অক্ষরের মধ্যে, বিবরণ 160 অক্ষরের মধ্যে। আপনার তিনটা বিবরণ 7-10 অক্ষর বেশি ছিল, তাই শুধু দুইবার আসা "হিসাব" শব্দ ও একটা বাড়তি শব্দ বাদ দিয়ে সীমার মধ্যে এনেছি — বাকি সব আপনার লেখাই।

## ১. হোম পেজ
- টাইটেল (58): PressForma | Printing Press Costing & Quotation Calculator
- বিবরণ (160): প্রিন্টিং প্রেসের কাগজ, প্লেট, ছাপা, কাটিং ও কোটেশন হিসাব ক্যালকুলেটর। Printing cost calculator, paper costing, quotation software for printing press business.

## ২. About পেজ
- টাইটেল (53): About PressForma – Printing Press Costing & Quotation
- বিবরণ (160): প্রিন্টিং প্রেসের কাগজ, প্লেট, ছাপা, কাটিং ও কোটেশন হিসাব ক্যালকুলেটর। Printing cost calculator, quotation software for printing press, packaging design, layout

## ৩. শর্ত, গোপনীয়তা ও রিফান্ড নীতি
- টাইটেল (50): PressForma – Terms of Use, Privacy & Refund Policy
- বিবরণ (159): PressForma-এর ব্যবহারবিধি, তথ্যের গোপনীয়তা, সাবস্ক্রিপশন ও রিফান্ড নীতি। Read the terms of use, privacy policy, subscription and refund policy for PressForma.

## ৪. তিন পাতায় একই কীওয়ার্ড
PressForma, printing press cost calculator, printing shop quotation software, quotation generator, layout, printing and packaging, printing job costing, paper cutting calculator, printing imposition calculator, offset printing calculator, book printing cost calculator, box printing cost calculator, packaging design Bangladesh, প্রিন্টিং কস্ট ক্যালকুলেটর, প্রিন্টিং কোটেশন সফটওয়্যার, কাগজ কাটিং হিসাব, বই ছাপার খরচ, বক্স ছাপার খরচ
("qoation" বানান ঠিক করে "quotation" করেছি।)

## ৫. হোমপেজে নতুন লেখা (Google-এর জন্য)
- নিচের দিকে নতুন অংশ, শিরোনাম: "Printing Press Cost Calculator & Quotation Software — প্রেসের খরচ ও কোটেশন ক্যালকুলেটর"
- ছোট বাংলা + ইংরেজি অনুচ্ছেদ: কাগজ, প্লেট, ছাপা, কাটিং, imposition/layout, বই ও বক্স ছাপার খরচ, packaging, কোটেশন PDF।
- তিনটা ছোট কার্ড: "Printing Job Costing", "Paper Cutting & Imposition", "Quotation Generator" — প্রতিটায় এক লাইন বাংলা, এক লাইন ইংরেজি।
- হিরোর নিচের ইংরেজি লাইনে মূল শব্দ বসানো: printing press cost calculator, quotation software।
- ডিজাইন ও রঙ আগের মতো; কোনো হিসাব বদলাবে না।

## ৬. অ্যাডমিন "SEO সেটিং"
- আগে সেভ করা বাংলা টাইটেল নতুন লেখার উপরে বসে যায়, তাই এই তিন পাতার পুরোনো সেভ করা লেখা নতুনটা দিয়ে বদলে দেব। পরে নিজে বদলাতে পারবেন।
- Publish করার পরে আসল সাইটে দেখাবে।

## Technical details
- src/lib/seo.ts: update '/', '/about', '/terms-privacy' entries + shared keywords constant; seo.test enforces limits.
- Update seo_settings rows for those routes (title/description/keywords).
- index.html static title/description/og/twitter = Home values.
- Home.tsx: new bilingual SEO section using existing tokens/SectionHeading.
