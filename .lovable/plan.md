# ধাপ ৪: Malay + Spanish

আগের মতো একই নিয়মে Malay আর Spanish যোগ হবে। হিসাব ও দাম কিছুই বদলাবে না, সংখ্যা English digit-এ থাকবে।

## যা হবে
1. **মালয় ও স্প্যানিশ অনুবাদ:** অ্যাপের প্রায় ৪,৭০০টি লেখা, ছাপাখানার স্থানীয় শব্দে। দুটোই সাধারণ ইংরেজি অক্ষরে, তাই PDF-এ আলাদা অক্ষর লাগবে না।
2. **স্প্যানিশ বিশেষ অক্ষর (ñ, á, é):** PDF-এ এগুলো যেন ভেঙে না যায় তা দেখে নেব।
3. **দেশ অনুযায়ী ভাষা:** মালয়েশিয়া, ব্রুনাই → মালয়; স্পেন, মেক্সিকো, কলম্বিয়া, আর্জেন্টিনা, পেরু, চিলি → স্প্যানিশ।
4. **পরীক্ষা:** অনুবাদ বাকি থাকলে বা অন্য সংখ্যা ঢুকলে পরীক্ষা ফেল করবে; পাস করলেই তালিকায় আসবে।
5. মোবাইলে দুই ভাষায় পাতা খুলে দেখব, আর একটা স্প্যানিশ PDF বানিয়ে দেখব।

## Technical details
- Translate src/lib/tx English phrase keys into ms/es via AI gateway batches (catalog model), normalise digits, write src/lib/tx/ms.json, es.json.
- Add loaders in autoTx; mark ms/es ready; extend languages.test (Malaysia→ms, Spain→es, Brazil→en until Portuguese).
- Check latinSafe/helvetica handles Latin-1 accents; if a character falls outside, route that text through the canvas path in pdfText.
- Update roadmap.
