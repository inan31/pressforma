# ফেজ 2 — "এক শিটে অনেক কাজ" পুরো করা

জব পাতার নতুন গ্যাং অংশটাকে সেভ, PDF আর কোটেশনে পুরোপুরি চালু করা, আর মেনু পরিষ্কার করা। হিসাবের নিয়ম একটুও বদলাবে না।

## যা হবে

1. **সেভ ও খোলা**
   - জবের কোটেশন সেভ করলে গ্যাং অংশটাও (কাজগুলো, মেশিন, ঘর, বাড়তি পিসের পছন্দ) সেভ হবে, খুললে হুবহু ফিরে আসবে।
   - পুরোনো গ্যাং পাতায় হাতে সাজানো সেভগুলো যেমন আছে তেমন খুলবে — কিছু হারাবে না।

2. **PDF**
   - জবের PDF-এ গ্যাং অংশ আসবে: শিটের ছবি, প্রতি কাজের নাম, চাই/ছাপা হবে/বাড়তি পিস, মোট শিট, কাটার কথা, আর দামের সারি।
   - বাকি অংশের PDF আগের মতোই।

3. **কোটেশন**
   - গ্যাং অংশের প্রতিটা কাজ কোটেশনে আলাদা লাইন: কাজের নাম — পিস — প্রতি পিসের দাম।
   - প্রতি কাজের দাম = গ্যাং হিসাবে সেই কাজের ভাগ (একই হিসাব যেটা গ্যাং পাতায় দেখায়), নিজের খরচ সেই কাজেই যোগ।

4. **মেনু ও নাম**
   - মেনুতে "গ্যাং লেআউট"-এর নাম হবে "অটো গ্যাং"; জব পাতায় "এক শিটে অনেক কাজ" দিয়ে হাতে সাজানো করা যাবে।
   - পুরোনো গ্যাং পাতার হাতে সাজানো অংশ আপাতত থাকবে (আপনি বললে পরে সরাব), যাতে মিলিয়ে দেখতে পারেন।

5. **পরীক্ষা**
   - স্টিকার (4 কাজ × 100) ও A4 লেটারহেড উদাহরণ জব পাতায় চেপে চেপে চালাব: দাম, সেভ → খোলা, PDF, কোটেশন — সব মিলবে।
   - গ্যাং, হাজারি-নিয়ম আর দোকানের আসল উদাহরণের পুরোনো পরীক্ষা আবার চালাব।
   - কম্পিউটার ও মোবাইলে পাতা খুলে দেখব।

## যা বদলাবে না
- ছাপা = প্লেট × হাজার × রেট (1000-এর কম হলেও পুরো 1000), প্লেট আলাদা।
- Job-এর একক অংশ, Magazine, অটো গ্যাং-এর হিসাব।
- পুরোনো সেভ।

## Technical details
- Saves: `jobSaves.ts` already stores `segments` as JSON; verify `gang` state round-trips and normalize on load (legacy fields, missing surplus option).
- PDF: add a gang section in `src/lib/press/jobPdf.ts` reusing the gang PDF drawing helpers from the Gang page; drop the `kind !== "gang"` filter in `Job.tsx`.
- Quotation: extend `src/lib/quotation/fromJob.ts` with per-job lines from `computeGang` per-job cost split.
- Menu: relabel `/gang` in `src/components/layout/Layout.tsx`.
- New test: save/load round-trip + quotation lines sum equals gang total.
- Record any structural rule in `AGENTS.md`; tick phase 2 in `roadmap.md`.
