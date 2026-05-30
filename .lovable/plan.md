
# পরিষ্কার রিপোর্ট — ৫ ফেজে কী হয়েছে, এবং কেন তুমি কিছুই দেখতে পাওনি

## আগে সত্যি কথা: কেন তুমি পুরনোটাই দেখছ

৫টা ফেজে আমি যা বানিয়েছি সব **`/plan` route-এ**। কিন্তু:

- তুমি এখন আছ **`/brain`**-এ — সেটা আগের পুরনো Brain পেজ, অপরিবর্তিত।
- `Home.tsx` (হোম পেজ) এখনো লিঙ্ক করে `/calculator`, `/tray`, `/brain`-এ — **`/plan`-এ যাওয়ার কোনো লিঙ্কই নাই**।
- Header navigation-এও `/plan` যোগ করা হয় নাই।
- `/brain`, `/combo`, `/calculator`, `/tray` সব আগের মতো চলছে — কোনো redirect/বন্ধ করা হয় নাই।

**সংক্ষেপে:** নতুন unified planner তৈরি আছে, কিন্তু সেটায় ঢোকার দরজাই বানানো হয় নাই। আমার ভুল — এটা Phase 1-এই করা উচিত ছিল। এজন্যই তোমার মনে হচ্ছে "সব আগের মতো"।

---

## ৫টা ফেজে আসলে কী বানানো হয়েছে (`/plan`-এ গিয়ে দেখলে পাবা)

| Phase | কী হয়েছে | ফাইল |
|-------|----------|------|
| **1. Data Model** | একটাই `PlanJob` type — Brain/Combo/Tray সবাই এটাই ব্যবহার করবে। Inbox (localStorage) — job save করা যায়। | `src/lib/plan/types.ts`, `inbox.ts` |
| **2. Quick UI** | ১২টা preset chip (Cash Memo, Visiting Card, Leaflet ইত্যাদি) → ক্লিক করলে smart defaults সহ job তৈরি। Quantity stepper, "বিস্তারিত" expand-এ finishing fields। | `src/pages/Plan.tsx`, `PresetGrid.tsx`, `QuickInput.tsx`, `presets.ts` |
| **3. Smart Engine** | একটা job select করলে: (a) সবচেয়ে সস্তা plan, (b) ৩টা alternative + price diff, (c) inbox-এর অন্য job-এর সাথে একসাথে ছাপালে কত সাশ্রয় (batch suggestion)। Bilingual step-by-step instruction। | `engine.ts`, `instruction.ts`, `costCombo.ts`, `ResultPreview.tsx` |
| **4. Job Card** | Visual sheet layout (SVG diagram — কোথায় কয়টা ups বসবে দেখায়), pricing strip (profit %, VAT, rounding), Print/Copy/WhatsApp বাটন, print-CSS। | `JobLayoutDiagram.tsx`, `PricingStrip.tsx`, `JobCardActions.tsx`, `layout.ts`, `pricing.ts` |
| **5. Finishing Cost** | Lamination, Spot UV, Foil, Binding (stitched/perfect/spiral/cashmemo-book), Packaging, Carrying — সবই itemized হিসাব হয়ে recommended total + per-piece + selling price-এ যোগ হয়। | `finishing.ts` + engine integration |

সব কাজ করছে — কিন্তু `/plan` URL-এ ম্যানুয়ালি গেলে তবেই দেখবা। তুমি `/brain`-এ থাকায় কিছুই দেখোনি।

---

## এখন কী করা দরকার — Phase 6: "Unification" (যেটা আসলে Phase 1 হওয়া উচিত ছিল)

তুমি বলেছিলে Brain + Combo + Calculator + Press Tray **একসাথে combine** করতে। আমি engine combine করেছি, কিন্তু **UI entry combine করি নাই**। সেটাই এখন করব:

