# বাজারদর পাতায় disclaimer বক্স + লেখার ইংরেজি

## যা হবে
1. হোমের "আজকের বাজারদর" কার্ডের নতুন লেখার ইংরেজি অনুবাদ যোগ: "Latest prices of paper, plates, sizes and costs — regular price updates from various presses, paper shops and printing houses".
2. "PressForma বাজারদর" পাতার শিরোনামের নিচে একটি বড়, স্পষ্ট disclaimer বক্স (মোটা বর্ডার, সতর্কতা আইকন)। আগে বাংলা, তারপর ইংরেজি।
3. শুরুর লেখা (পরে বদলানো যাবে):
   - বাংলা: "এই বাজারদর বিভিন্ন সময়ে ফকিরাপুল, গাউসুল আজম, বাবুবাজারসহ বিভিন্ন এলাকার প্রেস, কাগজের দোকান ও ছাপাখানা থেকে সংগ্রহ করা। এলাকা, দোকান ও সময়ভেদে দাম আলাদা হতে পারে। এটি শুধু একটি ধারণা দেওয়ার জন্য — কেনাবেচা বা কোটেশনের আগে নিজে দাম যাচাই করুন। এই দামের কারণে কোনো ক্ষতির জন্য PressForma দায়ী নয়।"
   - ইংরেজি সমমানের লেখা।
4. Admin প্যানেলের "তথ্য পাতা"-তে নতুন অংশ "বাজারদর disclaimer": চালু/বন্ধ, বাংলা শিরোনাম ও লেখা, ইংরেজি শিরোনাম ও লেখা, সংরক্ষণ বাটন। খালি রাখলে শুরুর লেখা দেখাবে।
5. বক্সের নির্দিষ্ট লেবেলগুলো অন্য ভাষাতেও অনুবাদ।

## Technical
- New `src/lib/marketDisclaimer.ts` (defaults + normalize), stored in `site_pages` slug `market-disclaimer` (check slug constraint; add migration if needed).
- `MarketDisclaimerBox` rendered in `MarketRates.tsx` under h1; text uses data-no-tx.
- Admin editor modeled on `DisclaimerManager.tsx`, added to info-pages tab.
- autoTxDict + lang json entries; small test for normalize fallback.
