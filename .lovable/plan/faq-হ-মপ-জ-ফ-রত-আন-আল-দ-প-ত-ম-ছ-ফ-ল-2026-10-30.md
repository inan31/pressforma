# FAQ হোমপেজে ফেরত আনা, আলাদা পাতা মুছে ফেলা

## যা হবে
1. হোমপেজের "কীভাবে ব্যবহার করবেন? ও সচরাচর জিজ্ঞাসা" অংশে এখন যে ৮টি পুরোনো প্রশ্ন আছে, সেগুলোর জায়গায় আপনার দেওয়া ১১টি প্রশ্ন-উত্তর (বাংলা ও ইংরেজি) বসানো হবে। ডিজাইন যেমন আছে তেমনই থাকবে।
2. আলাদা FAQ পাতা (/faq) পুরোপুরি মুছে ফেলা হবে — ফুটার ও মোবাইল মেনুর "FAQ" লিংক, Admin তথ্য পাতার "সাধারণ প্রশ্ন ও উত্তর" ট্যাবও সরবে।
3. কেউ পুরোনো /faq ঠিকানায় এলে সরাসরি হোমপেজে চলে যাবে (ভাঙা পাতা দেখাবে না)।
4. প্রশ্নগুলো আগের মতোই Admin → হোমপেজ কনটেন্ট থেকে বদলানো যাবে।

## Technical details
- Data: replace the 8 `home_content` rows with kind='faq' by the 11 bilingual Q&A currently stored in `SITE_DEFAULTS.faq` (src/lib/sitePages), sort_order 1–11, enabled.
- Remove `src/pages/Faq.tsx`; in `App.tsx` replace the route with `<Navigate to="/" replace />` for `/faq`.
- Remove `faq` from `SiteSlug`/`SITE_SLUGS`/`SITE_DEFAULTS`, from `SEO_PAGES`/`PUBLIC_PAGES` (seo.test back to 4), `public/sitemap.xml`, Layout footer/mobile menu/info dark-page list, and the now-unused autoTxDict entry.
- Delete `mem://features/faq-page.md` and its index reference; note in Core that FAQ lives on Home.
- Run seo and englishCoverage tests; check Home shows 11 questions on mobile.
