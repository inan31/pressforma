# PressForma — দুর্যোগে ফেরত আনা / Disaster recovery

## বাংলা (দোকানদারের জন্য)
1. প্রতি সপ্তাহে অ্যাডমিন পাতা থেকে সব সদস্যের ব্যাকআপ ZIP নামিয়ে Google Drive-এ রাখুন। ZIP খুলে কিছু মুছবেন না।
2. অ্যাপ নষ্ট হলে: GitHub-এর কোড দিয়ে নতুন কপি (রিমিক্স বা ডেভেলপার) চালু করুন।
3. সদস্য নতুন অ্যাপে আগের ইমেইল দিয়ে অ্যাকাউন্ট খুলবেন → আমার অ্যাকাউন্ট → ব্যাকআপ → "ব্যাকআপ থেকে ফেরত আনুন" → তার ZIP দিন। নোট, অর্ডার, কর্মচারী খাতা, ক্যাশ মেমো, ছবি/ভিডিও/অডিও সব ফিরে আসবে।
4. অ্যাডমিনের বড় ZIP থেকে প্রতিটা সদস্যের ফোল্ডার আলাদা ZIP করে তাকে দিন (ফোল্ডারের ভেতরের JSON ফাইলসহ)।

## English (for a developer)
- Each person folder in a backup ZIP contains `ফেরত-আনার-ফাইল (মুছবেন না).json`:
  `{ app: "pressforma", version: 3, created_at, meta: { email, user_id }, tables: { <table>: Row[] }, media: [{ bucket, path, zip }] }`.
- `tables` are raw rows of: note_groups, note_folders, notes, parties, party_notes, party_bills, shop_orders, shop_tasks, order_payments, custom_quotations (schema: `src/integrations/supabase/types.ts`, migrations in `supabase/migrations` + `drizzle/migrations`).
- `media[].zip` is the file inside the ZIP for original storage object `bucket/path`. Photos are stored as JPEG.
- Restore logic: `src/lib/backup.ts` → `readBackup` + `restoreBackup`: uploads each media file to `<newUserId>/restored/<name>` in the same bucket, rewrites old paths in rows (`rewritePaths`), sets `user_id`, upserts by `id` (existing ids skipped). Parents are inserted before children.
- Version 1/2 files (no media) still restore text data.
- Bulk restore for many users on a new server: for each folder, create the auth user with the same email, then run the same steps with a service-role client.
