# Firebase AI চালু করা ও প্রতিযোগিতার জন্য প্রস্তুতি

## এখনকার অবস্থা (আজ পরীক্ষা করে দেখা)
- গতকালের তালা (App Check) এখন আর আটকাচ্ছে না — আগে Google "অনুমতি নেই" বলত, এখন সেটা বলছে না। তাই Firebase-এ আপনাকে আর কিছু চাপতে হবে না।
- আজ সরাসরি পরীক্ষায় Google-এর AI একবার উত্তর দিতে দেরি করেছে, আরেকবার বলেছে "এখন অনেক ভিড়, পরে চেষ্টা করুন"। এটা Google-এর সাময়িক সমস্যা, আপনার ভুল নয়।
- অ্যাপে এখন AI ব্যর্থ হলে চুপচাপ Lovable Cloud-এর AI দিয়ে উত্তর দেয় — প্রতিযোগিতায় এটা বিচারকদের চোখে দুর্বল দেখাতে পারে।

## যা আমি করব
1. **শুধু Firebase AI** — AI Smart Estimator, পাতার "Ask AI" আর Cash Memo-র AI এখন থেকে শুধু Firebase দিয়ে চলবে: আগে কম্পিউটারের ভিতরের AI (Chrome-এর Gemini Nano), না পারলে Firebase-এর অনলাইন Gemini। Lovable Cloud-এর বিকল্প AI বন্ধ।
2. **ভিড় হলে আবার চেষ্টা** — Google "ভিড়" বা দেরি করলে অ্যাপ নিজে নিজে ২–৩ বার একটু থেমে আবার চেষ্টা করবে; তারপরও না হলে পরিষ্কার বাংলা/English বার্তা দেখাবে ("Google AI এখন ব্যস্ত, আবার চাপুন")।
3. **কোন AI উত্তর দিল তা দেখানো** — প্রতিটি উত্তরের নিচে ছোট চিহ্ন: "On-device (Gemini Nano)" বা "Firebase Cloud (Gemini)"। বিচারকরা ভিডিওতে সহজে দেখবেন এটা Hybrid AI।
4. **অফলাইনের সাধারণ হিসাব** — ইন্টারনেট একেবারে না থাকলে শুধু সাধারণ মাপ-পড়া (AI নয়) চলবে, আর স্পষ্ট লেখা থাকবে "AI নয় — অফলাইন হিসাব"। সব মাপ/দাম আগের মতোই আমাদের নির্ভুল হিসাব থেকে আসবে।
5. **পরীক্ষা** — অ্যাপ থেকে আসল প্রশ্ন (যেমন shopping bag 12×14, ভাঁজ 3) পাঠিয়ে দেখব উত্তর Firebase থেকে আসছে কি না; tests চালাব।
6. **প্রতিযোগিতার কাগজপত্র** — HACKATHON.md হালনাগাদ: Devpost-এর জন্য English লেখা, ৩ মিনিটের ভিডিওর দৃশ্য-ধরে-ধরে স্ক্রিপ্ট, আর কোথায় কী জমা দিতে হবে তার তালিকা।

Book Studio ছোঁয়া হবে না; অন্য কোনো calculator-এর হিসাব বদলাবে না।

## আপনার কাজ (খুব কম)
- এখন: কিছুই না। Plan approve করলেই আমি কাজ শুরু করব।
- কাজ শেষে: কম্পিউটারের Chrome-এ একবার AI Estimator খুলে একটা প্রশ্ন লিখে দেখা।
- জমা দেওয়ার আগে: GitHub যুক্ত করা (আমি ধাপে ধাপে বলব), ৩ মিনিটের স্ক্রিন-রেকর্ড ভিডিও (স্ক্রিপ্ট আমি দেব), Devpost-এ লেখা পেস্ট করে Submit।
- শেষ সময় আগে বলা হয়েছিল ৩০ Nov দুপুর ২টা (আমেরিকা) = বাংলাদেশে ১ Dec ভোর ৪টা — Devpost পাতায় একবার মিলিয়ে নেবেন।

সত্যি কথা: প্রথম স্থান কেউ নিশ্চিত করতে পারে না; আমি চেষ্টা করব আপনার জমাটা যতটা সম্ভব শক্ত ও পরিষ্কার হয়।

## Technical details
- `src/lib/ai/estimator/parse.ts`: remove the `supabase.functions.invoke("ai-estimate")` branch; wrap `model.generateContent` in retry with backoff (e.g. 3 tries, 1.5s/4s) on 500/503/429/timeout; keep `local_fallback` only when offline/after retries, labeled non-AI.
- `src/lib/quotation/aiExtract.ts`: same — Firebase hybrid only plus retry; drop Lovable Cloud `extract-client` fallback call (function stays deployed, unused).
- Keep `CLOUD_MODEL = "gemini-3.8-flash"` (gemini-2.5-flash returns 404 for new users; 3.8-flash reached the model and returned a transient 500 "high demand").
- Engine badge from `outcome.source` in `EstimatorWorkspace.tsx` and Cash Memo dialog.
- Update AGENTS.md AI rule (Firebase-only, no Lovable Cloud backup) and estimator tests for source handling.
- App Check stays in Monitoring; adding a reCAPTCHA site key later re-enables proper enforcement (field already exists).
