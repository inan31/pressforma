# ধাপ ৩: Urdu + Indonesian

আগের ধাপ (Hindi + Arabic) পরীক্ষা করে দেখা হয়েছে: অনুবাদ ফাইল সেভ আছে, তিনটা পরীক্ষাই পাস করেছে। নেট চলে যাওয়ায় কিছু হারায়নি।

এবার একই নিয়মে Urdu আর Indonesian যোগ হবে। হিসাব ও দাম কিছুই বদলাবে না, সংখ্যা English digit-এ থাকবে।

## যা হবে
1. **উর্দু ও ইন্দোনেশিয়ান অনুবাদ:** অ্যাপের প্রায় ৪,৭০০টি লেখা, ছাপাখানার স্থানীয় শব্দে।
2. **উর্দু ডান থেকে বামে:** Arabic-এর মতো। মাপ, সংখ্যা আর লেআউটের ছবি বাম থেকে ডানে থাকবে। উর্দুর জন্য নাস্তালিক-ধাঁচের পড়ার মতো অক্ষর (Noto Nastaliq Urdu)।
3. **PDF:** উর্দু অক্ষর PDF-এ ঠিকভাবে আসবে। ইন্দোনেশিয়ান সাধারণ ইংরেজি অক্ষরেই।
4. **দেশ অনুযায়ী ভাষা:** পাকিস্তান → উর্দু, ইন্দোনেশিয়া → ইন্দোনেশিয়ান।
5. **পরীক্ষা:** অনুবাদ বাকি থাকলে বা অন্য দেশের সংখ্যা ঢুকে গেলে পরীক্ষা ফেল করবে; পাস করলেই তালিকায় আসবে।
6. মোবাইলে দুই ভাষায় পাতা খুলে দেখে নেব।

## Technical details
- Translate the existing English phrase list (src/lib/tx source values) into ur/id via AI gateway batches with a valid catalog model; normalise digits; write src/lib/tx/ur.json, id.json.
- Add loaders in autoTx LOADERS; mark ur/id ready in languages.ts; Urdu pdfFont "arabic" family list gets Noto Nastaliq Urdu (screen + PDF canvas), lazily linked.
- Extend languages.test (Pakistan→ur, Indonesia→id); langCoverage auto-covers new ready langs.
- Update roadmap.
