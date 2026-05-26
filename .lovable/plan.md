## কী ঠিক করব

1. **নরমাল প্রোডাক্ট নোট ও vendor নোটের save সমস্যা ঠিক করব**
   - নতুন blank note তৈরি হওয়ার পর textarea-তে লেখা হলেও save/update flow যেন ঠিকমতো কাজ করে, সেটা দুই জায়গাতেই একসাথে ঠিক করব.
   - যেখানে empty state ভুলভাবে দেখাচ্ছে, সেখানে content handling normalize করব যাতে বাস্তবে লেখা থাকলে আর `খালি` না দেখায়.

2. **নতুন note সবসময় নিচে যোগ হবে**
   - product note এবং vendor note—দুই জায়গাতেই list ordering `created_at ASC` / append-style করব.
   - UI-তে newest note নিচে থাকবে, যাতে normal writing flow ঠিক থাকে.

3. **Admin edit page হঠাৎ `/admin/categories` এ ফিরে যাওয়ার কারণ সরাব**
   - auth/session refresh flow আর admin gate (`RequireAuth` / `AdminLayout`) stabilize করব.
   - tab switch, focus change, role re-check বা transient loading-এর সময় edit page unmount হয়ে root admin route-এ পড়ে যাচ্ছে কিনা সেটা fix করব, যাতে current edit route ধরে থাকে.

4. **ছোট UX hardening**
   - note add/save refresh-এর পর currently open editor/dialog যেন stable থাকে.
   - vendor note/product note query invalidation একই pattern-এ clean করব.

## টেকনিক্যাল ডিটেইলস

- `src/components/admin/managers/NotesManager.tsx`
  - note query order বদলাব
  - blank/new note save flow harden করব
  - empty-content rendering এবং refresh behaviour ঠিক করব

- `src/components/admin/managers/VendorQuoteManager.tsx`
  - vendor notes query order বদলাব
  - note row save/add logic normalize করব
  - refresh-এর পর open vendor dialog stable রাখব

- `src/pages/ProductDetailPage.tsx`
  - product/vendor notes display order sync করব
  - empty note fallback শুধু সত্যিকারের empty content-এর জন্য দেখাব

- `src/hooks/useAuth.tsx`, `src/components/RequireAuth.tsx`, `src/components/admin/AdminLayout.tsx`
  - session/role-loading flow audit করে unwanted redirect/reset বন্ধ করব
  - route preserve behaviour শক্ত করব যাতে edit page থেকে category page-এ অযথা না ফেলে

## ভ্যালিডেশন

- product note: add → write → save → stays visible
- vendor note: add multiple → save → order remains bottom-appended
- tab change করে ফিরে আসা: edit page route intact থাকে
- manual refresh ছাড়া admin page reset না হয়