# কাস্টমার অংশ লুকানো + নতুন SEO অংশের ডিজাইন

## ১. "যারা আমাদের সেবা নিয়েছে" লুকানো
- হোমপেজের "বিশ্বাস ও সম্পর্ক — যারা আমাদের সেবা নিয়েছে" অংশটা আর দেখাবে না।
- "আমাদের কাস্টমার" পাতা আর মেনু/ফুটারের লিংকও লুকানো থাকবে।
- কিছুই মুছব না — কাস্টমারের নাম, লোগো, লেখা সব আগের মতো থাকবে। পরে বললে এক জায়গায় চালু করলেই হুবহু আগের মতো ফিরে আসবে।

## ২. "Printing Press Cost Calculator & Quotation Software" অংশের নতুন ডিজাইন
- গাঢ় নেভি পটভূমি (লোগোর রঙ), উপরে টিল রঙের ছোট লেবেল, বড় সাদা শিরোনাম, নিচে সোনালি/টিল রঙে বাংলা শিরোনাম।
- বাংলা আর ইংরেজি অনুচ্ছেদ পাশাপাশি দুই কলামে (মোবাইলে উপর-নিচে), মাঝে পাতলা দাগ।
- তিনটা কার্ড: প্রতিটায় রঙিন আইকন (হিসাব, কাটিং, কোটেশন), উপরে CMYK রঙের মোটা দাগ, হালকা ছায়া; মাউস নিলে সামান্য উপরে ওঠে।
- কার্ডের নিচে ছোট ছোট শব্দের চিপ: Offset Printing, Book Printing Cost, Box Printing Cost, Paper Cutting, Imposition, Packaging।
- লেখা (SEO শব্দ) একই থাকবে, শুধু দেখতে সুন্দর হবে।

## Technical details
- Home.tsx: `SHOW_CUSTOMERS = false` constant gating the customers section; App.tsx `/our-customers` route redirects to `/` and nav/footer links hidden behind same flag (shared in a small config file).
- SEO section restyled with existing tokens (navbar/primary/accent, info-* invariant light tokens), lucide icons, no hardcoded colors.
