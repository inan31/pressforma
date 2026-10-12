# নতুন গোল PressForma লোগো ও মোবাইল সুবিধার এক-সারি নকশা

## লক্ষ্য
আপনার নতুন পাঠানো গোল লোগোটিকেই PressForma-এর একমাত্র মূল লোগো করা হবে। নীল গোল রেখা, ভেতরের সাদা জায়গা, প্রতীক ও “PressForma” লেখা অক্ষত রেখে চারপাশের অতিরিক্ত সাদা অংশ বাদ যাবে। ফোনে “দ্রুত হিসাব / নির্ভুল কাটিং / এক ক্লিকে PDF / সব হিসাব সেভ” চারটিই Printingsun-এর মতো একই সারিতে থাকবে।

## ১. লোগো একবার সঠিকভাবে প্রস্তুত করা

- নতুন `1000114915-2.png` ছবির আসল নীল গোল রেখার চারপাশ ধরে সমান বর্গে crop করা হবে।
- নীল রেখা কোনো পাশে কাটা যাবে না; রেখার বাইরে সামান্য সমান সাদা ফাঁকা থাকবে।
- এই একই প্রস্তুত লোগো থেকে প্রয়োজনীয় সব মাপ বানানো হবে, যেন কোনো জায়গায় আলাদা বা পুরোনো crop না থাকে।
- পূর্ণ মানের লোগো app-এর স্থায়ী ছবি হিসেবে রাখা হবে; browser iconগুলো প্রয়োজনীয় ছোট মাপে আলাদাভাবে তৈরি হবে।

## ২. সব দৃশ্যমান লোগো বদলানো

একই নতুন গোল লোগো ব্যবহার হবে:

- উপরের মেনুতে
- হোমপেজের বড় প্রথম অংশে
- ফুটারে
- About, Contact ও Refund পাতায়
- কোটেশন স্ক্রিনের default logo-তে
- কোটেশন PDF-এর default logo-তে

গ্রাহক নিজের কোটেশনে আলাদা logo আপলোড করলে সেটিই আগের মতো অগ্রাধিকার পাবে। পুরোনো save, হিসাব বা PDF নিয়ম বদলাবে না।

## ৩. Favicon ও ফোনে সেভ করা icon সম্পূর্ণ বদলানো

নতুন গোল লোগো থেকেই আবার তৈরি হবে:

- browser favicon: 16×16, 32×32 ও 64×64
- Apple touch icon: 180×180
- Android/app icon: 192×192 ও 512×512
- app manifest-এর icon

ছোট favicon-এও সাদা গোল পটভূমি ও নীল বাইরের রেখা থাকবে। পুরোনো লোগোর আলাদা asset/pointer আর কোনো চলতি পাতায় ব্যবহার হবে না। Browser cache এড়াতে icon link-এ নতুন version যোগ করা হবে, যাতে update দ্রুত দেখা যায়।

## ৪. ফোনে চারটি সুবিধা এক সারিতে

- বর্তমান wrap হওয়া অংশটি ফোনে ৪ কলামের এক সারি হবে।
- প্রতিটি কলামে উপরে রঙিন icon এবং নিচে ছোট, পরিষ্কার বাংলা/English label থাকবে।
- “সব হিসাব সেভ” আর দ্বিতীয় লাইনে নামবে না।
- 320px-এর মতো ছোট ফোনেও লেখা কাটবে না: প্রয়োজন হলে দুই লাইনের label হবে, কিন্তু চারটি কলাম একই সারিতে থাকবে।
- কম্পিউটারের বর্তমান প্রশস্ত সাজানো অপরিবর্তিত থাকবে।

## ৫. যাচাই

- 390px ও ছোট 320px ফোনে header logo, Home logo, চার সুবিধার এক সারি ও নিচের menu দেখা হবে।
- কম্পিউটারে Home, footer, About, Contact, Refund এবং Quotation logo দেখা হবে।
- favicon, install icon এবং quotation PDF-তে একই নতুন গোল লোগো আছে কি না যাচাই হবে।
- নীল গোল রেখা কাটা, logo চ্যাপ্টা হওয়া, ঝাপসা হওয়া বা পুরোনো logo রয়ে যাওয়া—সব খুঁজে ঠিক করা হবে।
- হিসাব, দাম, save, order ও printing নিয়মে কোনো পরিবর্তন হবে না।

## Technical details

- Source: uploaded `1000114915-2.png`; square crop will be calculated from the visible blue circle, not from the full 1920×1084 canvas.
- Replace current `/android-chrome-192x192.png` page usages and the legacy `src/assets/brand-logo.png` quotation/PDF fallback with one canonical logo source.
- Regenerate `public/favicon*.png`, `apple-touch-icon.png`, and `android-chrome-*.png`; keep `index.html` and `site.webmanifest` aligned.
- Change the Home trust strip from wrapping flex to a stable four-column mobile grid with responsive type/spacing.
