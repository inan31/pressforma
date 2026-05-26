## লক্ষ্য

`/product/...` page এবং Vendor popup-এর design সম্পূর্ণ নতুন করে করা হবে — **stronger borders, clear section separation, mobile-first** ভাবে। মোবাইল ব্রাউজারে desktop mode চালু না করেই সব কিছু সুন্দরভাবে কাজ করবে। কোনো functionality পরিবর্তন হবে না — শুধু visual + layout.

মেমোরিতে থাকা brand rules (Hind Siliguri font, primary `hsl(259,94%,51%)`, accent `hsl(38,92%,50%)`, 1400px wrapper) মানা হবে।

---

## ১. Visual System (ProductDetailPage)

### Section card (নতুন `SectionShell`)

- বাইরের border: **`border-2 border-slate-300 dark:border-slate-700`** — আগের `border-border/60` অনেক হালকা ছিল, এবার গাঢ় bordered box (memory অনুযায়ী dark gray box borders)
- Rounded: `rounded-xl` (মোবাইলে অতিরিক্ত round লাগে না)
- Background: pure `bg-card` — section ভেদে background পরিবর্তন **নয়** (notes-এর jaundice-yellow box বাদ)। Differentiation আসবে header strip থেকে
- Spacing: section-গুলোর মাঝে `space-y-5 sm:space-y-7` (আগের `space-y-8` মোবাইলে বেশি ছিল)
- Padding: `p-4 sm:p-5`

### Section header strip

প্রতিটা section-এর উপরে একটি distinct colored strip:

```
┌─────────────────────────────────────────┐
│ ▌ [Icon] মূল্য         ⓷  [right slot] │   ← colored top strip, border-b
├─────────────────────────────────────────┤
│   content                                │
└─────────────────────────────────────────┘
```

- Strip: `bg-primary/8 border-b-2 border-slate-300 dark:border-slate-700 px-4 py-2.5 -mx-4 sm:-mx-5 -mt-4 sm:-mt-5 mb-4 rounded-t-xl`
- Left accent bar: `w-1.5 h-5 rounded-full bg-{accent}` যেখানে accent প্রতিটা section-এ আলাদা — `primary` (Price), `violet` (Specs), `sky` (Media), `amber` (Notes), `emerald` (Vendors), `slate` (Source Files)
- Count badge: `bg-background border border-slate-300 dark:border-slate-700 text-xs font-bold px-2 py-0.5 rounded-full`

এতে cards "একই" মনে হবে না — header color চোখে ধরা পড়বে কিন্তু overall layout consistent থাকবে।

### Typography

- Headings: `font-bold text-base sm:text-lg` — মোবাইলে ছোট, desktop-এ বড়
- Body: existing `Hind Siliguri` (মেমোরি rule)
- হিরো title (`h1`): `text-2xl sm:text-3xl md:text-4xl` (আগের static `text-3xl` মোবাইলে অনেক বড় ছিল)

---

## ২. Section-by-section redesign

### Header / Breadcrumb / Title
- Breadcrumb: horizontal scroll এ পড়ে যাচ্ছিল, এখন `flex-wrap` + smaller chevrons (`h-3 w-3`) + `whitespace-nowrap` per item
- Back button + Edit button: মোবাইলে `flex-col` থেকে `flex-row justify-between`, edit button-এ icon-only `sm:` এর নিচে
- Title block: `space-y-1` only (SKU, English name একসাথে)

### Price section
- Inner price rows: `flex-col sm:flex-row items-start sm:items-baseline` (মোবাইলে stack)
- Border: `border-2 border-primary/30` (আগের `border-primary/15` দেখাই যেত না)
- Price font: `text-xl sm:text-2xl` (মোবাইলে কম)

### Specifications
- Label: `text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300` + bottom border underline
- Chips: `border-2 border-slate-300 dark:border-slate-700 bg-background` (gray bg বাদ, gradient bg বাদ) — মোবাইলে chip-গুলো wrap হয়ে যাবে স্বাভাবিকভাবে
- Per-spec divider: `border-t border-dashed border-slate-200 dark:border-slate-800 pt-4` যাতে multiple specs visually আলাদা মনে হয়

### Media grid
- Mobile: `grid-cols-2` (আগে ছিল `grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5` — মোবাইলের জন্যই 2 ঠিক)
- Tile border: idle state-এ `border-2 border-slate-200 dark:border-slate-800`, selected `border-primary`
- Top toolbar (সব select + download): মোবাইলে `flex-wrap` + button `w-full sm:w-auto`
- Download button: `touch-manipulation` + min `h-10` (মোবাইলে tap সহজ)

