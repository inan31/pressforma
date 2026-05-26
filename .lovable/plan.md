## লক্ষ্য
Vendor card overlay থেকে সব count badge সরানো — ছবি, ভিডিও, নোট কোনো badge থাকবে না। Card একদম clean থাকবে (image + name + description)।

## পরিবর্তন

1. **`src/pages/ProductDetailPage.tsx`** — Vendor cards grid-এ card overlay থেকে `_imgCount`, `_vidCount`, `_noteCount` badge lines সব সরানো
2. **`src/components/admin/managers/VendorQuoteManager.tsx`** — Admin vendor cards grid-এ একইভাবে `_imgCount`, `_vidCount`, `_noteCount` badge সব সরানো

## Verification
Vendor card-এ কোনো count badge থাকবে না — শুধু image, name, description।