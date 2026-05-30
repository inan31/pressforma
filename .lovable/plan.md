# Press Tray — ৬টা বড় উন্নতি

প্রেস ট্রে এখন কাজ করছে, কিন্তু কিছু জায়গায় ছাপাখানার মানুষের কাছে এটা "অস্পষ্ট" আর "অনমনীয়" লাগছে। নিচের ৬টা কাজ একসাথে করব।

---

## ১. শিটের প্রতিটা টুকরোয় নাম + সংখ্যা দেখাবে

**সমস্যা:** এখন কমলা + গোলাপি রেক্ট্যাঙ্গল দেখা যাচ্ছে, কিন্তু কোনটা কী বোঝা যাচ্ছে না। ইউজার ছবি দেখে গুনতে বাধ্য হচ্ছেন।

**ফিক্স:** প্রতিটা placed rectangle-এর ভেতরে SVG `<text>` দিয়ে লেখা থাকবে:
- প্রথম লাইন: পণ্যের নাম (যেমন "ক্যাশ মেমো")
- দ্বিতীয় লাইন: এই শিটে কতটা (যেমন "৬ টা/শিট")
- টুকরোটা ছোট হলে শুধু নাম, আরো ছোট হলে শুধু রং (auto-fit ফন্ট সাইজ)

প্রতিটা rectangle-এর fillOpacity একটু কমিয়ে (0.18) লেখাটা পরিষ্কার পড়া যাবে।

---

## ২. প্রতিটা পণ্যের আলাদা হিসাব (Per-job breakdown)

**সমস্যা:** "২৫০ শিট লাগবে" দেখাচ্ছে — কিন্তু এটা সবচেয়ে দরকারি পণ্যের হিসাব। বাকি পণ্য কতটা হবে, কতটা surplus, সেটা বোঝা যাচ্ছে না। তাই ইউজার ভাবছেন money receipt ৫০০ চাইলেও ৭০০ আসছে (আসলে ৬/শিট × ১১৭ শিট = ৭০২ produced)।

**ফিক্স:** ডান প্যানেলে "শিট লাগবে ২৫০" এর নিচে একটা ছোট collapsible:

```text
▼ প্রতি পণ্যের হিসাব
  • ক্যাশ মেমো (চাই ১০০০) → ৬/শিট × ২৫০ = ১৫০০ ছাপা · উদ্বৃত্ত ৫০০
  • লেটারহেড (চাই ১০০০)  → ৪/শিট × ২৫০ = ১০০০ ছাপা · ঠিকঠাক ✓
  • মানি রিসিট (চাই ৫০০) → ৬/শিট × ৮৪ = ৫০৪ ছাপা · উদ্বৃত্ত ৪
```

এই কথাটাই "শিটে যা আছে" chip-এও যোগ হবে — প্রতিটা chip-এ qty এর পাশে ছোট করে `→ ৬/শিট · ৫০০ extra` দেখাবে।

---

## ৩. "জায়গা হচ্ছে না" → শুধু error না, সমাধান দেবে

**সমস্যা:** ৭.৫×১০ যোগ করতেই error। ইউজারের কথা ঠিক — error দেখানোর পরিবর্তে সমাধান দিতে হবে।

**ফিক্স:** যখন কোনো job fit হয় না, তখন `buildAdvice` + একটা নতুন `<Alternatives>` কার্ড নিচের ৩টা option দেখাবে:

1. **বড় কাগজে যান** — সব stocks-এ অটো-টেস্ট করে যেটায় ঢোকে সেটা suggest:
   `"২৫×৩৬ কাগজে নিলে ঢুকবে · ২৬৩ শিট · ৳২১,০০০"` — এক ক্লিকে paper switch।
2. **আলাদা শিটে ছাপুন** — fitting job-গুলো কম্বোতে, না-হওয়াটা separate:
   `"কম্বো: ক্যাশ মেমো + লেটারহেড (২৫০ শিট) + ৭.৫×১০ আলাদা (৩৪ শিট) = মোট ২৮৪ শিট"`
3. **সাইজ কমান** — সর্বোচ্চ যে সাইজ এই কাগজে ফিট হয় সেটা suggest: `"৭.০×৯.৫ করলে ঢুকবে"`।

এই অপশন তিনটে rule-based, কোনো AI লাগবে না।

---

## ৪. "খালি জায়গা ভরুন" আরো বুদ্ধিমান

**এখন:** শুধু preset থেকে suggest করে।

**নতুন:**
- যেসব পণ্য ইতিমধ্যে শিটে আছে তাদেরও দেখাবে: `"+১০০ ক্যাশ মেমো যোগ করলে শিট সংখ্যা একই থাকবে — extra ৫০০ ফ্রি"`
- প্রতিটা suggestion-এর সাথে `৳সাশ্রয়` বা `extra qty` impact দেখাবে
- "এক ক্লিকে fill to qty" — preset add করলে qty এমন সেট করবে যাতে surplus ০ এর কাছাকাছি থাকে

---

## ৫. প্রিসেট সম্পাদনা (Edit button)

**সমস্যা:** ৭টা preset হার্ড-কোড — ইউজার নিজের প্রোডাক্ট সাইজ/নাম change করতে পারছেন না। বারবার "কাস্টম" দিয়ে ঢোকাতে হচ্ছে।

**ফিক্স:**
- প্রতিটা preset কার্ডের ডান কোনায় ছোট pencil icon → ইনলাইন editor (নাম, W, H, default qty, color)
- "+ নতুন পণ্য" বাটন library-র নিচে — নিজের preset বানানো যাবে
- সব edit `localStorage["sun-tray-presets"]` এ save → পরে refresh-এও থাকবে
- "Reset to default" link নিচে

---

## ৬. কাগজের সাইজ সম্পাদনা

**ফিক্স:** কাগজ dropdown-এর পাশে ছোট ⚙ icon → modal-এ:
- বর্তমান ৪টা সাইজ edit/delete
- "+ নতুন কাগজ" — নাম + W + H
- localStorage-এ save (`sun-tray-papers`)
- gripper-ও edit করা যাবে (default 0.5″, কিন্তু কিছু মেশিনে আলাদা)

---

## টেকনিক্যাল ডিটেইলস

**ফাইল পরিবর্তন:**
- `src/pages/PressTray.tsx` — main UI updates (labels in SVG, per-job rows, alternatives card, edit modals, localStorage hooks)
- `src/lib/combo/presets.ts` — type-only; data নির্ভরশীল হবে localStorage থেকে loaded `usePresets()` hook
- `src/lib/combo/advisor.ts` — `Alternatives` builder যোগ: bigger-paper scan, separate-sheet plan, max-fitting-size calc
- `src/lib/combo/suggest.ts` — `suggestLeftoverFills`-এ existing jobs-ও candidate হবে, impact text return করবে
- নতুন: `src/lib/tray/storage.ts` — `loadPresets/savePresets/loadPapers/savePapers` (localStorage wrappers, schema versioning সহ)
- নতুন: `src/components/tray/EditPresetDialog.tsx` ও `EditPapersDialog.tsx` — shadcn `Dialog` ব্যবহার করে

**কোনো ব্যাকএন্ড / DB পরিবর্তন নেই** — সব ক্লায়েন্ট-সাইড localStorage।

**বাংলা/English দুই ভাষাতেই সব নতুন স্ট্রিং থাকবে।**

approve করলে একে একে সব implement করে দেব।