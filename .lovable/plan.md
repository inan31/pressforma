# অটো লেআউট ও এক শিটে অনেক কাজ — দাম ও ছবির সংশোধন

## ১. "সব দাম এক জায়গায়" বক্সে পুরো মোট (অটো লেআউট)
এখন বক্সে শুধু কাগজ + প্লেট + ছাপা = ৳5,700 দেখায়, অথচ নিচের মোট ৳7,300। ঠিক করার পর এভাবে দেখাবে:

```text
কাগজ                                ৳2,500
প্লেট                                ৳1,200
ছাপা                                ৳2,000
CASH MEMO 1 — নিজের খরচ             ৳400
CASH MNEMO 2 — নিজের খরচ            ৳400
PRESCRIPTION PAD — নিজের খরচ        ৳800
সব কাজের জন্য খরচ (দিলে তবেই)      ৳...
মোট                                 ৳7,300
```
- যে কাজের নিজের খরচ নেই, তার লাইন আসবে না।
- "সব কাজের জন্য খরচ" ঘরে কিছু দিলে তবেই সেই লাইন আসবে।
- একাধিক দল থাকলে প্রতিটা দলের বক্সে শুধু সেই দলের কাজগুলোর খরচ আসবে, আর সব দলের বক্সের মোট মিলে নিচের "সব অংশ মিলিয়ে মোট"-এর ছাপার অংশের সমান হবে।

## ২. এক শিটে অনেক কাজ — একই নিয়ম
- "প্রতিটা কাজের নিজের খরচ" এক লাইনে না দেখিয়ে কাজের নাম ধরে আলাদা লাইন: "PRESCRIPTION PAD — নিজের খরচ ৳800"।
- "সব কাজের অন্যান্য খরচ" নাম বদলে "সব কাজের জন্য খরচ"।
- মোট আগের মতোই থাকবে, শুধু দেখানো পরিষ্কার হবে।

## ৩. এক পাশের কাজ দুই পাশের শিটে (বড় সমস্যা)
আপনার সিদ্ধান্ত: সস্তা হলে একসাথে রাখবে।
- হিসাব আগের মতো (সস্তা হলে একসাথে) — এটা ঠিক ছিল: পিছনের প্লেটে শুধু প্যাডের পিছন থাকে।
- ভুলটা ছিল ছবিতে: পিছনের পাশে "CASH MEMO 1 — পিছন" লেখা দেখাচ্ছিল। এখন সেই ঘরগুলো ধূসর দাগকাটা ফাঁকা দেখাবে, লেখা থাকবে "CASH MEMO 1 — পিছন ফাঁকা (এক পাশের কাজ)"।
- দলের পাশে পরিষ্কার লেখা: "CASH MEMO 1, CASH MNEMO 2 এক পাশের কাজ — এদের পিছনে কিছু ছাপা হবে না; পিছনের প্লেটে শুধু PRESCRIPTION PAD-এর পিছন।"
- "জুরি হয় না — ..." লেখাটা এই অবস্থায় বদলে বলবে: "এক পাশের কাজ সাথে থাকায় জুরি করা যায় না, তাই ব্যাক টু ব্যাক।"
- PDF-এও একই রকম ফাঁকা ঘর দেখাবে।
- এক শিটে অনেক কাজ (হাতে সাজানো) পাতাতেও একই ভুল থাকলে একইভাবে ঠিক হবে।

## ৪. জুরি ও ব্যাক টু ব্যাক পুরো যাচাই
অটো লেআউট ও এক শিটে অনেক কাজ — দুই জায়গায় নিচের অবস্থাগুলো পরীক্ষা করে ফলাফল জানাব:
- সব কাজ দুই পাশ, একই রং → জুরি ও ব্যাক টু ব্যাক দুটোর প্লেট, ছাপা, দাম ঠিক কিনা।
- সামনে-পিছনে আলাদা রং (যেমন 4 + 1)।
- বিজোড় ঘর হলে জুরি।
- "সব কাজের পেছনে একই ছাপা" টিক দিলে।
- এক পাশ + দুই পাশ মেশানো (আপনার ছবির ঘটনা)।
- নিয়ম: একই প্লেট = জুরি, আলাদা প্লেট = ব্যাক টু ব্যাক — কোথাও উল্টো লেখা থাকলে ঠিক করব।
কোনো হিসাবের ভুল পেলে ঠিক করব, এবং প্রতিটার জন্য স্থায়ী পরীক্ষা রাখব যাতে আবার না ভাঙে।

## ৫. শিটের ছবির পাশের কাজের তালিকা সরানো
ছবি ৫-এ লাল দাগ দেওয়া তালিকা (কাজের নাম · ঘর · দরকার · পাবেন) অটো লেআউটে আর দেখাবে না। শুধু "হাতে বদল করুন" চাপলে দেখাবে, কারণ সেখানে ঘর বাড়ানো-কমানোর বোতাম ওই তালিকাতেই থাকে।

## ৬. ভাষা
নতুন সব লেখার ইংরেজি ও বাকি ভাষার অনুবাদ যোগ হবে।

---

## Technical details
- `ProductionSummary` already takes `prices`; AutoGang will append per-job own-cost rows (`extrasTotal` per item in the group, labelled `${name} — নিজের খরচ`) and the group's share of shared lines (`linesTotal × Σpct/100`), and set `total` to group total + those. Sum of groups must equal `plan.total + ownTotal + linesTotal` (assert in a test).
- ManualGang `prices`: replace the single `r.cost.own` row with one row per `r.cost.shares` entry having own lines; rename the others label.
- One-sided jobs on a b2b sheet: in `twoSidedLayouts` (pairgrid.ts) mark back cells of jobs with `sides === 1` as `blank: true` (new optional field on placed cells); `GangSheet` and `drawGangBody` (pdf.ts) render blank cells hatched with the "পিছন ফাঁকা" label. Cost/packer unchanged (`autoplan-golden.test.ts` must stay green). `wtNote` for mixed-side groups gets the specific reason.
- Verification matrix as vitest cases in `src/lib/gang/__tests__/twoside-matrix.test.ts` (plates, passes, impressions per calcSides) for auto and manual gang; new test for summary-total parity.
- AutoGang job table (lines ~409-436) rendered only when `manual` is set.
- Add new strings to autoTxDict and language files; keep englishCoverage/langCoverage tests passing.
- Update `src/lib/gang/AGENTS.md`: one-sided cells on a two-sided sheet are drawn blank on the back; summary box lists own/shared costs so its total equals the printing part.
