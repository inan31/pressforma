# Magazine, Notebook/Diary ও Calendar — সম্পূর্ণ layout পরীক্ষা

## লক্ষ্য
তিন ধরনের কাজেই হিসাবের ফল, কাগজ কাটার ছবি, পৃষ্ঠা/ডিজাইনের বসানো, সামনে–পিছনের নির্দেশ, মেশিন নির্বাচন এবং PDF একই বাস্তব কাজ দেখাচ্ছে কিনা যাচাই করা। শুধু একটি উদাহরণ নয়—ছোট/বড় মাপ, কম/বেশি পৃষ্ঠা, বিভিন্ন কাগজ ও সব চালু মেশিনে পরীক্ষা হবে। ভুল পাওয়া গেলে সেই ভুলটুকু ঠিক করে আবার পুরো পরীক্ষা চালানো হবে।

## ১. Magazine / Book
- 4, 8, 16 এবং মিশ্র ফর্মার কাজ; 4-এর গুণিতক নয় এমন পৃষ্ঠা; ছোট ও বড় বই—সব পরীক্ষা।
- প্রতিটি layout-এ সামনের ও পিছনের পৃষ্ঠা-জোড়া, মাথার দিক, খালি শেষ পৃষ্ঠা এবং 16-পৃষ্ঠার Back-to-back / 8+8 Jury ছবির physical ordering যাচাই।
- সব চালু ও custom মেশিনে: সরাসরি fit, ফুল শিট ভাগ, Polar-এ ছাঁটা, একই টুকরায় একাধিক ফর্মা এবং কোনো মেশিনে না ধরার অবস্থা পরীক্ষা।
- এক মেশিন ও mixed-machine plan-এ press sheets, full sheets, plates, billable thousands, paper/plate/printing cost এবং cheapest choice হাতে করা হিসাবের সঙ্গে মিলানো। রেট-খালি মেশিন যেন ভুলভাবে cheapest না হয় সেটিও পরীক্ষা।
- Screen ও PDF-তে একই page map, কাটার মাপ, machine, sheet/plate/impression এবং নির্দেশ আসে কিনা মিলানো।

## ২. Notebook / Diary
- Loose/Wiro এবং sewn/glue forma—দুই binding-এ inner pages, শুরুর unique pages, pages/leaves input এবং 4-এর গুণিতক না হওয়া page count পরীক্ষা।
- একই design, 2/3/4 design পালা করে, section-wise design, every-page-unique এবং page numbering—প্রতিটিতে layout label, plate reuse, sheet count ও price পরীক্ষা।
- 4/8/16 forma fallback, ছোট unique section-এর same-plate back-to-back, Jury/separate plates এবং machine-wise cheapest plan যাচাই।
- মূল কাগজের মাঝে এক বা একাধিক অন্য কাগজ বিভিন্ন জায়গায় বসিয়ে reading order, page ranges, প্রতিটি paper-এর নিজস্ব layout/cost এবং binding instruction পরীক্ষা।
- বিভিন্ন page size × sheet size × machine matrix-এ exact fit, rotation, equal cut ও Polar trim পরীক্ষা; ছবির টুকরার মাপ এবং কেনা full sheet-এর invariant মিলানো।
- Screen summary, layout pictures, special instruction, quotation text ও PDF cutting/binding instructions একই ফল দেখায় কিনা যাচাই।

## ৩. Wall Calendar
- 1/3/4/6/12 এবং custom leaf count; front-only ও two-sided; top sheet নেই/same paper/other paper—সব combination পরীক্ষা।
- Front-only-তে পিছন খালি, back-to-back/Jury/কাগজ ঘোরানোর কোনো ভুল লেখা বা ছবি না থাকা নিশ্চিত করা।
- Two-sided-এ প্রতি machine-এ Back-to-back ও Jury দুটো হিসাব, cheapest auto-selection, plate difference, half-empty শেষ layout এবং selected card-এর বাস্তব method পরীক্ষা।
- Full-sheet cut diagram, প্রতি পাতার front/back month order, press run, top-sheet layout ও PDF নির্দেশ একই কিনা দেখা।

## ৪. Desk Calendar
- প্রতি পাশে 1/2/3/4/6 মাস, cover/year on-off, odd final side, এবং custom sheet count পরীক্ষা।
- প্রতিটি মাসের design দুই viewer-এর জন্য দুইবার এসেছে কিনা; custom mode-এ Sheet N front/back ক্রম ঠিক কিনা যাচাই।
- প্রতিটি physical sheet-এর সামনে/পিছনের picture, 180° orientation note, full-sheet cutting diagram, press-batch count এবং machine-sheet run মিলানো।
- Back-to-back ও Jury প্রতিটি machine-এ compare হয়ে সত্যিকারের cheapest card বাছছে কিনা; screen/PDF একই method ও batch list দেখাচ্ছে কিনা পরীক্ষা।
- পুরোনো 7/13-sheet saves এবং নতুন month-per-side jobs একই নিয়মে খোলে ও হিসাব করে কিনা regression test।

## ৫. কীভাবে প্রমাণ করব
- বিদ্যমান calculator tests চালিয়ে তারপর ওপরের missing cases-এর জন্য matrix/regression tests যোগ করা হবে—বিশেষ করে imposition page/head order, mixed machines, inserts/book order, trim এবং screen/PDF shared data।
- বাস্তব browser-এ authenticated flow দিয়ে তিনটি mode পূরণ করে computer ও mobile width-এ layout দেখা হবে; screenshot দিয়ে overflow, কাটা লেখা, ভুল method label ও blank-back যাচাই হবে।
- অন্তত একটি PDF করে screen-এর sheet/plate/page-order-এর সঙ্গে line-by-line মিলানো হবে।
- শেষে একটি সংক্ষিপ্ত ফল দেব: কোনগুলো ঠিক ছিল, কোথায় ভুল পাওয়া গেছে, কী ঠিক হয়েছে, এবং কোনো বাস্তব printing rule নিশ্চিত করা বাকি থাকলে সেটি আলাদা করে বলব।

## বর্তমানে নিশ্চিত অবস্থা
- Calendar-এর calculation tests ইতিমধ্যে wall/desk, 1/2/3/4/6 months-per-side, custom sheets, one/two-sided, top sheet এবং 7/13 legacy cases-এর বড় অংশ cover করে।
- Diary tests design reuse এবং কয়েকটি forma/work-and-turn case cover করে, কিন্তু multiple paper order, broad machine/size matrix এবং visual/PDF parity এখনো পূর্ণভাবে cover করে না।
- Magazine screen ও PDF একই imposition source ব্যবহার করে এবং একটি trim example test আছে; তবে 4/8/16 physical page order, mixed machines, rate-missing machines এবং broad size matrix-এর automated coverage অসম্পূর্ণ।

## Technical details
- Extend focused tests under `src/lib/magazine/__tests__` and `src/lib/diary/__tests__`; preserve current press engines and stored IDs.
- Assert invariants such as `ceil(pressSheets / cutParts) === fullSheets`, every displayed cut piece fitting the selected machine, page IDs appearing exactly once where required, blank cells only after the real last page, and print charge = plates × billable 1000-blocks × rate.
- Use the existing shared sources (`formaImposition`, `pieceCutText`, `diaryCutText`, `calendarCutText`, `calendarPrintBatches`) rather than creating separate screen/PDF rules.
- Do not change pricing or production rules merely to make a test pass; first identify whether the mismatch is calculation, layout rendering, instruction wording, or test expectation.