# Combo Calculator — Tier 1+2 Upgrade

**আমার সুপারিশ: Tier 1 + Tier 2 একসাথে।** কারণ:
- **Tier 1 একা** = nesting ভালো হবে, কিন্তু কোন ক্রমে কাটবে সেটা প্রিন্টার বুঝবে না
- **Tier 3 (CSV/PDF import)** = বাংলাদেশের সাধারণ প্রেস ইউজার Excel আপলোড করে না, বরং হাতে টাইপ করে → অপ্রয়োজনীয় জটিলতা
- **Tier 1+2** = সম্পূর্ণ professional output, কিন্তু UI এখনকার মতোই সহজ থাকবে

---

## কী যোগ হবে (User-facing)

### 1. True 2D Guillotine Nesting (বর্তমান strip-packing replace)
- প্রতি job এখন আলাদা horizontal band-এ আটকে নেই
- একই band-এ একাধিক job বসবে, ছোট জায়গায় ছোট piece ঢুকবে
- **Utilization 60-75% → 85-95%** (OptiCutter-এর সমান)
- কাগজ সাশ্রয় = সরাসরি টাকা সাশ্রয়

### 2. Kerf / Blade Thickness (নতুন ইনপুট)
- "ব্লেড পুরুত্ব" — default 3mm (বাংলাদেশের cutting machine গড়)
- প্রতিটি cut-এ এই পরিমাণ কাগজ harayye যাবে hisaab-এ
- বর্তমানে শুধু bleed ধরা হয়, kerf ignore — যা ভুল estimate দেয়

### 3. Multiple Stock Sizes (নতুন)
- ১টা শিট সাইজের বদলে ২-৩টা available সাইজ select করা যাবে (যেমন: 23×36, 22×28, 20×30)
- Engine অটো বেছে নিবে কোন সাইজে সবচেয়ে কম waste
- "ছোট job-এর জন্য বড় শিট কিনে নষ্ট" সমস্যা শেষ

### 4. Grain Direction Lock (নতুন toggle per-job)
- "গ্রেইন: ফ্রি / লম্বা / আড়াআড়ি" — ৩টা option
- কার্ড/কভারের জন্য grain lock জরুরি (নাহলে ভাঁজে ফাটে)
- Lock থাকলে engine ওই job-এর rotation বন্ধ রাখবে

### 5. Cut Sequence List (নতুন output panel)
- "১. লম্বা cut: 280mm — 2 বার"
- "২. আড়াআড়ি cut: 200mm — 3 বার"
- প্রিন্টার এই list ধরে কাটলে ভুল হবে না, সময় বাঁচবে

### 6. Per-Sheet + Global Stats (বর্তমান শুধু global)
- যদি ৩ শিট লাগে: শিট-১, শিট-২, শিট-৩ আলাদা utilization
- কোন শিটে কোন job-গুলো বসছে — visible

### 7. "ফিট হয়নি" Panel (নতুন)
- বর্তমানে শুধু warning দেখায়
- নতুন: যেসব piece শিটে আঁটেনি তাদের আলাদা list + reason ("শিটের চেয়ে বড়", "অন্য job-এ জায়গা শেষ")

---

## Technical Implementation

### নতুন ফাইল
- **`src/lib/combo/nesting.ts`** — 2D guillotine bin-packing algorithm (recursive split)
  - Input: stocks[], pieces[] (with grain), kerf, bleed
  - Output: per-sheet placement + leftover + cut-sequence
- **`src/lib/combo/cutSequence.ts`** — placement → guillotine cut list extractor
- **`src/components/combo/StockManager.tsx`** — multiple stock sizes UI
- **`src/components/combo/CutSequencePanel.tsx`** — cut list display
- **`src/components/combo/UnfittedPanel.tsx`** — fit-failure list

### Edit হবে
- **`src/lib/combo/index.ts`** — `calcCombo` wrapper Tier-1 engine call করবে; existing `PlacedRect` + `ComboJobResult` type-compatible রাখবে (Brain/PDF code না ভাঙার জন্য)
- **`src/pages/Combo.tsx`**
  - Sheet input → StockManager (add/remove stock sizes)
  - Per-job: grain toggle যোগ
  - Sheet input-এ kerf field
  - Results-এ: per-sheet tabs, cut sequence panel, unfitted panel
  - `ComboDiagram` multi-sheet rendering (sheet নাম্বার tabs)
- **`src/components/combo/ComboDiagram`** (extract from Combo.tsx) — multi-sheet support

### Algorithm choice
- **Maxrects + Guillotine split** — classic bin-packing, deterministic, fast (<50ms ৫০ piece-এ)
- কোনো heavy library না, ~200 line vanilla TS
- Reference: Jukka Jylänki "Survey of 2D Bin-Pack Algorithms"

### PDF Export
- Existing `downloadPDF` retain — কিন্তু per-sheet pages render করবে (১ শিট = ১ PDF page) + cut sequence শেষ page-এ

### যা ভাঙবে না
- `Brain.tsx`-এর scenario engine অপরিবর্তিত
- `Cost.tsx`, `Wastage.tsx`, `Quotation.tsx` সব আগের মতো
- Bilingual (bn/en) সব নতুন UI-তে maintained
- Settings page-এ kerf default যোগ হবে (rates.ts)

### Out of scope (পরে চাইলে আলাদা request)
- Tier 3: CSV import, dedicated PDF cutting plan layout, edge trim
- Roll material (sheet-fed only)
- Cost-based optimization (এখন area-based)

---

## ফলাফল
বাংলাদেশের প্রেস user-এর জন্য: একই সহজ UI, কিন্তু কাগজ ১০-২০% কম লাগবে, কাটার ক্রম auto, ভুল estimate বন্ধ। OptiCutter-এর core ক্ষমতা — কিন্তু বাংলায় ও আপনার workflow-এ।
