# ধাপ ৫: Portuguese + French

আগের মতো একই নিয়মে Portuguese আর French যোগ হবে। হিসাব ও দাম কিছুই বদলাবে না। সংখ্যা English digit-এ থাকবে।

## যা হবে
1. **পর্তুগিজ ও ফরাসি অনুবাদ:** অ্যাপের প্রায় ৪,৭০০টি লেখা, ছাপাখানার স্থানীয় শব্দে। পর্তুগিজ হবে ব্রাজিলের ধাঁচে, কারণ সেখানে প্রেস সবচেয়ে বেশি।
2. **বিশেষ অক্ষর (ç, ã, é, è, ê, à, œ):** PDF-এ ঠিকভাবে আসে কিনা দেখব। যে অক্ষর সাধারণ PDF লেখায় আসে না (যেমন œ), সেটা এখন বাংলা অক্ষর যেভাবে ছবির মতো আঁকা হয়, সেভাবেই আঁকা হবে।
3. **দেশ অনুযায়ী ভাষা:** ব্রাজিল, পর্তুগাল, অ্যাঙ্গোলা, মোজাম্বিক → পর্তুগিজ। ফ্রান্স, সেনেগাল, আইভরি কোস্ট, ক্যামেরুন → ফরাসি।
4. **পরীক্ষা:** অনুবাদ বাকি থাকলে বা অন্য দেশের সংখ্যা ঢুকে গেলে পরীক্ষা ফেল করবে। পাস করলেই ভাষাগুলো তালিকায় আসবে।
5. মোবাইলের মাপে দুই ভাষায় পাতা খুলে দেখব। দুই ভাষার বিশেষ অক্ষর দিয়ে একটা ছোট পরীক্ষার PDF বানিয়ে দেখব।

## Technical details
- Translate src/lib/tx English phrase keys into pt (Brazilian) / fr via AI gateway batches (catalog model), normalise digits, write src/lib/tx/pt.json, fr.json.
- Add loaders in autoTx; mark pt/fr ready; extend languages.test (Brazil→pt, France→fr, Vietnam→en until Vietnamese).
- pdfText: treat characters outside Latin-1 (except those latinSafe maps) as needing the canvas path, so œ and later Vietnamese/Turkish letters never break.
- Update roadmap.
