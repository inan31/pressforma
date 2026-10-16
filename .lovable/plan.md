# SEO উন্নতি: হোম, About, শর্ত/গোপনীয়তা/রিফান্ড + হোমপেজের লেখা

নোট: চ্যাটজিপিটির যে লেখা পেস্ট করেছেন বলেছেন, সেটা আমার কাছে আসেনি — শুধু ছবি এসেছে। তাই নিচের লেখা আমি নিজে তৈরি করেছি। ওই লেখা আবার পাঠালে সেখান থেকে ভালো লাইন যোগ করে দেব।

নিয়ম: টাইটেল শুধু ইংরেজি, 60 অক্ষরের মধ্যে। বিবরণ বাংলা + ইংরেজি, 160 অক্ষরের মধ্যে। কীওয়ার্ড অনেক (বাংলা + ইংরেজি)। সীমা পার হলে সেভের আগেই পরীক্ষা ধরবে।

## ১. হোম পেজ
- টাইটেল: PressForma – Printing Press Quotation & Cost Calculator
- বিবরণ: প্রিন্টিং প্রেসের কোটেশন, কাগজ-প্লেট-ছাপার খরচ ও কাটিং হিসাব এক অ্যাপে। Printing press quotation & cost calculator, Bangladesh.
- কীওয়ার্ড: printing press quotation calculator, printing cost calculator, print shop software, offset printing calculator, paper cutting calculator, gang sheet layout, book printing cost, banner printing cost, printing software Bangladesh, PressForma, প্রিন্টিং প্রেস কোটেশন, ছাপার খরচ হিসাব, প্রেসের হিসাব সফটওয়্যার, কাগজ কাটিং হিসাব, প্লেট ও ছাপার খরচ, বই ছাপার খরচ, ব্যানার প্রিন্ট খরচ, ক্যাশ মেমো, প্রেস কোটেশন সফটওয়্যার

## ২. আমাদের সম্পর্কে (About)
- টাইটেল: About PressForma – Printing Press Software Bangladesh
- বিবরণ: PressForma বাংলাদেশের প্রিন্টিং প্রেসের জন্য তৈরি হিসাব ও কোটেশন সফটওয়্যার। Print shop costing & quotation software.
- কীওয়ার্ড: about PressForma, printing press software Bangladesh, print shop management, প্রিন্টিং প্রেস সফটওয়্যার, প্রেস ব্যবস্থাপনা, Dhaka printing software ইত্যাদি

## ৩. শর্ত, গোপনীয়তা ও রিফান্ড নীতি (একসাথে এক পাতা)
- টাইটেল: PressForma Terms, Privacy & Refund Policy
- বিবরণ: PressForma ব্যবহারের শর্ত, তথ্যের গোপনীয়তা ও সাবস্ক্রিপশন রিফান্ড নীতি জানুন। Terms, privacy and refund policy.
- কীওয়ার্ড: PressForma terms, privacy policy, refund policy, subscription refund, ব্যবহারের শর্ত, গোপনীয়তা নীতি, রিফান্ড নীতি

## ৪. হোমপেজে নতুন লেখা (Google-এর জন্য)
- নিচের দিকে নতুন অংশ: "Printing Press Quotation Calculator — প্রেসের কোটেশন ক্যালকুলেটর"
- ২-৩টি ছোট অনুচ্ছেদ বাংলা ও ইংরেজিতে: কাগজ, প্লেট, ছাপা, কাটিং, গ্যাং লেআউট, বই/ম্যাগাজিন, ব্যানার, কালার লেজার, ক্যাশ মেমো ও PDF কোটেশন।
- ছোট তালিকা: "কারা ব্যবহার করবেন" — প্রেস মালিক, প্রিন্টিং দোকান, ডিজাইনার।
- উপরের ছোট লেখাগুলোতে (hero-র নিচের ইংরেজি লাইন, কার্ডের ছোট বিবরণ) মূল শব্দ বসানো: printing press quotation, cost calculator, প্রেসের কোটেশন।
- দেখতে আগের মতো সুন্দর রঙ ও ডিজাইনে থাকবে; হিসাবের কিছু বদলাবে না।

## ৫. অ্যাডমিন "SEO সেটিং"
- আগে সেখানে বাংলা টাইটেল সেভ করা থাকলে সেটা নতুন লেখার উপরে বসে যায়। এই তিন পাতার পুরোনো সেভ করা লেখা নতুন লেখা দিয়ে বদলে দেব, যাতে আসলেই নতুনটা দেখায়। পরে চাইলে ওখান থেকে নিজে বদলাতে পারবেন।
- সাইট প্রকাশ (Publish) করার পরেই আসল সাইটে দেখাবে।

## Technical details
- Update SEO_PAGES entries for '/', '/about', '/terms-privacy' in src/lib/seo.ts; seo.test already asserts seoWithinLimits for all pages (shorten Bengali text if JS length exceeds 160).
- Add author/publisher meta in SeoHead.
- Update matching rows in seo_settings table (title/description/keywords) via data update so DB overrides don't mask new defaults.
- Home.tsx: new bilingual SEO section with H2/H3 + paragraphs using existing tokens; update index.html static title/description/og to Home values.
