# শুরুর পপ-আপ নিজে বদলানো + ১০০০ জনের সক্ষমতা পরীক্ষা

## কাজ ১: শুরুর পপ-আপের লেখা Admin থেকে বদলানো
- Admin-এর "তথ্য পাতা" ভাগে নতুন একটা অংশ: **"শুরুর বিজ্ঞপ্তি (পপ-আপ)"**।
- বাংলা ও ইংরেজি দুই পাশেই বদলানো যাবে: শিরোনাম, শুরুর কথা, "যাচাই করুন" লাইন, পয়েন্টগুলো (শিরোনাম + লেখা; যোগ/মুছা/সাজানো যাবে), শেষের সম্মতি লাইন, বোতামের লেখা।
- একটা চালু/বন্ধ সুইচ — চাইলে পপ-আপ পুরো বন্ধ রাখা যাবে।
- "সংরক্ষণ" চাপলেই সাইটে নতুন লেখা দেখাবে। কিছু না লিখলে এখনকার লেখাই থাকবে, তাই আজকের পপ-আপ বদলাবে না।
- পাশে ছোট প্রিভিউ, যাতে সংরক্ষণের আগে দেখে নেওয়া যায়।

## কাজ ২: ১০০০ জন ব্যবহারকারী সামলাতে পারবে কি না — পরীক্ষা
বাস্তব ব্যবহারকারীর তথ্যে হাত না দিয়ে পরীক্ষা হবে:
1. সার্ভারের বর্তমান অবস্থা মাপা: মেমোরি, ডিস্ক, একসাথে সংযোগ, ডাটাবেসের আকার।
2. সবচেয়ে বেশি চলা খোঁজাগুলো (লগইন, অ্যাক্সেস যাচাই, নোটিশ, সেভ করা কাজ, অর্ডার, admin সদস্য তালিকা) ধীর কিনা দেখা; দরকার হলে দ্রুত খোঁজার সূচি (index) যোগ।
3. ধীর query-র তালিকা দেখা ও ঠিক করা।
4. পাবলিক পাতাগুলোতে একসাথে অনেক অনুরোধ পাঠিয়ে চাপ-পরীক্ষা (নিয়ন্ত্রিত, অল্প সময়)।
5. ছবি/ভিডিও স্টোরেজ: ১০০০ জন হলে কত জায়গা লাগতে পারে তার হিসাব।
6. লগইন ইমেইল পাঠানোর সীমা — ১০০০ জন সাইন-আপ/পাসওয়ার্ড রিসেটে আটকাবে কি না।
7. অ্যাপের দিক: প্রতিবার পাতা খোলায় অপ্রয়োজনীয় বারবার ডাটা আনা হচ্ছে কি না দেখা ও কমানো।
8. নিরাপত্তা স্ক্যান আবার চালানো।

শেষে সহজ বাংলায় রিপোর্ট: কী ঠিক আছে, কী ঠিক করা হলো, আর কোনটা প্ল্যান বা সার্ভার বড় করার ওপর নির্ভর করে (যেমন সার্ভারের আকার বাড়ানো দরকার হলে সেটা বলব, নিজে বাড়াব না)।

## Technical details
- Popup content stored in `site_pages` slug `disclaimer` (jsonb: enabled, bn/en {title, intro, lead, items[], agreement}, button); current hardcoded text becomes defaults in `src/lib/homeDisclaimer.ts`; `HomeDisclaimer.tsx` reads via `useSitePage` with fallback. Editor added to the info-pages admin tab. autoTx: user text uses `data-no-tx`. Existing anon read on site_pages verified before relying on it.
- Load checks: `supabase--db_health`, `supabase--slow_queries`, `supabase--linter`, pg_stat_user_tables seq-scan review, add indexes on `user_id`/`deleted_at` hot paths via migration; light concurrent curl/k6-style test against published public routes and anon REST reads only; storage usage via storage_usage RPC totals; auth email rate settings read-only.
