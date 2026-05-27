## লক্ষ্য
Specification-এ copy facility + numbered display (1. mat 2. glossy 3. ambush ...)

## পরিবর্তন

### 1. `src/pages/ProductDetailPage.tsx` (lines 454-474) — Customer-facing spec section
- প্রতিটা spec row-এর পাশে একটা ছোট **Copy button** (Copy icon, ghost variant) — click করলে formatted text clipboard-এ যাবে:
  ```
  ধরন: 1. mat  2. glossy  3. ambush
  ```
- Values এর chip গুলায় number prefix দেখাবো: `1. mat`, `2. glossy`, `3. ambush` (chip-এর ভেতরেই ছোট muted number + value)।
- Copy হলে `toast.success("কপি হয়েছে")`।
- Row header-এ একটা flex container: label বামে, copy button ডানে।

### 2. `src/components/admin/managers/SpecManager.tsx` — Admin spec editor
- প্রতিটা `SpecRow`-এ একটা **Copy button** যোগ — পুরো spec (label + numbered values) copy করবে একই format-এ।
- Chip list-এ display number prefix যোগ (`1.`, `2.`, ...) যাতে admin দেখেই বুঝে কোন order।
- Underlying data unchanged — শুধু display + copy output-এ numbering।

## Verification
- Product page-এ spec row-এর ডানে copy icon দেখা যায়, click করলে `Label: 1. v1  2. v2 ...` copy হয়
- Chip গুলায় `1. mat`, `2. glossy` এভাবে number prefix দেখায়
- Admin SpecManager-এও same copy button + numbered chips