### ১. Home page পরিবর্তন (`src/pages/Home.tsx`)
- বড় primary CTA: **"স্মার্ট জব প্ল্যানার"** → `/plan` (একটাই বাটন, সবচেয়ে দৃশ্যমান)
- পুরনো ৩টা কার্ড (Brain, Combo/Tray, Calculator) ছোট "advanced tools" section-এ নামিয়ে দাও — যারা manual control চায় তাদের জন্য, কিন্তু default flow `/plan`।

### ২. Header navigation (`src/components/Header.tsx`)
- "প্ল্যানার" link সবার বামে, highlighted।
- Brain/Combo/Tray/Calculator একটা "টুলস" dropdown-এ গুটিয়ে দাও।

### ৩. `/brain`, `/combo`, `/calculator`, `/tray`-তে banner
- প্রতিটার উপরে একটা ছোট bilingual banner:  
  *"নতুন: এখন সব একসাথে — স্মার্ট প্ল্যানার চেষ্টা করুন →"* (clickable, যায় `/plan`-এ)।
- Route গুলো এখনই **মুছব না** — যাতে কেউ bookmark থেকে এলে break না করে। শুধু gently redirect করব।

### ৪. Press Tray integration → `/plan`-এ
- `/plan`-এ inbox-এ ২+ job select করলে নতুন বাটন: **"Press Tray-তে দেখুন"** → selected jobs নিয়ে `/tray`-এ যায়, সেখানে layout করে।
- এটা Tray-কে Plan-এর সাথে functionally জোড়ে — আলাদা tool না, Plan-এর একটা view।

### ৫. Calculator integration
- `/plan`-এর Job Card-এর pricing strip-এ "Advanced calculator" toggle — খুললে paper-by-paper manual override আসে। মানে Calculator-ও Plan-এর ভিতরে।

### ৬. Bottom nav (mobile)
- ৬টা item-এর একটাকে **"প্ল্যান"** করে দাও, primary highlight সহ।

---

## ফাইল চেঞ্জ সারসংক্ষেপ

**Modify:**
- `src/pages/Home.tsx` — hero/CTA পুরোপুরি প্ল্যানার-কেন্দ্রিক
- `src/components/Header.tsx` — nav পুনর্বিন্যাস
- `src/components/BottomNav.tsx` (যদি থাকে) — Plan primary করো
- `src/pages/Brain.tsx`, `Calculator.tsx`, `PressTray.tsx` — উপরে redirect banner
- `src/pages/Plan.tsx` — Press Tray-তে পাঠানোর action যোগ

**Create:**
- `src/components/plan/PromoteBanner.tsx` — পুরনো পেজে দেখানোর জন্য reusable banner

**No backend changes, no schema, no migration** — শুধু routing + UI।

---

## Acceptance criteria
1. হোম পেজ open করলে সবচেয়ে বড় বাটন = "স্মার্ট প্ল্যানার", এক ক্লিকে `/plan`।
2. `/brain`, `/combo`, `/calculator`, `/tray` খুললে উপরে গুরুত্বসহ banner — "নতুন একসাথে চেষ্টা করুন"।
3. `/plan` Inbox-এ ২+ job থাকলে "Press Tray-তে দেখুন" বাটন আসে।
4. Mobile bottom nav-এ "প্ল্যান" hightlighted।
5. কোনো পুরনো route ভাঙবে না — সবই কাজ করবে, কিন্তু Plan promoted।

---

**তোমার সিদ্ধান্ত দরকার:**

- (A) উপরের Phase 6 প্ল্যানমতো এগোই — Plan-কে main entry বানাই, পুরনোগুলো advanced tools হিসেবে রাখি।
- (B) আরো aggressive — `/brain`, `/combo`, `/calculator`, `/tray` সরাসরি `/plan`-এ **redirect** করে দাও, পুরনো UI পুরোপুরি লুকাও।
- (C) অন্য কিছু — তোমার vision বলো।

Approve পেলে এক টানে বানাব।
