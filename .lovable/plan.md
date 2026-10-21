# তিনটা কাজ: কালার লেজারে এক শিটে অনেক কাজ, PDF পরীক্ষা, পুরো ইংরেজি

## ১. কালার লেজার: ছোট কাজগুলো এক শিটে একসাথে (সবচেয়ে জরুরি)
এখন সমস্যা: প্রতিটা কাজ (CARD 1, CARD 2) আলাদা শিটে বসে। ২০টা আর ১০টা কার্ড এক 13×19 শিটে (৩০ ঘর) এঁটে যায়, তবু ২টা শিট ধরছে।

নতুন নিয়ম:
- একই কাগজ আর একই পাশ (এক পিঠ/দুই পিঠ) এমন কাজগুলো একসাথে এক শিটে সাজানো হবে, অটো লেআউটের মতো।
- কোনো শিটে খালি ঘর থাকলে পরের কাজের কার্ড সেখানে বসবে। এভাবে সবচেয়ে কম শিট লাগবে।
- লেআউটে একটাই শিটের ছবি দেখাবে, প্রতিটা কাজ আলাদা রঙে আর নম্বরে (১, ২…)। নিচে লেখা থাকবে: "CARD 1: 20টা · CARD 2: 10টা · মোট 1 শিট"।
- কাজগুলোর মাপ আলাদা হলেও একসাথে বসানোর চেষ্টা করবে; না আঁটলে তবেই নতুন শিট।
- একটা চালু/বন্ধ বোতাম থাকবে "সব কাজ এক শিটে সাজাও" (নতুন কাজে চালু)। পুরোনো সেভ খুললে আগের মতোই আলাদা শিটে, দাম বদলাবে না।
- "অন্য মাপের কাগজে কত পড়বে" বক্সও একসাথে-সাজানো হিসাবে শিট গুনবে।
- দাম = মোট শিট × শিটের দাম; নষ্ট শিট আগের নিয়মে।
- PDF-এও একই শিট সংখ্যা আর একসাথে-সাজানো ছবি।

## ২. সব PDF পরীক্ষা
- সব ধরনের কাজের PDF বানিয়ে খুলে দেখব: একক জব, এক শিটে অনেক কাজ, অটো লেআউট, ম্যাগাজিন, নোটবুক/ডায়েরি, ক্যালেন্ডার, বক্স, ডিজিটাল, কালার লেজার, ব্ল্যাংক হিসাব, কোটেশন।
- শুধু যা হিসাব করা হয়েছে সেটাই থাকবে। "অন্যভাবে করলে এত টাকা কম হতো", "সস্তা উপায়", "অন্য কাগজে…" এমন সব লাইন সব PDF থেকে বাদ।
- ভাঙা চিহ্ন, কাটা লেখা, ভুল একক খুঁজে ঠিক করব।

## ৩. পুরো ইংরেজি (অ্যাপ + PDF)
- ভাষা English করলে প্রতিটা পাতা খুঁজে খুঁজে বাংলা লেখা ইংরেজি করব: ম্যাগাজিন, নোটবুক/ডায়েরি (নামসহ), ক্যালেন্ডার, বক্স, ডিজিটাল, লেজার, অর্ডার, সেটিং, সারাংশ, ভুলের লাল লেখা, বোতাম।
- PDF-ও ইংরেজিতে আসবে যখন ভাষা English।
- আপনার নিজের লেখা (কাজের নাম, পার্টির নাম) যেমন আছে তেমন থাকবে।
- একটা স্বয়ংক্রিয় পরীক্ষা যোগ করব যা English অবস্থায় পাতায় বাংলা অক্ষর রয়ে গেলে ধরে ফেলবে, যাতে ভবিষ্যতের প্রতিটা নতুন কাজেও ইংরেজি দেখা হয়।
- প্রজেক্টের নিয়মে লিখে রাখব: প্রতিটা নতুন কাজে ইংরেজি অনুবাদও যোগ করতে হবে।

## যা বদলাবে না
- অন্য সব ধরনের কাজের দামের হিসাব। পুরোনো সব দামের পরীক্ষা আবার চালাব।

## Technical details
- src/lib/laser/compute.ts: add pure multi-item packer (shelf/guillotine per paper+sides group, rotation allowed, per-item gap/bleed from layout) returning sheets with placed cells per item; keep legacy per-item path when data.packing missing (= "separate"). New default "together".
- Layout/preview + laser pdf.ts read packed sheets; paper-compare box reuses packer.
- Tests: two 3.5×2 items (20+10) on 13×19 → 1 sheet; overflow case; legacy save unchanged.
- PDFs: grep/remove alternative/savings lines in src/lib/**/pdf*.ts, jobPdf.ts, gang/pdf.ts, quotation; render each via Playwright download + pdftoppm visual QA.
- i18n: extend src/lib/i18n.tsx dictionary (autoTx full strings) for all Bengali literals in pages/components; PDF builders take lang and use t(). Add test scanning rendered routes with lang=en for [\u0980-\u09FF] outside data-no-tx. Update AGENTS.md rule.
