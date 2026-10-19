# জব সেকশনের হ্যাং ও অ্যাপের ধীরগতি — আসল কারণ ও সমাধান

## এবার যা মেপে পাওয়া গেছে (অনুমান নয়, সরাসরি মাপা)

ধীর ফোনের মতো অবস্থা বানিয়ে প্রতিটা অংশে বারবার টাইপ করে মাপা হয়েছে:

| অংশ | ফল |
|---|---|
| নোটবুক / ডাইরি | হিসাব নিজে খুব দ্রুত (১ মিলিসেকেন্ডের কম)। হ্যাং-এর কারণ এটা নয় |
| ক্যালেন্ডার | হিসাব দ্রুত, কিন্তু ছবি (শিটের নকশা) একসাথে আঁকার সময় ফোনে ১ থেকে ১.৫ সেকেন্ড আটকে যায় |
| একক জব | মোটামুটি ঠিক আছে, প্রতি অক্ষরে সামান্য দেরি |
| **ম্যাগাজিন / বই** | **এটাই সবচেয়ে বড় সমস্যা।** ৩০০ পাতার একটা দাম বের করতে কম্পিউটারেই ০.২ সেকেন্ড লাগে, ৫০০ পাতায় ০.৯ সেকেন্ড। কিন্তু প্রতিটা অক্ষর টাইপ করলে স্ক্রিন একই হিসাব **প্রায় ১৭ বার** করে (৫০০/১০০০/২০০০ কপির তুলনা, "কোন কপিতে কোন মেশিন সস্তা" ইঙ্গিত ৮ বার, মোট দাম আবার)। ফলে ৩০০ পাতায় কম্পিউটারে প্রতি অক্ষরে ~৩.৬ সেকেন্ড, ফোনে ১৫–২০ সেকেন্ড আটকে থাকে — এটাই "হ্যাং" |
| মেনু (আমার অ্যাকাউন্ট, নোট, অর্ডার, সেটিং) | প্রতিবার অন্য পাতায় গেলে পুরো উপরের অংশ (মেনু, নোটিশ, বাজারদর) নতুন করে তৈরি হয় এবং সার্ভার থেকে ৮–১২টা একই তথ্য আবার আনে। তাই প্রতিটা মেনু চাপলে দেরি লাগে |
| অ্যাপ প্রথম খোলা | সব পাতা (অ্যাডমিন, PDF, ভিডিও ইত্যাদি) একসাথে লোড হয়, দরকার না থাকলেও |

## হিসাবের নিরাপত্তা (সবার আগে)

- কোনো সূত্র, ফর্মা ভাগ, মেশিন তুলনা, প্লেট, ছাপা, কাগজের দাম, বিকল্প — কিছুই কমানো বা বদলানো হবে না।
- কাজ শুরুর আগে ম্যাগাজিন, নোটবুক, ক্যালেন্ডার, একক জবের বর্তমান ফল অনেকগুলো নমুনায় (১৬ থেকে ৫০০ পাতা, তিন মেশিন, বিভিন্ন রং ও পদ্ধতি) রেকর্ড করে রাখা হবে।
- প্রতিটা পরিবর্তনের পর নতুন ফল পুরোনো ফলের সাথে হুবহু মিলিয়ে দেখা হবে। এক পয়সাও না মিললে সেই পরিবর্তন বাদ।

## যা করা হবে

1. **ম্যাগাজিন (মূল সমাধান)**
   - একই মাপ-কপি-মেশিনের হিসাব একবার হলে সেটা মনে রাখা হবে; একই জিনিস ১৭ বার আর হবে না।
   - "৫০০/১০০০/২০০০ কপিতে দাম" আর "কোন কপিতে কোন মেশিন সস্তা" অংশগুলো শুধু তখনই হিসাব হবে যখন দরকারি ঘর বদলায়, নাম বা অন্য খরচ লিখলে নয়।
   - ভারী হিসাব অটো লেআউটের মতো পেছনে আলাদাভাবে চলবে; টাইপ থামার পর শুরু হবে, টাইপ করার সময় স্ক্রিন আটকাবে না, "হিসাব হচ্ছে..." দেখাবে।
   - হিসাবের ভেতরে একই ফর্মা-ভাগের দাম বারবার বের হলে আগেরটা ব্যবহার হবে (একই ইনপুট = একই ফল, তাই ফল বদলায় না)।
