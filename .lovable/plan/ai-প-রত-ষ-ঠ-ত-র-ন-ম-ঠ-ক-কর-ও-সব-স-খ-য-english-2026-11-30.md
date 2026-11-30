# AI: প্রতিষ্ঠাতার নাম ঠিক করা ও সব সংখ্যা English

## সমস্যা
- App-এর কোথাও প্রতিষ্ঠাতার নাম লেখা নেই, তাই AI নিজে থেকে ভুল নাম ("Ashikuzzaman") বানিয়ে বলেছে।
- AI-কে English সংখ্যা লিখতে বলা আছে, কিন্তু মাঝে মাঝে বাংলা সংখ্যা (১২, ৩০০) দিয়ে দেয়।

## কী করা হবে
1. AI-এর জ্ঞানে স্পষ্ট লেখা থাকবে: PressForma-র প্রতিষ্ঠাতা ও নির্মাতা **Inan Mohammad**। অন্য কোনো নাম বলবে না, নাম বানাবে না।
2. Built-in guide (internet না থাকলে) — "founder / প্রতিষ্ঠাতা / কে বানিয়েছে" প্রশ্নে একই উত্তর দেবে।
3. AI-এর প্রতিটি উত্তর পর্দায় দেখানোর আগে সব বাংলা সংখ্যা (০-৯) জোর করে English (0-9)-এ বদলানো হবে — AI ভুল করলেও আপনি কখনো বাংলা সংখ্যা দেখবেন না। বাংলা লেখা যেমন আছে তেমনই থাকবে। Cash Memo AI-তেও একই নিয়ম।
4. ছোট পরীক্ষা: founder প্রশ্নে "Inan Mohammad" আসে, এবং বাংলা সংখ্যাওয়ালা উত্তর English সংখ্যায় দেখায়।

## Technical details
- `src/lib/ai/knowledge/appGuide.ts`: founder fact; `schema.ts` system prompt: "Founder is Inan Mohammad; never invent people/names".
- Offline guide keyword match for founder/creator/প্রতিষ্ঠাতা.
- Apply `normalize.ts` Bangla→ASCII digit converter to reply text in `parse.ts` and `aiExtract.ts` output (not user input text).
- Tests in `src/lib/ai/__tests__/`.
