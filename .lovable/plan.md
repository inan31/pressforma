# AI Smart Estimator (Firebase Hybrid AI) — হ্যাকাথন প্ল্যান

## লক্ষ্য
একজন প্রেস মালিক এক লাইনে (English বা বাংলা) কাজ লিখবেন বা বলবেন, যেমন
"Shopping bag 10x14x4 inch, 2000 pcs, 4 colour, 170 GSM art paper" —
AI সেটা বুঝে PressForma-র আসল ক্যালকুলেটরের ঘর পূরণ করবে, আর আমাদের নির্ভুল হিসাব ইঞ্জিন খোলা মাপ, শিটে বসানো ও খরচ দেখাবে।
AI শুধু "বোঝে ও ঘর পূরণ করে"; মাপ ও দামের হিসাব সবসময় আমাদের নিজস্ব ইঞ্জিন করে — তাই ভুল সংখ্যা আসে না।

## ব্যবহারকারী যা দেখবেন
```text
Home  ──>  [ AI Smart Estimator ]  কার্ড
               │
               ▼
   /ai-estimator পাতা
   ┌─────────────────────────────────────────┐
   │ লিখুন বা মাইক চাপুন:                     │
   │ "Sweet box 8x6x3 in, tuck-in, 3000 pcs"  │
   │ [Understand]                             │
   ├─────────────────────────────────────────┤
   │ AI যা বুঝল (সম্পাদনাযোগ্য কার্ড):          │
   │ Product: Shopping bag  Size: 10×14×4 in  │
   │ Qty: 2000  Colours: 4/0  Paper: 170 GSM  │
   │ ⚠ নিশ্চিত নয়: gusset/handle (প্রশ্ন)      │
   ├─────────────────────────────────────────┤
   │ খোলা মাপ (Open flat size) + ছোট নকশা     │
   │ কোন শিটে কয়টা বসে, অপচয় %                │
   │ [Open in Calculator]  → /job?mode=...    │
   └─────────────────────────────────────────┘
   নিচে ছোট ব্যাজ: "On-device AI" অথবা "Cloud AI"
```
- Job ও Box মোডের ওপরে ছোট বোতাম "Ask AI" — একই পপ-আপ খোলে।
- আমার শপের নিজের কাগজ/মেশিন/রেট (Settings) দিয়েই হিসাব হবে।

## প্রথম ধাপে কোন পণ্য
1. Shopping bag (পেস্টিং ফ্ল্যাপ, গাসেট, উপরের ভাঁজ, নিচের ভাঁজ)
2. Tuck-end box (সাধারণ বক্স)
3. Auto-lock bottom box
4. সাধারণ ফ্ল্যাট কাজ (লিফলেট, কার্ড, স্টিকার) — সরাসরি Single Job-এ যায়
অন্য কিছু হলে AI বলবে "এটা এখনো সমর্থিত নয়", আন্দাজে সংখ্যা দেবে না।

## ধাপগুলো (ক্রম অনুযায়ী)
1. খোলা মাপের সূত্র: ব্যাগ ও দুই ধরনের বক্সের open flat size হিসাব (নিজস্ব কোড, পরীক্ষাসহ)। প্রতিটি allowance (glue flap, tuck, lock, top fold, bottom) সম্পাদনাযোগ্য ডিফল্ট।
2. AI বোঝার অংশ: লেখা → গঠিত তথ্য (product, L×W×H, unit, qty, colours, paper/GSM, finishing, অনিশ্চিত ঘর)। বাংলা সংখ্যা/শব্দও বুঝবে।
3. Hybrid AI: ব্রাউজারে on-device মডেল থাকলে সেটাই আগে চলবে (দ্রুত, অফলাইন, ফ্রি); না থাকলে ক্লাউড Gemini। কোনটা চলল ব্যাজে দেখাবে।
4. Estimator পাতা ও Home কার্ড, Job/Box-এ "Ask AI" বোতাম।
5. "Open in Calculator": বের করা মাপ/পরিমাণ/রং বিদ্যমান ঘরে বসানো (নতুন কোনো হিসাবের নিয়ম নয়)।
6. ভয়েস ইনপুট (ব্রাউজারের মাইক) — ঐচ্ছিক কিন্তু ডেমোতে চমৎকার।
7. পরীক্ষা: ২০+ বাস্তব বাক্য (English/বাংলা) দিয়ে বোঝার পরীক্ষা, সূত্রের পরীক্ষা, মোবাইল/ডেস্কটপ ব্রাউজার চেক।
8. হ্যাকাথন জমার জিনিস: English Devpost লেখা, ৩ মিনিটের ভিডিওর স্ক্রিপ্ট, GitHub README-তে Hybrid AI ব্যাখ্যা।

## আপনাকে যা করতে হবে (একবারই)
- Firebase console-এ একটা ফ্রি প্রজেক্ট খুলে Web app যোগ করা ও "AI Logic" চালু করা; স্ক্রিনশট দিলে আমি ধাপে ধাপে বলে দেব। এর config (public key) আমি অ্যাপে বসাব।
- ব্যাগ/বক্সের allowance আপনার দোকানের নিয়মে মিলিয়ে দেখা।

## Technical details
- New: `src/lib/ai/estimator/` — `schema.ts` (zod JobSpec), `parse.ts` (hybrid call), `normalize.ts` (Bangla digits/units → inches), `dielines.ts` (bag/tuck/autolock open-size + SVG outline), tests in `__tests__`.
- Hybrid: `firebase` web SDK, `getAI` + `getGenerativeModel(ai, { mode: InferenceMode.PREFER_ON_DEVICE, inCloudParams: { model: gemini flash } })` with JSON schema output; Firebase config in `src/lib/ai/firebase.ts` (public config only). Exact API names verified against Firebase AI Logic docs before coding.
- Fallback if Firebase unavailable: existing Lovable AI Gateway edge function pattern (like `extract-client`), so the feature never dead-ends.
- Route `/ai-estimator` inside ProtectedRoute (demo account for judges); Home card links to it.
- Apply: map JobSpec to existing segment state via `newSegment(...)` and `/job?mode=box|single` navigation state; engines (`press/sides.ts`, `box/compute.ts`) untouched.
- New AGENTS.md rule: AI only fills inputs; all sizes/costs from deterministic engines.
- Book Studio untouched.

## Optional ideas
- Photo of a sample box → AI reads dimensions.
- Quotation/Cash memo AI extraction moved to the same hybrid path.
