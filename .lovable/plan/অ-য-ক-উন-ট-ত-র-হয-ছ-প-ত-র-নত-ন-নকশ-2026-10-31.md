# "অ্যাকাউন্ট তৈরি হয়েছে" পাতার নতুন নকশা

## ধাপ ১ — আগে ছবি বানিয়ে দেখানো
নতুন নকশার একটা পরিষ্কার ছবি বানিয়ে আপনাকে দেখাব। আপনি "ঠিক আছে" বললে তবেই পাতায় বসাব।

## নতুন নকশা কেমন হবে
- **উপরে:** বড় সবুজ গোল টিক চিহ্ন, তার পেছনে হালকা সবুজ আভা।
- **শিরোনাম:** "অভিনন্দন!" বড় গাঢ় লেখায়। নিচের লাইনে "আপনার অ্যাকাউন্ট তৈরি হয়েছে"।
- **ছোট ব্যাখ্যা:** গাঢ় রঙে লেখা, যেন সহজে পড়া যায়: "ইমেইল বা মোবাইল নম্বর আর পাসওয়ার্ড দিয়ে লগইন করুন"।
- **বড় বোতাম:** সবুজ "সাইন ইন পাতায় যান →"।
- **ইমেইলের অংশ:** মোটা দাগের আলাদা বক্স, হালকা নীল পটভূমি।
  - বাঁয়ে বড় ইমেইল চিহ্ন।
  - শিরোনাম "ইমেইল যাচাই (ইচ্ছা হলে)" গাঢ় লেখায়।
  - ইমেইল ঠিকানাটা আলাদা লাইনে, মোটা অক্ষরে।
  - "যাচাইয়ের লিংক পাঠানো হয়েছে" গাঢ় রঙে (এখনকার মতো ফ্যাকাশে নয়)।
  - "মেইল পাননি? Spam / Promotions ফোল্ডার দেখুন" স্পষ্ট রঙে।
  - "আবার পাঠান" বোতাম পরিষ্কার রঙে, গোনা চলার সময়ও লেখা স্পষ্ট পড়া যাবে।

## হিসাব/কাজে কোনো পরিবর্তন নেই
লিংক পাঠানো, আবার পাঠানো, সাইন ইনে যাওয়া — সব আগের মতো; শুধু চেহারা বদলাবে।

## Technical details
- Step 1: generate mockup with imagegen (premium, Bangla text) to /mnt/documents/register_success_mockup.png; show it and wait for approval.
- Step 2: restyle the post-registration success block in `src/pages/Register.tsx` using semantic tokens (foreground instead of muted-foreground, border-2 for email card, primary/10 bg). New fixed strings added to autoTxDict and all `src/lib/tx/*.json`; run coverage tests; Playwright screenshot.