### Notes (admin only)
- Card border: `border-2 border-amber-400/60` + `bg-amber-50/40 dark:bg-amber-950/15`
- Copy button: `top-2 right-2 h-9 w-9 sm:h-7 sm:w-7` (মোবাইলে বড় tap target)
- Spacing: `space-y-3`

### Vendor cards (admin)
- Border: `border-2 border-slate-300 dark:border-slate-700`, hover `border-primary`
- Mobile grid: `grid-cols-2` (আগে ছিল 2/3/4 — 2 ঠিক)
- Vendor name overlay বাদ দিয়ে footer `border-t-2 border-slate-200`
- Tap target: পুরা card `min-h-[180px]`

### Source Files
- Row border: `border-2 border-slate-200 dark:border-slate-800`
- মোবাইলে full-width single column

---

## ৩. Vendor popup redesign

### Dialog shell

- `max-w-5xl max-h-[92vh]` রাখা, কিন্তু মোবাইলে `w-[calc(100vw-1rem)] mx-2` যাতে edge থেকে gap থাকে
- Header: gradient হালকা করে — `bg-card border-b-2 border-slate-300 dark:border-slate-700` (gradient অনেক বেশি ছিল)

### Header content

```
┌──────────────────────────────────────────────┐
│ ▌ Vendor Name                                │
│   Description (যদি থাকে — sm gray)           │
│   [3 ছবি] [2 ভিডিও] [1 নোট]                  │
└──────────────────────────────────────────────┘
```

- Stat chips: `border-2 border-slate-300 dark:border-slate-700 bg-background` (আগের muted+rounded-full হারিয়ে যেত)
- Notes count chip: `border-2 border-amber-400 bg-amber-50 text-amber-900` (visible amber)

### Body sections inside dialog

প্রতিটা sub-section (Notes / Media) এর জন্য mini-shell:

```
┌── ▌ Notes (3) ──────────────────────┐
│                                       │
│   [note card]                         │
│   [note card]                         │
└──────────────────────────────────────┘
```

- প্রতিটার চারপাশে `border-2 border-slate-200 dark:border-slate-800 rounded-xl p-4`
- মাঝে `space-y-4`

### Media grid (popup)

- Mobile: `grid-cols-1` (popup-এ inside বেশি জায়গা নেই, single column better)
- Tablet+: `grid-cols-2 sm:grid-cols-3`
- Tile height: fixed `aspect-square` (আগে ছিল `h-44` — মোবাইলে ভেঙে যেত)

---

## ৪. Mobile-specific fixes

- পুরো page wrapper: `px-3 sm:px-4` (মোবাইলে edge gutter কমানো) — `max-w-[1400px] mx-auto`
- `touch-manipulation` class সব tap-able element-এ (memory rule)
- বড় tap targets: copy/download buttons মোবাইলে `min-h-9 min-w-9`
- Truncate: vendor name, file name সব জায়গায় `truncate` + `min-w-0` parent
- কোনো horizontal scroll নেই — breadcrumb এমনকি অনেক category গভীর হলেও wrap হবে
- Dialog content scroll: `overflow-y-auto overscroll-contain` যাতে modal-inside scroll পেরোলে page lock না হয়

কোনো `overflow-x: hidden` html/body-তে যোগ হবে না (memory constraint)।

---

## ৫. Technical implementation

### Files to change

1. **`src/pages/ProductDetailPage.tsx`** — `SectionShell` rewrite, প্রতিটা section call update, mobile classes
2. **`src/components/admin/managers/VendorQuoteManager.tsx`** — `VendorDetail` dialog header + body restructure, mini-shells
3. **`src/components/marketplace/ProductCard.tsx`** — যদি border consistency দরকার হয় (review-only, পরে decide)

### Design tokens

কোনো নতুন CSS variable লাগবে না। Tailwind built-in `slate-300/700`, existing `--primary`, `--accent`, `--card`, `--border` ব্যবহার হবে। `border-2` consistently সব section-এ।

### কোনো DB/logic change নেই

- Vendor description, notes, copy button, spec format — সব আগের মতই
- শুধু visual + layout

---

## ৬. Verification

Implementation শেষে check করব:
- Desktop (1240px): section-গুলো visually আলাদা মনে হয়, border গাঢ়
- Mobile (375px): কোনো horizontal scroll নেই, সব tap target বড়, dialog ভেঙে পড়ে না
- Browser DevTools mobile mode-এ vendor popup খুলে scroll, copy button check
