## ভাই — আপনার আসল চাওয়াটা এখন পরিষ্কার

আপনি ৩টা আলাদা বিষয় বলেছেন। আমি প্রত্যেকটা আলাদা করে বলি, তারপর কী করব সেটা বলি।

### আপনি যা বলেছেন

1. **মূল চাওয়া (batch + leftover fill + compare)** — এক প্লেট/কাগজে Cash Memo + Leaflet + Prescription Pad একসাথে বসাও → তারপর **খালি জায়গায়** আরো কিছু ঢোকানো যায় কিনা দেখাও → তারপর **price compare** করো (একসাথে বনাম আলাদা)। গতকাল প্রেসের লোক যেভাবে চেষ্টা করছিল — exactly সেটা।
2. **Bug** — Brain page-এ "Save to Pending Tray" দিলে আগেরটা থাকে না, নতুনটা আগেরটাকে replace করে দেয়।
3. **UX** — অশিক্ষিত প্রেসের লোকজনের জন্য আরো সহজ ভাষা + সহজ চেহারা চাই।

### আমি কী বুঝলাম (সততার সাথে)

- **Brain page** = এক job-এর জন্য 8 scenario compare। এটা আপনি চান নাই — এটা ভুল ফোকাস ছিল আমার।
- **Combo page** = ঠিক যেটা আপনি চাইছিলেন (multi-job 2D nesting)। কিন্তু এটা Brain-এর সাথে connect না, এবং "leftover-এ আরো কী ঢোকে?" suggest করে না।
- **Tray bug** = `add()` ফাংশনে `filter(x => x.id !== job.id)` আছে, কিন্তু Brain-এ job-এর id কখনো বদলায় না, তাই save করলে সবসময় same id → আগেরটা মুছে যায়।

---

## প্ল্যান (২টা ভাগ — ছোট ও পরিষ্কার)

### Part A — Tray bug ফিক্স (২ মিনিট)
- `src/pages/Brain.tsx`-এ `saveToTray()` — save করার সময় **নতুন id** generate করবে (`crypto.randomUUID()`) এবং save এর পর input এর job-এ নতুন id বসাবে। ফলে প্রত্যেক save আলাদা entry হবে।

### Part B — Combo page-কে main batch workflow করা (আসল কাজ)

Combo page ইতিমধ্যে আছে — সেটাকে শুধু **আপনার ভাষায় + আপনার দরকার মতো** বানাবো:

**B1. "Load from Tray" button যোগ** (Combo page-এর উপরে)
- Tray-এ যত job save করা আছে সব এক ক্লিকে Combo-তে চলে আসবে।
- Brain → tray → Combo — পুরা flow connected হবে।

**B2. "Leftover Fill Suggestion" panel** (Combo result-এর পাশে)
- Nesting শেষে যে খালি জায়গা থাকে সেটা মাপবে।
- Tray-এ থাকা বাকি jobs থেকে suggest করবে: *"এই খালি জায়গায় আরো ৮০টা Visiting Card বা ৪০টা Sticker ঢোকানো যাবে"*।
- পাশে button — "Add to combo" — ক্লিক করলে অটো যোগ হবে।

**B3. "Cost Compare" panel** (নিচে নতুন section)
- দুইটা column পাশাপাশি:
  - **আলাদা ছাপলে**: প্রত্যেক job আলাদা plate + আলাদা paper → মোট ৳X
  - **Combo করে ছাপলে**: ১ plate + ১ paper → মোট ৳Y
- বড় করে দেখাবে: **"৳Z টাকা বাঁচবে"**
- Rates আসবে `src/lib/brain/rates.ts` থেকে (plate, paper, impression)।

**B4. সহজ ভাষা + সহজ চেহারা**
- "MAXRECTS-BSSF nesting", "Kerf", "Utilization%" — এগুলো default এ লুকানো থাকবে, "Advanced" toggle এ থাকবে।
- Default screen-এ শুধু:
  - "এই jobs গুলো combo করো" (input)
  - "এটাই layout — ৬০০ sheet লাগবে" (output)
  - "খালি জায়গায় এই job ঢোকানো যাবে" (suggestion)
  - "৳১২,০০০ বাঁচবে" (compare)
- বড় বোতাম, বড় font, বাংলা first।
- Job color blocks-এর উপর বাংলায় job name + qty বসবে (এখন শুধু color)।

### যা **করব না** (scope ছোট রাখার জন্য)
- নতুন কোনো page তৈরি করব না।
- Brain page বদলাব না (শুধু tray bug ফিক্স)।
- Plate class / paper catalog (গত step) ছোঁয়া হবে না।
- Pricing logic / rates UI বদলাব না।

---

## Files

**Edited:**
- `src/pages/Brain.tsx` — tray save bug fix (নতুন id)
- `src/pages/Combo.tsx` — Load from Tray button, Leftover suggestion panel, Cost compare panel, সহজ default view + Advanced toggle, bilingual labels
- `src/lib/combo/index.ts` — leftover area calculate + suggest function add
- `src/lib/brain/quotation.ts` বা নতুন helper — combo vs separate cost compare function

**Created (যদি লাগে):**
- `src/components/combo/LeftoverSuggest.tsx`
- `src/components/combo/CostCompare.tsx`

---

## Question

ভাই, এই প্ল্যানে কি আপনি যা চাইছিলেন সেটাই আছে? **"Approve"** দিলে আমি শুরু করি — প্রথমে Tray bug, তারপর Combo-এর Load from Tray + Leftover + Compare। ১ ধাপে সব করব।