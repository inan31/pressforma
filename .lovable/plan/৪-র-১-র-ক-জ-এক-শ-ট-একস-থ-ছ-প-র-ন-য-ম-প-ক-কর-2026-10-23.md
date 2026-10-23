# ৪ রং + ১ রং কাজ এক শিটে — একসাথে ছাপার নিয়ম পাকা করা

## আপনার কথা যা বুঝেছি
- একটা কাজ ৪ রং, আরেকটা ১ রং (বা ৩ রং + ১ রং)। পরিমাণ কম হলে দুইটাই এক শিটে বসে যায়।
- তখন ১ রঙের কাজটা ৪ রঙের কালো প্লেটেই ছাপা হয়ে যায় — আলাদা প্লেট, আলাদা সেটআপ, আলাদা ১০০০-এর ছাপা লাগে না।
- মোট প্লেট ৫টার জায়গায় ৪টা, ছাপাও কম — টাকা বাঁচে।
- আলাদা শিটে নেওয়া যাবে শুধু তখনই, যখন একসাথে নিলে সত্যিই বেশি টাকা পড়ে (যেমন ১ রঙের কাজটার পরিমাণ অনেক বেশি, তখন ৪টা প্লেটেই বেশি ছাপা চালাতে হয়)।

## এখন অ্যাপে কী হয় (আজ পরীক্ষা করে দেখেছি)
অটো লেআউটে আপনার মতো কাজ দিয়ে চালিয়ে দেখেছি (৫.৫×৮.৫ ক্যাশ মেমো, ২৩×৩৬ কাগজ):
- ৪ রং ২০০ + ১ রং ২০০ → এক GTO, ৪ প্লেট, একসাথে (আলাদা নিলে ৳৬১৮ বেশি পড়ত)।
- ৪ রং ১০০০ + ১ রং ২০০ → একসাথে, ৪ প্লেট।
- ৪ রং ৫০০ + ১ রং ২০০০ (বড় মাপ) → আলাদা, কারণ এখানে আলাদাতেই সত্যিই কম টাকা।

তাই গতকালের ঠিক করা নিয়ম কাজ করছে। কিন্তু দুইটা জায়গায় এখনো ফাঁক আছে:

1. **এক পিঠ + দুই পিঠ মিশলে কখনো একসাথে বসে না।** যেমন ৪/৪ দুই পিঠের কাজের সাথে ১ রঙের এক পিঠের কাজ — এখন সবসময় আলাদা শিট নেয়, যদিও বাস্তবে এক পিঠের কাজটা দুই পিঠের শিটে বসানো যায় (পিছনের প্লেটে ওই জায়গাটা খালি থাকে)।
2. **ফলাফলে কারণ লেখা থাকে না।** একসাথে বসালে বা আলাদা নিলে কেন — সেটা আপনি দেখতে পান না, তাই মনে হয় অ্যাপ ভুল করছে।

## যা করব
1. **এক পিঠ কাজ দুই পিঠের শিটে বসানোর চেষ্টা** — অটো লেআউটে এটাও একটা বিকল্প হিসেবে হিসাব করবে (সামনে-পিছনে আলাদা প্লেটের নিয়মে; এক পিঠের কাজের পিছনটা খালি)। শুধু যখন মোট টাকা সত্যিই কম, তখনই নেবে।
2. **ফলাফলে সহজ এক লাইনের কারণ:**
   - একসাথে হলে: "১ রঙের কাজ ৪ রঙের শিটের কালো প্লেটে একসাথে ছাপা — আলাদা প্লেট ও সেটআপ লাগছে না, ৳X বাঁচল"
   - আলাদা হলে: "একসাথে বসালে ৳X বেশি পড়ত, তাই আলাদা শিটে"
3. **হাতে সাজানো (এক শিটে অনেক কাজ):** এখানে এক শিটে যত কাজ বসান, সবাই একই প্লেটে ছাপা হয় — শিটের রং ৪ দিলে ১ রঙের কাজও ওই ৪ প্লেটেই যায়। এখানে কিছু বদলাব না। শুধু আপনি যদি ১ রঙের কাজের জন্য আলাদা "ছাপার অংশ" খোলেন, তখনই আলাদা প্লেট গোনা হয় — সেটা আপনার নিজের বাছাই।
4. **পরীক্ষা যোগ:** আপনার ক্যাশ মেমো উদাহরণ (৪ রং ২০০ + ১ রং ২০০ → এক শিট, ৪ প্লেট) আর এক পিঠ + দুই পিঠ উদাহরণ — যাতে ভবিষ্যতে আর কখনো ভুল করে আলাদা না নেয়।

## প্রেসের বাস্তব বিচার (সবসময় একসাথে না)
অ্যাপ জোর করে সব একসাথে বসাবে না। একসাথে নেবে শুধু যখন:
- ১ রঙের কাজের রং ৪ রঙের প্লেটের একটা রং (সাধারণত কালো) — আলাদা পেন্টোন/স্পেশাল রং হলে একসাথে হয় না, আলাদা প্লেট লাগে। তাই প্রতিটা কাজে একটা ছোট বাছাই থাকবে: "রং: কালো / CMYK-এর একটা / আলাদা স্পেশাল রং"। স্পেশাল হলে মেশানো হবে না।
- একই কাগজ, একই মাপের কাটিং — আর টাকা সত্যিই কম পড়ে।
- পরিমাণে অনেক পার্থক্য হলে (একটা ২০০, আরেকটা ৫০০০) আলাদাই সস্তা — তখন আলাদা নেবে এবং কারণ লিখে দেবে।

পুরোনো সেভ করা কাজের দাম বদলাবে না। নিয়ম একটাই থাকবে: বাস্তবে ছাপা যায় এমন উপায়ের মধ্যে যেটায় কম টাকা, সেটাই।

## Technical details
- `src/lib/gang/autoplan.ts` `autoPlans`: add a third try keyed only by `"all"` (all jobs one class) when both 1- and 2-sided jobs exist; groups mixing sides cost as two-sided with b2b only (wt needs A/B pairs, single-sided jobs excluded from wt), back colours = max back of two-sided jobs; one-sided jobs get a blank back cell. Kept only when strictly cheaper (existing sort + dedupe).
- `groupCostRaw`/`ctxFor`: when group has mixed sides, force `"b2b"`; `twoSidedLayouts` must accept a job with back=0 (blank back cell) — verify in `pairgrid.ts`, otherwise place one-sided jobs only in the front layout and mirror an empty cell.
- `buildManualPlan`: allow mixed sides only with b2b (same rule), so picking the merged plan and editing it keeps working.
- `GroupPlan` gets `mergedNote?: { saved: number } | { extra: number }` computed by comparing the best merged combo vs best separate combo; shown as one line in the auto-layout result card (UI only, no math change).
- Tests: extend `src/lib/gang/__tests__/mixcolour.test.ts` with the cash-memo case (4 plates, 1 group) and a mixed-sides case; run all gang tests including `autoplan-golden.test.ts` (golden may record new cheaper totals only for mixed-sides cases).
- Update `src/lib/gang/AGENTS.md` rule on merging to include mixed sides via b2b.
