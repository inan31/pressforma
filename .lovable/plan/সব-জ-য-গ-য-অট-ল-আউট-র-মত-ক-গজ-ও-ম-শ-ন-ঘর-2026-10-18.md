# সব জায়গায় অটো লেআউটের মতো "কাগজ ও মেশিন" ঘর

## যা হবে
অটো লেআউটের "কাগজ ও মেশিন" ঘর যেমন আছে (কাগজের মাপ ও দাম → মেশিন বাছাই → "মেশিন আর রেট (আরও সেটিং)"-এর ভেতরে নষ্টের ফুল শিট, গ্রিপার, চারপাশে মার্জিন, প্রোডাক্টের মাঝে গ্যাপ, তারপর মেশিনের তালিকা) — হুবহু সেই ঘর এই জায়গাগুলোতে বসবে:

1. **এক শিটে অনেক কাজ** — এখনকার আলাদা "আরও সেটিং" বাক্স সরিয়ে অটো লেআউটের মতো একই ঘর। হিসাব আগের মতোই।
2. **ম্যাগাজিন / বই** — নতুন করে যোগ হবে:
   - **নষ্টের ফুল শিট:** প্রতিটা ফর্মার সাথে আলাদা করে যোগ হবে। যেমন 5 দিলে আর 3টা ফর্মা হলে (একটা ডাবল ডিমাই, একটা ডিমাই, একটা GTO) — প্রতিটা ফর্মায় 5টা করে শিট বাড়বে, দামও সেভাবে বাড়বে।
   - **গ্রিপার ও মার্জিন:** মেশিনের মাপ থেকে বাদ দিয়ে ফর্মা বসবে কিনা দেখবে। ফলে কোনো ফর্মা আর না ধরলে সফটওয়্যার অন্য মেশিন/পদ্ধতি নেবে।
   - **প্রোডাক্টের মাঝে গ্যাপ:** ঘরটা থাকবে, কিন্তু ফর্মা ভাঁজের কাজে কোনো প্রভাব ফেলবে না। পাশে লেখা থাকবে "ফর্মায় গ্যাপ লাগে না, এটা কাজ করবে না"।
3. **নোটবুক / ডায়েরি** — একই ঘর। নষ্টের শিট, গ্রিপার, মার্জিন সব অংশে যোগ হবে। গ্যাপ শুধু কাটিং করা পাতায় (স্পাইরাল / খোলা পাতা) কাজ করবে, ফর্মা হলে কাজ করবে না।
4. **ক্যালেন্ডার** — একই ঘর। পাতা কেটে হয় বলে গ্যাপও কাজ করবে, সাথে নষ্টের শিট, গ্রিপার, মার্জিন।

পুরোনো সেভ খুললে সব ঘর খালি (0) থাকবে, তাই আগের দাম বদলাবে না। নতুন সংখ্যা দিলেই দাম বদলাবে।

## পরীক্ষা (খুব জরুরি)
- ম্যাগাজিন: 3 ফর্মা, নষ্ট 5 → প্রতিটা ফর্মায় ঠিক 5 শিট বেশি, মোট 15।
- গ্রিপার দিলে যে ফর্মা আর ধরে না, তা অন্য মেশিনে যায় — ছবি আর দাম মিলে কিনা।
- ফর্মার কাজে গ্যাপ বদলালে দাম একটুও বদলায় না।
- স্পাইরাল নোটবুক আর ক্যালেন্ডারে গ্যাপ দিলে প্রতি শিটে পাতা কমে, ছবিতেও ফাঁক দেখায়।
- ক্যালেন্ডার (দেয়াল ও টেবিল) আলাদা করে খুলে ছবি ও দাম দেখা।
- আগের সব পরীক্ষা আবার চালানো; পুরোনো সেভের দাম এক থাকে।

## Technical details
- Extend `PaperMachineBox` with an optional settings row (spare, gripper, margin, gap, `gapDisabledNote`) so Auto Gang, Manual Gang, Magazine and Diary render the same fields; Auto Gang moves its inline row into it.
- Magazine: add `spare/gripper/margin/gap` to state (default ""). In `forma.ts` `pieces`/`costLine`, shrink usable machine area by gripper + 2×margin when fitting a forma; add `spare` full sheets per FormaLine (per forma, per machine part in mixedPlans). Gap is ignored for forma.
- Diary: pass spare/gripper/margin through to magazine costLine (forma) and computeSegment (loose/spiral/calendar); gap only for computeSegment paths. Calendar uses loose path so gap applies.
- Tests in `src/lib/magazine/__tests__/` and `src/lib/diary/__tests__/` for the rules above; rerun existing tests.
- Update magazine/diary AGENTS.md with one rule each.
