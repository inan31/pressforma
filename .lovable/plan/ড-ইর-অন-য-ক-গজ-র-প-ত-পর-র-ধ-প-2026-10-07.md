# ডাইরি — অন্য কাগজের পাতা: পরের ধাপ

## যা করব
1. **সব ভাগ এক তালিকায়, বইয়ের ক্রমে:** মূল কাগজ আর অন্য কাগজ — সব ভাগ এক তালিকায় থাকবে। যেমন: অফসেট 40 → আর্ট 4 → অফসেট 30 → আর্ট 4। প্রতিটা ভাগে কয় পৃষ্ঠা আর কোন কাগজ, সেটা লেখা যাবে। ভাগ উপরে-নিচে সরানো আর মোছা যাবে। পৃষ্ঠা নম্বর নিজে থেকে বসবে (যেমন "41–44")।
   - একই কাগজ আর একই রং যত জায়গাতেই থাকুক, হিসাবে একসাথে যোগ হবে। তাতে প্লেট একবারই লাগবে, কাগজও কম লাগবে।
   - পুরোনো সেভ খুললে আগের মতোই দেখাবে। এখনকার "অন্য কাগজ" লাইনগুলো তালিকার শেষে বসবে।
2. **বইয়ের ক্রমের ছোট ছবি:** রঙিন একটা পট্টি, যেমন "অফসেট 1–40 | আর্ট 41–44 | অফসেট 45–74 | আর্ট 75–78"।
3. **সেটিং-এর কাগজ থেকে বাছাই:** প্রতিটা ভাগে "প্রচলিত কাগজ" থেকে বাছলে মাপ আর দাম নিজে থেকে বসবে। ঘরগুলো সবসময় দেখা যাবে আর বদলানো যাবে।
4. **PDF-এ বাঁধাইকারীর নির্দেশ:** প্রতিটা কাগজ কয় শিট লাগবে, কাটার নিয়ম কী, আর কোন পৃষ্ঠার পরে কোন কাগজের পাতা বসবে।
5. **পরীক্ষা:** অফসেট 40 + আর্ট 4 + অফসেট 30 + আর্ট 4, 500 কপি দিয়ে। কম্পিউটার আর মোবাইল দুটোতেই দেখব: ছবি, দাম, সেভ খোলা আর PDF। কোনো গরমিল পেলে ঠিক করব।

## Technical details
- `DiaryState.sections?: {pages, name, sheetW, sheetH, sheetPrice, front, back, distinct}[]` in book order. Legacy is derived once in normalizeSegment: unique, then inner, then inserts.
- Group sections by sheet+price+colours+distinct. Each group is priced via insertState → compareDiary (cheapest card), so engines stay untouched.
- Page ranges come from cumulative pages. The order strip is a new small component. The PDF gets section lines in the diary PDF text. Use PresetSelect for papers. Update autoTxDict and diary AGENTS.md.
