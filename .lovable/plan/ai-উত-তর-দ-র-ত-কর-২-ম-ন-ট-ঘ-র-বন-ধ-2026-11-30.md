# AI উত্তর দ্রুত করা (২ মিনিট ঘোরা বন্ধ)

## সমস্যা
নতুন ফোনে প্রথম প্রশ্নে AI প্রায় ২.৫ মিনিট ঘুরে শেষে built-in guide দেখায়। কারণ: প্রথমে যে মডেল চেষ্টা হয় তার কোটা শেষ/ভিড়, আর প্রতিটি চেষ্টায় ৪৫ সেকেন্ড অপেক্ষা + আবার চেষ্টা।

## যা করা হবে
1. যে মডেলের দৈনিক কোটা বেশি (৫০০), সেটাকে প্রথমে রাখা — `gemini-3.5-flash-lite` ১ নম্বরে।
2. প্রতিটি মডেলে অপেক্ষা ৪৫ সেকেন্ড থেকে কমিয়ে ~১২ সেকেন্ড।
3. "High demand"/কোটা শেষ এলে একই মডেলে বারবার চেষ্টা না করে সাথে সাথে পরের মডেলে যাওয়া।
4. পুরো প্রশ্নের মোট সময়সীমা ~৩০ সেকেন্ড; তারপর built-in guide ("not AI" লেবেলসহ) — যেমন এখন আছে।
5. কোন মডেল কোটা শেষ বলেছে তা ফোনে মনে রাখা (দিন শেষ পর্যন্ত), যাতে পরের প্রশ্নে আর ওটায় সময় নষ্ট না হয়।

## যা বদলাবে না
হিসাব, মাপ, দাম, সেভ করা কাজ, Cash Memo, অন্যান্য feature — কিছুই না। শুধু Firebase AI-তে কোন মডেল আগে ও কতক্ষণ অপেক্ষা।

## যাচাই
Tests চালানো ও browser-এ AI পেজে প্রশ্ন করে উত্তরের সময় দেখা।

## Technical details
- `src/lib/ai/firebase.ts`: `CLOUD_MODELS` order → `["gemini-3.5-flash-lite", "gemini-3-flash-preview", "gemini-3.8-flash"]`; per-call timeout 45_000 → 12_000; overall deadline ~30s.
- `src/lib/ai/retry.ts`: quota/high-demand (429/503) → no same-model retry, fail over immediately; persist skipped models in localStorage with daily (Pacific) expiry.
- Update existing retry/firebase tests; AGENTS.md rule for model order/timeouts.
