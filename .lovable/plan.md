## Goal
সব ২৭ category, তাদের sub-category, আর listed product গুলো database-এ insert করব — শুধু নাম (Bangla + English)। কোনো description, price, image, SEO কিছু লাগবে না।

## Approach
একটা single SQL insert script চালাবো (`supabase--insert` tool দিয়ে) যা তিন ধাপে data বসাবে:

1. **Parent categories (27টা)** → `product_categories` table এ `parent_category_id = NULL` দিয়ে insert। `name` = English, `name_bn` = Bangla, `slug` = auto (English থেকে kebab-case)।
2. **Sub-categories** → একই table এ, প্রতিটার `parent_category_id` সেই parent এর id।
3. **Products** → `products` table এ insert। যেগুলো sub-category এর under, সেগুলোর `category_id` = sub-category id। যেগুলো "Direct Products (No Sub-category)" তাদের `category_id` = parent category id.

প্রতিটা row এ minimum required fields:
- categories: `name`, `name_bn`, `slug`, `parent_category_id`, `is_active=true`
- products: `name`, `name_bn`, `slug`, `category_id`, `is_active=true`

Slug collision avoid করার জন্য duplicate English name থাকলে suffix (`-2`, `-3`) যোগ করব। যেমন "বিজনেস/ভিজিটিং কার্ড" দুই জায়গায় আছে — দুটোই আলাদা product হিসেবে থাকবে, slug ভিন্ন হবে।

## Counts (verification)
- 27 parent categories
- ~95 sub-categories
- ~190 products

(তোমার text-এ "285 products" বলা আছে কিন্তু list-এ আমি যেগুলো গুনলাম সেগুলোই insert হবে — যা দেখাচ্ছ ঠিক তাই।)

## Out of scope
- Existing rows wipe করব না (database already clean per আগের migration)।
- ছবি, দাম, description, vendor quote, source file কিছু add হবে না — পরে তুমি admin panel থেকে দিবে।
- Category 26 (One Time Plastic) আর 27 (Readymade Product) — শুধু empty parent category বানাবো, কোনো product না।

## Approve হলে
আমি একটা single `supabase--insert` migration-style query চালাবো (CTE দিয়ে parent → sub → product chain), তারপর `/admin/products` এ গেলেই সব দেখা যাবে।
