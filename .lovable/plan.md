# বিপুল ভাইয়ের নতুন ছবিগুলো থেকে বইয়ে যা যোগ হবে

ছবি কপি হবে না — শুধু ধারণা নিয়ে নিজের ভাষা, নিজের মাপ ও নিজের diagram (English labels/digits, G|P, CMYK marks, cutting solid / creasing dashed নিয়ম মেনে)।

## যা পেলাম (বইয়ে আগে আছে কিনা)

| বিষয় | বইয়ে এখন | কী করব |
|---|---|---|
| 4-fold (চার ভাঁজ) brochure setup | নেই — শুধু bi-fold ও tri-fold আছে | নতুন অংশ যোগ |
| Window box (জানালাওয়ালা বক্স) | শুধু ৩ লাইনের ছোট উল্লেখ | পুরো অংশ + ছবির ঘর |
| Hangtag-এর চারপাশের লাইন | নেই — শুধু সাইজ ও আইলেট আছে | নতুন ব্যাখ্যা + diagram |
| Dangler / shelf talker | আগে বাদ দেওয়া হয়েছিল | নিজস্ব ডিজাইনে ফিরিয়ে আনব |
| Round sticker, die mark | আগে থেকেই আছে | বাদ (পুনরাবৃত্তি হবে না) |

## ১. অধ্যায় ৭ — 4-Fold Brochure (৮ পেজ)
- Roll / Accordion / Gate — চার ভাঁজের ধরন সহজ ভাষায়।
- উদাহরণ: খোলা মাপ 20.5 × 8.5 inch, প্রতি প্যানেল প্রায় 5.125 inch; ভেতরে ঢোকা প্যানেল 1–2 mm ছোট রাখার নিয়ম।
- নিজস্ব diagram: Front side ও Back side পাশাপাশি, প্যানেল নম্বর, fold line dashed, crop marks, G|P।
- একটি "ফাইনাল প্লেট" diagram — এক শিটে দুই পিঠ (Work and Turn / জুরি) কীভাবে বসে।

## ২. অধ্যায় ১০ — Window Box / Window Lamination
- জানালা কেন, কোন প্রোডাক্টে (খেলনা, ইলেকট্রনিক্স, খাবার)।
- ধাপ: ডাই-লাইনে জানালার ঘর কাটা → PET/PVC ফিল্ম জানালার চেয়ে চারদিকে 8–10 mm বড় → ভেতর থেকে আঠা (হাতে বা window patching machine)।
- ডিজাইনের নিয়ম: জানালার কিনারায় ব্লিড, জানালার নিচে গুরুত্বপূর্ণ লেখা নয়, hang-hole (ঝোলানোর ছিদ্র) থাকলে তার মাপ।
- নিজস্ব diagram: window box-এর খোলা die-line (জানালা + hang-hole চিহ্নিত)।
- **আপনার ছবির জন্য একটি খালি ঘর** রাখা হবে ("Window lamination machine/sample — ছবি পরে বসবে")।

## ৩. অধ্যায় ১০ — Hangtag-এর লাইনগুলোর মানে
- বাইরের লাইন = cutting line (ডাই এখানে কাটে), কোণা গোল (radius)।
- ভেতরের লাইন = safe line — লেখা/লোগো এর ভেতরে থাকবে।
- বাইরের রঙ = bleed (2–3 mm)।
- Hologram / Barcode-এর জন্য ফাঁকা জায়গা রাখার নিয়ম, ছিদ্রের জায়গা।
- নিজস্ব brand-বিহীন hangtag diagram (তিন লাইন রঙ দিয়ে চিহ্নিত) এবং এক শিটে কয়েকটি hangtag বসানোর ছোট উদাহরণ (Cutting size লেখা)।

## ৪. অধ্যায় ১০ — Dangler (দোকানের তাকে ঝোলানো বোর্ড)
- Dangler কী, কোথায় ব্যবহার, কোন বোর্ড।
- আকৃতিমতো ডাই-কাট; উল্টো-সোজা (180°) বসিয়ে কাগজ বাঁচানো।
- নিজস্ব diagram: কাল্পনিক প্রোডাক্টের dangler, শিটে nesting।

## Technical details
- লেখা: `src/lib/book/content.ts` (অধ্যায় ৭ ও ১০-এ নতুন h/p/li/table/fig ব্লক; পুরনো ছোট window উল্লেখ নতুন অংশে মিশিয়ে দেওয়া)।
- Diagram: `scripts/book/render-extra-diagrams.py`-এ ৫টি নতুন PNG (fourfold_front_back, fourfold_plate, window_box_dieline, hangtag_lines, dangler_nesting) → `src/assets/book/*.asset.json`।
- Window ছবির জন্য একটি `fig` placeholder (img ছাড়া)।
- শেষে diagram ছবিগুলো আলাদাভাবে চোখে দেখে যাচাই।
