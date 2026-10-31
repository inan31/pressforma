# ছবির নকশাটাই "অ্যাকাউন্ট তৈরি হয়েছে" পাতায় বসানো

অনুমোদিত ছবির মতো করে পাতাটা সাজানো হবে:

- বড় সবুজ গোল টিক, পেছনে হালকা সবুজ আভা।
- "অভিনন্দন!" বড় গাঢ় লেখা, নিচে আলাদা লাইনে "আপনার অ্যাকাউন্ট তৈরি হয়েছে"।
- গাঢ় রঙে: "ইমেইল বা মোবাইল নম্বর আর পাসওয়ার্ড দিয়ে লগইন করুন"।
- পুরো চওড়া সবুজ "সাইন ইন পাতায় যান →"।
- নিচে মোটা নীল দাগের বক্স, হালকা নীল পটভূমি: বাঁয়ে বড় ইমেইল চিহ্ন; ডানে "ইমেইল যাচাই (ইচ্ছা হলে)", ইমেইল ঠিকানা মোটা অক্ষরে, "যাচাইয়ের লিংক পাঠানো হয়েছে", "মেইল পাননি? Spam / Promotions ফোল্ডার দেখুন", আর নীল দাগের "আবার পাঠান (৩৭s)" বোতাম। সব লেখা গাঢ়, ফ্যাকাশে নয়।
- মোবাইলে ইমেইল চিহ্ন উপরে, লেখা নিচে চলে যাবে যাতে চাপাচাপি না হয়।

লিংক পাঠানো/আবার পাঠানোর কাজ আগের মতোই।

## Technical details
- `src/pages/Register.tsx` success block: rewrite markup with semantic tokens (success glow via `bg-success/15` ring, `text-foreground`, email card `border-2 border-primary bg-primary/5` or info token if present).
- `ResendEmailButton`: add optional `align="left"` / `tone` prop so the hint uses `text-foreground` and the button uses `border-primary text-primary`; default behaviour elsewhere unchanged.
- New fixed strings ("অভিনন্দন!", "আপনার অ্যাকাউন্ট তৈরি হয়েছে", "ইমেইল যাচাই (ইচ্ছা হলে)", "যাচাইয়ের লিংক পাঠানো হয়েছে", "মেইল পাননি? Spam / Promotions ফোল্ডার দেখুন") use the existing `l ?` English pattern; add to autoTxDict + all tx JSON if coverage test flags them; run both coverage tests; Playwright screenshot of the done state.
