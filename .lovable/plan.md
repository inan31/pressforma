# ডাইরি / নোটবুক — ধাপ 2: লে-আউটের ছবি ও প্রেসের নির্দেশ

ধাপ 1-এর হিসাব একই থাকবে, দামও বদলাবে না। এবার শুধু ছবি আর প্রেসের নির্দেশ যোগ হবে। আগের সেভ আগের মতোই খুলবে।

## যা যোগ হবে (ধাপ 4 "খরচের হিসাব"-এর আগে নতুন ধাপ "লে-আউট — কাগজ কীভাবে বসবে")

1. **ভেতরের একই ছাপার পাতা (স্পাইরাল/খোলা পাতা)**
   - জব পাতার মতো দুই ভাগের ছবি থাকবে। বামে দেখাবে ফুল শিট কয় ভাগে কাটবে আর কোথায় কাগজ নষ্ট হবে। ডানে দেখাবে মেশিনের টুকরায় পাতাগুলো কীভাবে বসবে, সামনে A আর পিছনে B।
   - নিচে এক লাইনে লেখা থাকবে, যেমন: "ফুল শিট 23×36 → 1 ভাগ → এক শিটে 16 পাতা → 438 ফুল শিট কিনবেন"।
   - তার নিচে লেখা থাকবে: "সামনে ছেপে কাগজ উল্টে আবার ছাপুন, তারপর কেটে 16টা পাতা"।
2. **সেলাই/গ্লু (ফর্মা)**
   - ম্যাগাজিনের মতো প্রতিটা ফর্মার বড় ছবি থাকবে, সামনে আর পিছনে পৃষ্ঠা নম্বরসহ।
   - ভেতরের পাতার নম্বর আলাদা পৃষ্ঠার পর থেকে শুরু হবে। যেমন প্রথম 4 আলাদা হলে ভেতরের পাতা 5 থেকে।
   - একই ছাপার অনেক ফর্মা হলে একটা ছবিই দেখাবে, পাশে লেখা থাকবে "× 5 বার, একই প্লেট"।
3. **শুরুর আলাদা পৃষ্ঠা**
   - ফর্মা করে ছাপলে পৃষ্ঠা নম্বরসহ ফর্মার ছবি থাকবে। খালি পৃষ্ঠার ঘরে "খালি" লেখা থাকবে, যেমন 3 পৃষ্ঠা দিলে 4 নম্বরটা খালি।
   - প্রতিটা পাতা আলাদা করে ছাপলে জবের মতো শিটের ছবি থাকবে, সাথে "এভাবে 2টা পাতা আলাদা ছাপা হবে"।
4. **অন্যভাবে করলে**
   - আলাদা পৃষ্ঠার অন্য উপায়টা ছোট ছবিসহ কার্ডে আসবে, দাম আর "কত বেশি/কম" লেখা থাকবে।
   - কার্ডে চাপলে সেটাই বাছাই হবে, আর হিসাব, মোট আর PDF সেভাবে বদলাবে। আবার চাপলে সস্তায় ফিরবে।
5. **প্রেসের সারাংশ**
   - ম্যাগাজিনের মতো একই বাক্স থাকবে: মেশিনে ছাপার শিট, মোট ছাপ, প্রয়োজনীয় ফুল শিট আর রিম, মোট প্লেট, কাগজ/প্লেট/ছাপার দাম।
   - সাথে এক লাইনের কাটিং নির্দেশ থাকবে।
6. **PDF**
   - ডাইরির লাইনে কাটার নির্দেশ যোগ হবে (ফুল শিট → কয় ভাগ → এক শিটে কয় পাতা, কয় ফর্মা)।
   - PDF-এর মোট পর্দার মোটের সমান থাকবে।
7. **মোবাইল:** ছবিগুলো স্ক্রিনের মাপে ছোট হবে, ডানে-বামে টানতে হবে না।

## যাচাই
- ধাপ 1-এর ছয়টা নমুনা অর্ডার আবার খুলে মিলিয়ে দেখব: শিটে পাতার সংখ্যা = হিসাবের সংখ্যা, ফর্মার পৃষ্ঠা নম্বর ঠিক, খালি পৃষ্ঠা ঠিক জায়গায়।
- কম্পিউটার আর মোবাইলে পাতার ছবি তুলে দেখব। সেভ করে আবার খুলে আর PDF-এ দাম মিলিয়ে দেখব।
- ফলাফল আপনাকে টেবিল করে জানাব।

## যা বদলাবে না
জব, ম্যাগাজিন, গ্যাং-এর হিসাব; হাজারি নিয়ম; ধাপ 1-এর দাম; আগের সেভ।

---

## Technical details
- `src/lib/diary/compute.ts`: add to `DLine` optional `seg?: SegmentState` and `pick?: SplitOption` (from the `computeSegment` result in `innerLoose`/`uniqueLeaflet`), plus `startPage` on forma lines (unique from 1, inner after `formaUniquePages`), and `blankFrom` for unique formas. Add `uniMethod` back as an "alt card tap" choice: `forced` = the alt method when `d.uniMethod` is set, otherwise the cheapest. No engine changes.
- `DiaryPart.tsx`: new `StepBox` "লে-আউট" rendering `SheetPlan` (mode `"wt"`, props mapped like `JobSegment.tsx` lines 224-236) with `cutPlanSentence` text, and `FormaSheet` with `startPage` + style `"back-to-back"`. Blank pages above the real count are labelled (extend `FormaSheet` with an optional `lastPage` prop to grey out/label "খালি", with the default behaviour unchanged). Alt card shows a small `SheetPlan`/`FormaSheet` preview and toggles `uniMethod`. `ProductionSummary` with the totals.
- `src/lib/press/jobPdf.ts`: diary segment lines get the cut instruction text (reuse the same sentence builder).
- Wrap the drawings in `max-w-full` containers; check at 390px width with Playwright (no horizontal scroll), plus a 1280px desktop view.
- Update the `AGENTS.md` diary rule (layout data carried on DLine; the alt card overrides the cheapest unique-page method).
