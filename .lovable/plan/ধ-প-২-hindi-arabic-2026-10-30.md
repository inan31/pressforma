# ধাপ ২: Hindi + Arabic

এই দুই ভাষায় অ্যাপের সব লেখা আসবে, PDF-ও বাদ যাবে না। হিসাব আর দাম কিছুই বদলাবে না। সংখ্যা সব জায়গায় English digit-এ থাকবে।

## যা হবে
1. **হিন্দি ও আরবি অনুবাদ:** অ্যাপের প্রায় ৪,৩০০টি লেখা (বোতাম, ঘরের নাম, সতর্কবার্তা, পপআপ) দুই ভাষায় অনুবাদ হবে। ছাপাখানার শব্দ (প্লেট, GSM, ফর্মা, গ্রিপার) সেই দেশের দোকানে যেভাবে বলা হয় সেভাবে লেখা হবে।
2. **আরবিতে ডান থেকে বামে:** পুরো পাতা ডান থেকে বামে ঘুরবে। মাপ, সংখ্যা, দাম আর লেআউটের ছবি বাম থেকে ডানেই থাকবে, যাতে ভুল না হয়। (আগের ধাপে এই অংশটা বাকি ছিল।)
3. **PDF-এ অক্ষর:** কোটেশন, ক্যাশ মেমো, লেআউট আর জব কার্ডের PDF-এ হিন্দি ও আরবি অক্ষর ঠিকভাবে আসবে। আরবি PDF ডান থেকে বামে সাজানো হবে। যে ভাষা চালু থাকবে শুধু সেই ভাষার অক্ষর লোড হবে, তাই অ্যাপ ধীর হবে না।
4. **দেশ অনুযায়ী ভাষা:** ভারত থাকলে হিন্দি, সৌদি আরব, মিশর, আমিরাত ইত্যাদি দেশে আরবি নিজে থেকে বসবে।
5. **অনুবাদ পরীক্ষা:** একটা পরীক্ষা থাকবে যেটা দেখবে কোনো লেখা অনুবাদ ছাড়া রয়ে গেল কিনা। এটা পাস করলে তবেই দুই ভাষা তালিকায় আসবে।
6. **আপনি যা লেখেন সেটা বদলাবে না:** পার্টির নাম, নোট এগুলো যেমন লিখবেন তেমনই থাকবে।

## জানা ঝুঁকি
- অনুবাদ AI দিয়ে করা হবে। স্থানীয় কোনো ছাপাখানার লোককে দিয়ে একবার দেখিয়ে নিলে ভালো হয়। পরে কোনো শব্দ বদলাতে বললে বদলে দেব।
- কাজটা বড়। কয়েক ভাগে করব, তবে আপনার আর approve দিতে হবে না।

## Technical details
- Widen i18n `Lang` to `UiLang`; keep `lang` "bn"|"en" base via `baseLang` for existing checks; add `uiLang` to context; `pf.lang` stores full code (legacy values valid).
- New lazy dictionaries `src/lib/autoTxDict.hi.ts`, `autoTxDict.ar.ts` keyed by the same Bangla keys; `txText` picks the dictionary for `uiLang`, missing keys fall back to English. Generate translations from the English values in batches via the AI gateway script, then commit the files as static data.
- RTL: `dir` from registry; add `dir="ltr"` to unit inputs, numbers, prices, layout SVG/canvas wrappers; flip directional icons/margins via logical utilities where needed.
- PDF: lazy-register Noto Sans Devanagari / Noto Naskh Arabic in jsPDF via a `pdfFont(uiLang)` helper; Arabic shaping + RTL alignment in the shared PDF text helper; `txPdf` uses `uiLang`.
- Coverage test is driven by the list of ready languages (hi, ar added); keep englishCoverage passing; extend languages.test for India→hi, Saudi Arabia→ar.
- Set `ready: true` for hi, ar only after tests pass; update roadmap.
