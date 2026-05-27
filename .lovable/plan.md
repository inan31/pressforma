## কারণ
- `ImageUploader.tsx` (single image upload component) এ compression wire করা হয়নি — এটা OG image, settings, customer logo, vendor logo সব জায়গায় use হয়। সম্ভবত তুমি এই path দিয়ে upload করেছিলে।
- WebP encoding fail করলে silently original file return হচ্ছে — কোন warning নাই।

## Fix

### 1. `ImageUploader.tsx` এ compression যোগ
Same `compressImage()` util call করব upload এর আগে। Toast এ দেখাবে কতটা সেভ হলো।

### 2. `imageCompression.ts` এ JPEG fallback
WebP toBlob fail করলে JPEG try করব (universal support)। যাতে কোনদিন silently original না যায়।

### 3. Console log যোগ
Dev এ দেখা যাবে: `[compress] hero.jpg: 2.8MB → 145KB (webp, q=0.72)`। বুঝতে সুবিধা হবে কাজ হচ্ছে কিনা।

## যা change হবে না
- কোন DB, RLS, bucket touch হবে না
- শুধু 2 file edit: `ImageUploader.tsx` + `imageCompression.ts`

## Test করতে
Fix এর পর: যেকোন ছবি upload দাও → toast এ "সেভ XKB" দেখবে → download করে file size check করো (Properties বা Right-click)। File extension `.webp` হবে।
