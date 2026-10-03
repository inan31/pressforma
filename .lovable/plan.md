# বাংলা সংখ্যা, মেশিন মুছার বোতাম, আর অটো গ্যাং-এ প্রতিটা কাজের খরচ

## ১. কোথাও বাংলা সংখ্যা/“এক” থাকবে না
- লেখার ভেতরে বাংলা অঙ্ক আর নেই, কিন্তু আপনার আগে সেভ করা জিনিস (যেমন কাগজের নাম “ফুল শিট ২৩×৩৬”, “এক পাশ”, “ছাপা / ১০০০”) পুরোনো সেভ থেকে আসছে। খোলার সময় এগুলো নিজে English সংখ্যায় বদলে যাবে (সেটিং, পুরোনো কাজ — সব)।
- বাকি লেখা: “এক মেশিনে সব করলে…” → “1 মেশিনে…”; ছাপার বাছাই “এক পাশ/দুই পাশ” → “1 পাশ/2 পাশ”।
- শেষে Job, Gang (অটো + হাতে), Magazine, Settings, Spine ব্রাউজারে খুলে পর্দায় বাংলা অঙ্ক/“এক” খুঁজে দেখব।

## ২. মুছার বোতাম শুধু নিজের যোগ করা মেশিনে
- GTO, ডিমাই, ডাবল ডিমাই (সেটিংয়ের আসল ৩টা) — অটো ও হাতে সাজানো দুই জায়গাতেই মুছার বোতাম থাকবে না।
- আপনি নিজে যোগ করা মেশিনে মুছার বোতাম থাকবে।
- আসল ৩টা মেশিনের পরিচয় সেভের পরও ঠিক থাকবে (এখন সেভ হলে সেটা হারিয়ে যায় — এটাই ঠিক করব)।

## ৩. অটো গ্যাং-এ প্রতিটা কাজের নিজের খরচ উপরে
- হাতে সাজানোর মতো: ধাপ ১-এ প্রতিটা কাজের কার্ডের ভেতরে “এই কাজের নিজের খরচ (বাইন্ডিং, ল্যামিনেশন…)” ভাঁজ — নাম + টাকা, যোগ/মুছা।
- নিচের ফলাফল অংশের খরচ-বাক্সটা সরিয়ে দেব (একই খরচ দুই জায়গায় থাকবে না)। হিসাবে যোগ হওয়া আগের মতোই।

## যা বদলাবে না
ছাপার নিয়ম (প্লেট × হাজার × রেট, 1000-এর কম হলেও পুরো 1000), শিট সাজানো, PDF, পুরোনো সেভ।

## Technical details
- `machines.ts`: load keeps `builtin` for ids in BUILTIN instead of forcing false; delete button rendered only when `!m.builtin` in `AutoGang.tsx` (line ~217) and `Gang.tsx` (line ~189).
- Add a `toEnDigits` normalizer applied on load in presets/machines/gang/job/magazine saves (string fields), and on `i18n` labels; fix AutoGang line 261 and sides select labels.
- `AutoGang.tsx`: move `ExtrasEditor` from result list (line ~394) into each order card (line ~156 block); `extrasTotal` usage unchanged.
- Record "built-in machines cannot be deleted" rule in AGENTS.md.
