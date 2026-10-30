# ধাপ ৬ (শেষ): Vietnamese + Turkish

শেষ জোড়া। একই নিয়মে কাজ হবে। হিসাব ও দাম বদলাবে না, আর সংখ্যা English digit-এ থাকবে।

## যা হবে
1. **ভিয়েতনামি ও তুর্কি অনুবাদ:** অ্যাপের প্রায় ৪,৭০০টি লেখা অনুবাদ হবে, ছাপাখানার স্থানীয় শব্দে।
2. **বিশেষ অক্ষর:** ভিয়েতনামি (ế, ượ, ạ) আর তুর্কি (ş, ğ, ı, İ) অক্ষর স্ক্রিনে আর PDF-এ ঠিকভাবে আসবে। সাধারণ PDF লেখায় যে অক্ষর আসে না, সেগুলো বাংলার মতো ছবি করে আঁকা হবে। এর ব্যবস্থা আগের ধাপেই করা আছে। এবার আসল PDF বানিয়ে দেখব।
3. **দেশ অনুযায়ী ভাষা:** ভিয়েতনামের সদস্যরা পাবেন ভিয়েতনামি, তুরস্কের সদস্যরা পাবেন তুর্কি।
4. **পরীক্ষা:** অনুবাদ বাকি থাকলে পরীক্ষা ফেল করবে। পাস করলে তবেই ভাষা তালিকায় আসবে।
5. **শেষ যাচাই:** সব ১২টি ভাষায় পাতা একবার করে খুলে দেখব কোথাও ভুল আসছে কিনা।

এর পর ১০টি নতুন ভাষার কাজ শেষ।

## Technical details
- Translate src/lib/tx English phrase keys into vi/tr via AI gateway batches (catalog model), normalise digits, write src/lib/tx/vi.json, tr.json.
- Add loaders in autoTx; mark vi/tr ready; extend languages.test (Vietnam→vi, Turkey→tr); langCoverage covers all.
- Verify a quotation PDF in vi via the canvas path (non-Latin-1 detection) in the browser.
- Playwright sweep of /about in all 12 langs for page errors; update roadmap.
