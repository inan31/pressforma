# ডেস্ক ক্যালেন্ডার — সহজ, যেকোনো দোকানের জন্য

## সমস্যা কী ছিল
- "ব্যাক টু ব্যাক / জুরি" প্রশ্নটা আগেই আপনার কাছে চাওয়া হয়। কিন্তু কোনটা সস্তা, সেটা অ্যাপের নিজেরই হিসাব করে বলা উচিত।
- তুলনার বাক্সে "ডিজাইনারের পদ্ধতি", "অ্যাপের সস্তা পদ্ধতি" লেখা থাকে। অন্য দোকানদারের কাছে এর কোনো মানে নেই।
- শিটের হিসাব শুধু ৭ আর ১৩-এর জন্য সাজানো। প্রতি পাশে ৩ বা ৪ মাস দিলে (৫ বা ৪ শিট) মাসের নাম আর পাতার ক্রম আসে না।

## কী বদলাবে

### ১. প্রথম ধাপ: "এক পাশে কয়টা মাস?"
- বোতাম থাকবে: **১ মাস · ২ মাস · ৩ মাস · ৪ মাস · ৬ মাস**। এর পাশে **"নিজে শিট সংখ্যা দিন"** ঘরটাও থাকবে।
- কয়টা শিট লাগবে, অ্যাপ নিজে হিসাব করে দেখাবে:
  কভার ১ পাশ + প্রতিটি মাসের নকশা দুবার (দুই দিকের লোকই যেন দেখতে পায়) + শেষে বছরের পাতা ১ পাশ।

```text
এক পাশে মাস   শিট   ছাপার দিক
1             13     26
2              7     14
3              5     10
4              4      8
6              3      6
```

- মাসের নাম নিজে থেকে বসবে। যেমন ৩ মাস দিলে: জানু–মার্চ, এপ্রিল–জুন, জুলাই–সেপ্টে, অক্টো–ডিসে। প্রতিটি দুবার আসবে।
- "কভার আছে" আর "শেষে বছরের পাতা আছে" দুটোই আগে থেকে টিক দেওয়া থাকবে, চাইলে বাদ দিতে পারবেন। বাদ দিলে শিট আর দাম সেই অনুযায়ী বদলাবে।
- নিজে শিট সংখ্যা দিলে আগের মতো "শিট N সামনে/পিছনে" লেখা আসবে।

### ২. "কোন পদ্ধতিতে ছাপবেন?" প্রশ্ন আর থাকবে না
- অ্যাপ প্রতিটি মেশিনে দুই পদ্ধতিতেই হিসাব করবে:
  - **ব্যাক টু ব্যাক:** প্লেট কম লাগে, কারণ কাগজ ঘুরিয়ে একই প্লেটে আবার ছাপা হয়।
  - **জুরি:** সামনে আর পিছনের প্লেট আলাদা।
  - **মিশ্র:** পুরো ভরা শিট জুরিতে, আর শেষের আধা-খালি শিট ব্যাক টু ব্যাক। এটা কেবল তখনই দেখাবে যখন সত্যিই সস্তা হয়।
- সবচেয়ে সস্তাটা নিজে থেকেই বাছা থাকবে। এর গায়ে **"সবচেয়ে সস্তা"** লেখা থাকবে।

### ৩. তুলনার বাক্স হবে "ছাপার উপায়" কার্ড
- "ডিজাইনার" শব্দ পুরো অ্যাপ থেকে বাদ যাবে।
- প্রতিটি কার্ডে লেখা থাকবে: মেশিন — পদ্ধতি, প্লেট, ছাপার বিল (হাজার), ফুল শিট, মোট দাম। সাথে এক লাইনে সহজ কারণ, যেমন "প্লেট ১২টা কম, কিন্তু কাগজ ঘোরাতে হবে"।
- সস্তা কার্ডটা উপরে থাকবে, বাকিগুলো দাম অনুযায়ী নিচে নিচে।
- অন্য কোনো কার্ডে চাপ দিলে সেটাই বাছা হবে। তখন দাম, কাটার ছবি, প্রেসের নির্দেশ আর PDF সব সেই কার্ড অনুযায়ী বদলাবে। পরে "সবচেয়ে সস্তায় ফিরুন" চাপলে আবার সস্তাটায় ফিরে যাবে।

### ৪. যা বদলাবে না
- ওয়াল ক্যালেন্ডার, ডাইরি আর ম্যাগাজিনের হিসাব একই থাকবে। শুধু সামনে-পিছনে ছাপা ওয়াল ক্যালেন্ডারেও পদ্ধতির প্রশ্ন সরে যাবে, ওখানেও একই কার্ড আসবে।
- আগে সেভ করা ক্যালেন্ডার আগের মতোই খুলবে। আগে যে পদ্ধতি বাছা ছিল, সেটাই বাছা থাকবে, আর সস্তাটার গায়ে চিহ্ন দেখাবে।
- প্লেট × হাজার × রেট, ১০০০-এর কম হলেও অন্তত ১০০০ — এই নিয়ম একই থাকবে।

## যাচাই
- ১, ২, ৩, ৪ আর ৬ মাসের জন্য শিট, ছাপার দিক আর মাসের নাম ঠিক আসে কিনা দেখা হবে।
- ১৩ আর ৭ শিটের আগের দাম না বদলায়, সেটা দেখা হবে।
- 6×9.5, 1000 কপি দিয়ে GTO, ডিমাই আর ডাবল ডিমাইয়ে কার্ডগুলো দেখা হবে। অন্য কার্ডে চাপ দিলে দাম, ছবি আর PDF বদলায় কিনা দেখা হবে।
- কম্পিউটার আর মোবাইল দুই মাপেই ব্রাউজারে চালিয়ে দেখা হবে।

## Technical details
- `CalendarOpts`: add `deskMonthsPerSide?: "1"|"2"|"3"|"4"|"6"`, `deskCover?: boolean`, `deskYear?: boolean`. `deskSheets` is used only for custom counts. Legacy: 13 → 1/side and 7 → 2/side, so sides and prices stay identical.
- `deskCalendarSides`: generic builder that takes groups of `m` months (labels from the month arrays) and repeats each group twice, with an optional cover and year page. `deskSheetCount` = ceil(sides/2). `deskCalendarFormat`/`deskCalendarTitle` become derived from months-per-side.
- `printMethod` becomes optional, and `undefined` means auto. In `uniqueOn`/`compareDiary` for two-sided calendars, price both methods per machine (the existing mixed partial-forma path stays inside Juri). Card key = `${machineId}|${method}`. `pickedCard` falls back to the cheapest. Selecting a card stores `picked` + `printMethod`. All downstream (`calendarPressGuide`, cut text, `FormaSheet`, PDF) already read `calendarPrintMethod`, which resolves from the picked card.
- Delete `CalendarCompare.tsx` and render the method/machine cards in `DiaryPart` with the existing machine-card style. Remove the method buttons from `CalendarStep.tsx`.
- Remove "designer" wording from code comments, tests and `src/lib/diary/AGENTS.md`. Update the AGENTS rules: the desk layout is driven by months per side, and the calendar method is auto-cheapest and user-overridable by card.
- Tests in `calendar.test.ts`: side counts for 1/2/3/4/6 and the cover/year toggles, legacy 13/7 price parity, and that the cheapest card is auto-picked.
