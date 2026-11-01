# টিউটোরিয়াল ভিডিও "সংরক্ষণ হয়নি" ঠিক করা

## কারণ (যাচাই করা)
Database-এর পাতার তালিকায় কোন কোন নাম রাখা যাবে তার একটা নির্দিষ্ট তালিকা আছে। সেখানে "tutorials" নেই, তাই সংরক্ষণ আটকে যাচ্ছে। একই কারণে "code-help" (বিদেশি নম্বরের নোট), "plans-guide" (প্ল্যান পাতার ধাপ/প্রশ্ন) আর "sms-limits" (বিদেশি SMS দৈনিক সীমা) ও সংরক্ষণ হচ্ছে না।

## কী করব
1. ওই তালিকায় যোগ করব: tutorials, code-help, plans-guide, sms-limits (আগের সব নাম থাকবে)।
2. কোডে যে সব নামে সংরক্ষণ হয় সব তালিকায় আছে কিনা মিলিয়ে দেখব, বাদ থাকলে সেটাও যোগ।
3. Admin-এ "কাগজ কাটিং"-এ ভিডিও রেখে সংরক্ষণ করে দেখব সফল হয় এবং পাতায় বোতাম ভিডিও দেখায়।

## Technical
Migration: drop + recreate `site_pages_slug_check` with the full slug list (existing + tutorials, code-help, plans-guide, sms-limits, and any other slug found via rg in upsert calls).
