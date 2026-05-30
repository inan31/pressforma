
# Sun Press — এক পেজের Drag & Drop Tray

ভাই, লক্ষ্য একটাই: **একটা শিশুও যেন চালাতে পারে**। Backend শক্তিশালী থাকবে (guillotine engine + costing), কিন্তু সামনে শুধু একটা ট্রে — বাঁ দিকে product, ডানে কাগজ, মাঝে drag করে ফেলে দিলেই দাম।

---

## ১. Route consolidation

- `/` → নতুন **Press Tray** (এটাই হবে main app)
- `/brain`, `/combo`, `/calculator` → সবগুলো `/` এ redirect
- Navbar থেকে "Brain", "Combo", "Calculator" link মুছে যাবে। শুধু থাকবে: **হোম, কোটেশন, সেটিংস**
- কোনো "Advanced" tab না — যা দরকার সব main screen এ visible

পুরোনো page file গুলো (Brain.tsx, Combo.tsx, Calculator.tsx) delete হবে না — শুধু routing থেকে বাদ। পরে দরকার হলে রাখা থাকবে।

---

## ২. নতুন পেজ — `src/pages/PressTray.tsx`

পুরো screen ৩ ভাগে:

```text
┌──────────────┬───────────────────────────────┬──────────────┐
│  বাঁ পাশ      │       মাঝখান (Sheet)          │  ডান পাশ      │
│              │                               │              │
│ পণ্য বাছুন    │   ┌───────────────────┐       │  হিসাব         │
│              │   │                   │       │              │
│ □ ভিজিটিং    │   │   23 × 36 কাগজ    │       │  শিট: ১২৩    │
│   কার্ড       │   │  (drag here)      │       │  সাশ্রয়: ৩২%  │
│ □ ক্যাশ মেমো  │   │                   │       │              │
│ □ প্যাড       │   │ [card][card][...] │       │  মোট: ৳৫৪০০  │
│ □ লেটারহেড    │   │                   │       │              │
│ □ স্টিকার     │   └───────────────────┘       │  💡 মতামত:    │
│ □ কাস্টম      │                               │  "মেমো-র     │
│              │   কাগজ: [23×36 ▼]  মেশিন:[▼]  │   পাশে কার্ড  │
│              │                               │   ঢুকালে আরো  │
│              │   কাটিং নির্দেশনা ↓            │   ১৫% বাঁচবে"│
│              │   ১) y=১১ এ কাটুন              │              │
│              │   ২) উপরের স্ট্রিপে x=৮.৫...    │              │
└──────────────┴───────────────────────────────┴──────────────┘
```

### বাঁ পাশ — Product Library

- ৭টা ready preset card: ভিজিটিং কার্ড (3.5×2), ক্যাশ মেমো (5.5×8.5), প্রেসক্রিপশন প্যাড (5.5×8.5), লেটারহেড (8.5×11), মানি রিসিট (4×6), স্টিকার (custom), **+ কাস্টম সাইজ**
- প্রতিটা card draggable। Tap/click করলেও মাঝখানে চলে যাবে (mobile-friendly fallback)
- প্রতিটায় শুধু একটা input: **কতগুলো লাগবে?** (qty)

### মাঝখান — Live Sheet Canvas

- উপরে ২টা dropdown: কাগজ সাইজ (23×36, 22×34, 20×30…), মেশিন (SORD/SORM/Heidelberg)
- কাগজের SVG preview — drag করে product ফেললে guillotine engine সাথে সাথে strip-by-strip বসিয়ে দেবে
- প্রতিটা placed card-এ ছোট ×: সরিয়ে দেওয়া যাবে; qty change করলে instant re-layout
- নিচে collapsible "কাটিং নির্দেশনা" — operator-friendly বাংলা step list

### ডান পাশ — Smart Verdict Panel

৪টা বড় number, কোনো term না:

```text
📄 শিট লাগবে:        ১২৩ টা
✂️ কাটিং স্ট্রিপ:     ৪ টা
💰 সাশ্রয়:           ৩২%  (আলাদা ছাপলে ১৮০ শিট লাগত)
💵 মোট খরচ:          ৳৫,৪০০
```

নিচে **রুল-বেস্ড মতামত box** (AI না, simple if-else বাংলায়):

- **ভালো হলে:** "চমৎকার! এই combination-এ ৩২% কাগজ বাঁচছে।"
- **আরো সুযোগ থাকলে:** "মেমো-র পাশে আরো ৫০০ ভিজিটিং কার্ড ঢুকালে আরো ১৫% বাঁচবে।" (engine খালি জায়গা detect করে suggest করবে)
- **বেশি দিলে:** "এক শিটে আর জায়গা নাই। ভিজিটিং কার্ড qty ৫০০ কমান, অথবা ২ শিট লাগবে।"
- **Grain conflict / fits না:** "প্যাড-টা এই কাগজে fits করছে না। বড় কাগজ (23×36) ব্যবহার করুন।"

সবার নিচে **[কোটেশন বানান →]** button — `/quotation` এ চলে যাবে current setup নিয়ে।

---

## ৩. নতুন ফাইল ও পরিবর্তন

| File | কী হবে |
|------|--------|
| `src/pages/PressTray.tsx` | **নতুন** — পুরো single-page UI |
| `src/components/tray/ProductLibrary.tsx` | **নতুন** — বাঁ পাশের draggable card list |
| `src/components/tray/SheetCanvas.tsx` | **নতুন** — মাঝখানের drop zone + SVG preview |
| `src/components/tray/VerdictPanel.tsx` | **নতুন** — ডান পাশের number + advice |
| `src/lib/combo/advisor.ts` | **নতুন** — rule-based বাংলা মতামত generator (engine output → বাক্য) |
| `src/lib/combo/presets.ts` | **নতুন** — ৭টা product preset |
| `src/App.tsx` | `/`, `/brain`, `/combo`, `/calculator` সব PressTray-এ |
| `src/components/layout/Layout.tsx` | Navbar থেকে Brain/Combo/Calculator link বাদ |

**Backend (guillotine.ts, cutSequence.ts, nesting.ts, index.ts) অপরিবর্তিত** — শুধু UI পরিবর্তন।

---

## ৪. Drag-drop technical note (অপশনাল details)

- `@dnd-kit/core` ব্যবহার (lightweight, already React-friendly)। যদি install না থাকে, plain HTML5 drag events দিয়েও হবে — Mobile-এ tap-to-add fallback সর্বদা থাকবে।
- State: একটাই `placedJobs: ComboJob[]` array। যেকোনো পরিবর্তনে `calcCombo()` re-run → result তিন panel-এ flow করবে।

---

## ৫. Scope-এর বাইরে (এই plan-এ না)

- Foil, emboss, spot UV finishing toggle — পরে quotation page-এ
- AI integration — দরকার নাই, rule-based যথেষ্ট
- Settings/rates UI — যেমন আছে তেমন
- Spine, Forma, Wastage, Cost পেজ — touch করব না

---

ভাই, approve করলে আমি এটা build করব। Backend শক্তি একই থাকবে, কিন্তু সামনে শুধু "drag → দাম দেখো