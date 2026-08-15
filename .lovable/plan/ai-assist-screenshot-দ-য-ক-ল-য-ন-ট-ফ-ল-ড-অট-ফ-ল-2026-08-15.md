# AI Assist — screenshot দিয়ে ক্লায়েন্ট ফিল্ড অটো-ফিল

কোটেশনের Client (To) সেকশনে একটা **AI Assist** বাটন আসবে। স্ক্রিনশট (এক বা একাধিক) দিলে অথবা কাস্টমারের মেসেজ পেস্ট করলে AI পড়ে Name, Company, Phone, Address, Email আলাদা করে বের করে ফর্মে বসিয়ে দেবে।

## ব্যবহারকারীর ফ্লো
1. Client (To) হেডারে "AI Assist" বাটন → ছোট ডায়ালগ খুলবে।
2. ডায়ালগে: ছবি আপলোড/ড্র্যাগ (একাধিক), অথবা paste (Ctrl+V স্ক্রিনশট সরাসরি ধরবে), অথবা টেক্সট বক্সে কাস্টমারের মেসেজ পেস্ট।
3. "Extract" চাপলে লোডিং → ফলাফল একটা প্রিভিউ টেবিলে দেখাবে (Name / Company / Phone / Address / Email), প্রতিটার পাশে চেকবক্স।
4. "Apply" চাপলে শুধু চেক করা ফিল্ডগুলো ফর্মে বসবে; বাকিটা অপরিবর্তিত। ভুল হলে হাতে এডিট করা যাবে (আগের মতোই)।

## আচরণের নিয়ম
- বাংলা ও ইংরেজি দুটোই বুঝবে; যেভাবে লেখা আছে সেভাবেই রাখবে (অনুবাদ করবে না)।
- ফোন নম্বর পরিষ্কার করবে: `+880`/`০১৭...` → `01XXXXXXXXX` স্ট্যান্ডার্ড ফর্ম্যাট, বাংলা সংখ্যা ইংরেজিতে।
- না পেলে ফিল্ড খালি থাকবে — আন্দাজে কিছু বানাবে না।
- শুধু এই ৫টা ফিল্ড; লাইন আইটেম বা দাম টানবে না।
- Error (rate limit / credit) হলে ডায়ালগে পরিষ্কার মেসেজ, ফর্ম নষ্ট হবে না।

## টেকনিক্যাল
- নতুন backend function `extract-client` (Lovable Cloud edge function): ইমেজ base64 + optional টেক্সট নেয়, Lovable AI Gateway-এ `google/gemini-3.6-flash` মাল্টিমোডাল কল করে structured JSON (`name, company, phone, email, address`) ফেরত দেয়। API key সার্ভার-সাইডেই থাকবে; CORS + zod ভ্যালিডেশন।
- ফ্রন্টএন্ড: `src/components/quotation/AiAssistDialog.tsx` (আপলোড, paste হ্যান্ডলার, প্রিভিউ, apply) + `src/lib/quotation/aiExtract.ts` (invoke + phone normalize)।
- `src/pages/Quotation.tsx`-এ Client সেকশনের `action` স্লটে বাটন যোগ, `updateClient` দিয়ে ভ্যালু বসবে।
- ছবি ক্লায়েন্টেই রিসাইজ/কমপ্রেস (max ~1600px, JPEG) করে পাঠানো হবে যাতে দ্রুত হয়।
- PDF, terms, signature, totals — কিছুই পাল্টাবে না।
