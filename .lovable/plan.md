## পরিবর্তনগুলো

### ১. Section reorder
`ProductDetailPage.tsx` এ Specifications section কে Price এর ঠিক পরে নিয়ে আসব। নতুন order:
1. Title
2. Price (মূল্য)
3. **Specifications (স্পেসিফিকেশন)** ← নতুন position
4. Media (মিডিয়া)
5. Notes
6. Vendors
7. Source Files

### ২. Vendor Description (নতুন field)
`vendor_entries` টেবিলে `description` (text, nullable) কলাম যোগ করব।

- **Admin (`VendorQuoteManager.tsx` → VendorDetail dialog):** Vendor Name input এর পাশেই নতুন একটা multi-line `Description` field। সেভ বাটন একসাথে name + description দুটোই save করবে।
- **Product page (`ProductDetailPage.tsx` → VendorView dialog):** Vendor name এর নিচে description টা render হবে (নোটের মতো নয়, একটা সাধারণ subtitle/paragraph স্টাইলে — clean text, no card)।
- Notes এর সাথে এর কোনো সম্পর্ক নেই — সম্পূর্ণ আলাদা field।

### ৩. Design refresh — পুরো product detail page + vendor popup

বর্তমান সমস্যা: সব section একই rounded-xl + border + bg-card → flat আর monotonous, separation নেই।

নতুন design system (কোনো নতুন color token না, শুধু existing `primary`/`accent`/`muted` HSL tokens ব্যবহার):

**Section structure:**
- প্রতিটা section এ একটা **icon + colored heading bar** (left side এ ছোট vertical accent বার `w-1 h-6 bg-primary rounded-full`), `text-lg font-bold`
- Sections এর মধ্যে আরো **vertical spacing** (`space-y-8` এর বদলে current `space-y-6`)
- Card style: `bg-card`, `rounded-2xl`, `border border-border/60`, `shadow-sm`, `p-5 sm:p-6`
- Header এর নিচে subtle divider (`border-b border-border/40 pb-3 mb-4`)

**Per-section accent (visual variety):**
- Price → primary tint background strip on header, ৳ amount বড় `text-2xl`
- Specifications → muted background chips, group label এ uppercase tracking
- Media → header এ count badge + download controls right-aligned, grid এ `gap-4`
- Notes → amber tint header strip (নোট recognizable রাখা)
- Vendors → cards এ thumbnail এর নিচে cleaner footer (name + count chips inline), hover এ `border-primary`
- Source Files → file row এ subtle hover lift

**Vendor popup (`VendorView` dialog) redesign:**
- DialogContent এ `max-w-5xl` রাখা; header কে এ visually richer করব:
  - Vendor name big (`text-xl font-bold`), description (যদি থাকে) ঠিক নিচে muted text এ
  - একটা horizontal stat bar: ছবি/ভিডিও/নোট count chips
- Body তে clear sections: **নোট** → **মিডিয়া** — প্রতিটার heading এ আগের মতই accent bar
- Notes cards: rounded-xl, amber-50 bg, ছোট padding, copy button top-right (already exists)
- Media grid: `gap-4`, hover overlay smoother
- Mobile responsive: heading stack, chips wrap

### ৪. Reusable helper
`ProductDetailPage.tsx` এর ভেতরেই একটা ছোট `SectionShell` component বানাবো (icon, title, count, right-slot) যাতে সব section consistent দেখায় — কোডও clean হয়।

## পরিবর্তিত files
- `src/pages/ProductDetailPage.tsx` — section reorder, SectionShell, vendor description render, design refresh
- `src/components/admin/managers/VendorQuoteManager.tsx` — description input + save
- নতুন migration: `vendor_entries.description` column যোগ

## যাচাই
- Price এর ঠিক পরে Specifications দেখা যায়
- Admin vendor editor এ description লেখা যায়, সেভ হয়
- Product page এর vendor popup এ description visible (নোটের আলাদা)
- প্রতিটা section visually distinct — icon, accent bar, proper spacing
- Vendor popup clean, modern, mobile-friendly