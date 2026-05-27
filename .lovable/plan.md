## ৩টা bug fix

### 1. Vendor image-এর description show হয় না

**Cause:** `VendorMediaCard`-এ `useState(caption)` শুধু mount-এ initialize হয়। React Query refetch হলে নতুন `caption` prop আসে, কিন্তু internal `val` state পুরনো থাকে। Toast/feedback নেই, তাই user বুঝতে পারে না save হলো কিনা। DB-তে দেখলাম পুরনো ২টা image-এ caption আছে ("doctor doctor", "pokemon doctor"), নতুন ৮টা upload-এ সব `null` — মানে blur ঠিকমতো trigger না হয়ে save miss হচ্ছে।

**Fix (`VendorQuoteManager.tsx` → `VendorMediaCard`):**
- `useEffect` দিয়ে `caption` prop change হলে (এবং dirty না হলে) `val` sync করব।
- Textarea-র পাশে dedicated ছোট **Save** button + saving spinner + success toast।
- Blur-এ auto-save রাখব, কিন্তু button থাকায় user explicit save দিতে পারবে।
- Save করার পর `caption` prop update হলে dirty false হয়ে button hide।

### 2. Product edit থেকে back করলে সবসময় "ক্যাটাগরি ও প্রোডাক্ট" পেজে চলে যায়

**Cause:** `src/pages/admin/ProductEditor.tsx` line 247-এ back button hardcoded:
```ts
onClick={() => navigate("/admin/categories")}
```
যেখান থেকেই edit-এ ঢুকেন (banner display page, search, etc.) — সবসময় categories page-এ ফেরে।

**Fix:** `navigate(-1)` ব্যবহার করব যাতে browser history-র আগের পেজে ফেরে। প্রথমবার direct URL দিয়ে আসলে fallback হিসেবে `/admin/categories` রাখব:
```ts
onClick={() => window.history.length > 1 ? navigate(-1) : navigate("/admin/categories")}
```

### 3. Vendor popup-এ mobile-এ image অনেক বড় দেখায়

**Cause:** `FullImage` / `VideoBlock`-এ fixed `h-44` (176px) + `object-cover` ব্যবহার হচ্ছে। Mobile-এ single column হওয়ায় image card full width (≈350px) নেয়, height তুলনায় কম — image awkward crop হয়, video stretched লাগে।

**Fix (`VendorQuoteManager.tsx`):**
- `FullImage`: image-এ `h-32 sm:h-44 object-contain bg-muted` — mobile-এ ছোট, contain করে aspect বজায় রাখবে।
- `VideoBlock`: একই ভাবে `h-32 sm:h-44` এ ছোট করব, iframe/video element সব।
- Card padding/textarea font already mobile-friendly আছে।

## Files
- `src/components/admin/managers/VendorQuoteManager.tsx` — VendorMediaCard sync + save button + image heights
- `src/pages/admin/ProductEditor.tsx` — back button navigate(-1)

কোনো DB migration লাগবে না, public product page-এ কিছু change হবে না।