2. **ক্যালেন্ডার** — শিটের ছবিগুলো একসাথে না এঁকে স্ক্রিনে আসার সময় একটা একটা করে আঁকা হবে।
3. **নোটবুক / একক জব / বক্স** — অপ্রয়োজনীয় বারবার হিসাব (যেমন "অন্য পরিমাণে দাম" খোলা থাকলে প্রতি অক্ষরে ৪ বার পুরো হিসাব) বন্ধ করা হবে।
4. **মেনু দ্রুত করা** — পাতা বদলালে শুধু ভেতরের পাতা বদলাবে; উপরের মেনু, নোটিশ, বাজারদর আর নতুন করে তৈরি হবে না এবং সার্ভারে বারবার একই অনুরোধ যাবে না।
5. **প্রথম খোলা দ্রুত করা** — অ্যাডমিন, PDF, ভিডিও প্রস্তুতির মতো ভারী অংশ শুধু দরকার হলে লোড হবে।
6. **৫ মিনিটের পরীক্ষা** — ধীর ফোনের মতো অবস্থায় ম্যাগাজিন (৩০০ ও ৫০০ পাতা), নোটবুক, ক্যালেন্ডার, একক জব, অটো লেআউট প্রতিটায় ৫ মিনিট টানা টাইপ করে আগে-পরে মাপ দেখানো হবে। লক্ষ্য: কোনো অক্ষর টাইপে স্ক্রিন আধা সেকেন্ডের বেশি আটকাবে না।

## Technical details

- Magazine `InnerSegment` calls `innerCalc` ~17× per render: `calc` memo, `innerFinal` (re-calls `innerCalc`), `lower`, `perCopy` (3× `innerFinal` + 3× `innerCalc`, not memoized), `machineHint` (8 copy levels), plus page-level `costs` → `innerCost`. Measured `magazinePlans`×3 machines + `mixedPlans`: 64p 9ms, 160p 33ms, 300p 211ms, 500p 935ms (desktop, bun).
- Fix: exact-key memo cache for `innerCalc` (key = all Inner fields + copies + machines snapshot), `useMemo` for perCopy/lower/hint keyed on calc-relevant fields only, Web Worker + debounce reusing the `useAutoCalc` pattern, and exact `(size,count,input)` memo inside `magazinePlans`/`allSplits` via existing `costLine` cache parameter. No pruning, no time limits.
- Golden fixtures in `src/lib/magazine/__tests__/` and `src/lib/diary/__tests__/` with deep-equality against pre-change output; existing tests must still pass.
- `Layout.tsx` wraps the whole layout in `<div key={loc.pathname}>`, remounting header, `CentralSync`, `DeviceHeartbeat`, `NoticeCenter` on every route → 8–12 repeated requests per navigation. Move the key to the page outlet only (keeps scroll/reset behaviour for the page).
- `App.tsx` imports every page eagerly; switch heavy/rare routes (admin, Notes media, Quotes/PDF, Settings) to `React.lazy` + Suspense fallback.
- Job `QtyCompare` gets a fresh `costAt` each render; memoize it on segments.
- Calendar/DiaryPart: render FormaSheet/batch diagrams lazily (IntersectionObserver or chunked rendering); English-mode AutoTranslate showed no measurable extra cost, left unchanged.
- Verification: Playwright with CPU throttling 6× at 400px width, 5-minute soak per mode, reporting long tasks and max input delay before/after.
