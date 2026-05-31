# Universal Settings — দৃশ্যমান + একীভূত

## লক্ষ্য
1. `/settings` পেজ সবজায়গা থেকে এক ক্লিকে যাওয়া যাবে।
2. সব রকম ইনফরমেশন (কাগজ, প্লেট, মেশিন, কাটিং, প্রোডাক্ট) **একটাই** ট্যাবড পেজে — অন্য কোথাও আলাদা hard-coded ভ্যালু থাকবে না।

---

## Part A — Settings দৃশ্যমান করা

- **Top header**-এ (Layout.tsx) ⚙️ Settings আইকন বাটন যোগ — সব পেজে দেখাবে, mobile + desktop উভয়ে।
- **Home hero** এবং **Advisor / Calculator / PaperCutting** পেজের উপরে ছোট link/badge: "⚙️ দাম ও সেটিংস এডিট করুন → /settings"।
- Sidebar এ Settings আইটেমকে উপরে তুলে highlight (primary স্টাইল)।
- Mobile bottom-nav এ Settings স্লট নিশ্চিত করা (যদি না থাকে)।

## Part B — Settings এক জায়গায় সব

বর্তমান `Settings.tsx` (572 লাইন) একটা flat scroll। সেটাকে **shadcn Tabs** দিয়ে ৫টা সেকশনে সাজানো:

```
[ 📄 কাগজ ] [ 🖨 মেশিন ] [ 🔲 প্লেট ও কালি ] [ ✂️ কাটিং ] [ 📦 প্রোডাক্ট প্রিসেট ]
```

### Tab 1 — কাগজ (Paper Catalog + Size×GSM Price Matrix)
- প্রতি family (Offset, Art Card, Sticker, …): allowed sizes, gsm list, **per-size × per-gsm দাম** (ইতিমধ্যে যোগ হওয়া matrix UI এখানেই থাকবে)।
- পুরনো `rates.paper[key]` flat ফিল্ড UI থেকে সরানো (legacy fallback টিকে থাকবে কিন্তু লুকানো)।

### Tab 2 — মেশিন (Press Machines)
- `customMachines`: নাম, printArea, max sheet, impression rate, min impression।

### Tab 3 — প্লেট ও কালি (Plate + Ink + Press Tiers)
- `customTiers`: tier-wise plate cost, ink cost, makeready।
- নতুন একটা সাব-সেকশন: **Global plate পার-pcs cost** (যদি কোনো জায়গায় hard-code থাকে এখানে আনা)।

### Tab 4 — কাটিং (Cutting Fees + Sheet Sizes)
- `customSheets`: full sheet sizes + per-sheet কাটিং fee।
- Paper Cutting page এর fee এখান থেকে পড়বে।

### Tab 5 — প্রোডাক্ট প্রিসেট (Product Presets)
- `productPresets.ts` এর hard-coded list → localStorage-backed editable list।
- Cash Memo, Bill Book, Visiting Card ইত্যাদির variants (size, default qty, default paper family/gsm) এডিট করা যাবে।
- Advisor + Calculator এখান থেকে পড়বে (আর hard-code নয়)।

---

## Part C — Single Source of Truth wiring

পরীক্ষা করে নিশ্চিত করা যে নিচের সব মডিউল **শুধুমাত্র** `useRates()` / `getPaperPrice()` থেকে পড়ে, কোথাও hard-coded ভ্যালু নেই:

- `src/lib/advisor/orchestrator.ts`
- `src/lib/advisor/paperFamily.ts`
- `src/lib/brain/scenarios.ts`
- `src/lib/plan/costCombo.ts`
- `src/lib/tray/allocate.ts`
- `src/lib/combo/{alternatives,suggest}.ts`
- `src/pages/{Calculator,PaperCutting,Advisor}.tsx`

যেকোনো জায়গায় magic number পেলে → Settings থেকে পড়ার জন্য রিফ্যাক্টর।

---

## ফাইল পরিবর্তন (আনুমানিক)

- **edit** `src/pages/Settings.tsx` → Tabs structure এ পুনর্বিন্যাস
- **edit** `src/components/layout/Layout.tsx` → header ⚙️ button + sidebar promotion
- **new**  `src/lib/settings/productPresetsStore.ts` → localStorage-backed presets
- **edit** `src/lib/advisor/productPresets.ts` → store থেকে পড়বে, default seed দেবে
- **edit** `src/pages/{Home,Advisor,Calculator,PaperCutting}.tsx` → "⚙️ Settings এডিট করুন" link/banner
- audit pass over the brain/advisor/combo/tray modules তালিকা উপরে

## গ্রহণযোগ্যতা (Acceptance)
- যেকোনো পেজ থেকে এক ক্লিকে `/settings`।
- Settings এ ৫টা ট্যাব, সব রকম দাম/সাইজ এডিট করা যায়।
- Settings এ একটা দাম বদলালে — Advisor, Calculator, Paper Cutting, Combo সর্বত্র সাথে সাথে রিফ্লেক্ট হয়।
- কোনো module-এ আর hard-coded paper/plate/machine price অবশিষ্ট থাকবে না।

## Scope-out
- নতুন business feature (নতুন প্রোডাক্ট logic, নতুন cutting algo) — শুধু consolidation।
- Supabase migration — সব settings localStorage এ-ই থাকবে আপাতত।
