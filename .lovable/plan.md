## Phase 1 Finish (remaining ~20%)

বর্তমান অবস্থা: Calculator, imposition engine, SVG visualizer, Job Card PDF — সব কাজ করছে। শেষ ১-২টা গ্যাপ পূরণ করে Phase 1 ক্লোজ করব, তারপর Phase 2 শুরু।

### কাজের তালিকা

**1. Layout PDF আলাদা করা**
- এখন "Download Layout" আর "Download Job Card" দুইটাই একই PDF ফেরত দিচ্ছে।
- `downloadLayoutPDF()` যোগ — landscape A4, পুরো পেজজুড়ে বড় SVG-style layout (pieces + gripper + dimension labels + ruler ticks), নিচে এক লাইন summary।
- `downloadJobCardPDF()` শুধু portrait A4 spec sheet — কোনো diagram নয়, শুধু টেবিল।

**2. Calculator UX পলিশ**
- ভুল ইনপুট (cut > sheet, qty ≤ 0, gripper > sheetH) এ inline error message।
- "Reset" button যোগ।
- Result panel এ একটা ছোট "Sheet utilization" bar (used area / plate area)।
- Mobile এ input panel collapsible — calculate এর পর result আগে স্ক্রল হবে।

**3. Home পেজ ছোট আপডেট**
- ৩টা feature card এ "Phase 2/3 এ আসছে" badge সঠিকভাবে দেখানো।
- নিচে একটা "How it works" ৩-স্টেপ section (Input → Calculate → Download)।
- Footer-এ contact (+8801349241386) + © PressForma।

**4. /login সহ পুরোনো routes পরিষ্কার**
- ব্যবহারকারী এখন `/login` এ — সেটা NotFound এ যাচ্ছে। NotFound এ একটা "Go to Calculator" CTA যোগ যাতে stuck না হয়।
- পুরোনো `index.html` meta tags (Sun Printing brand) → PressForma এ আপডেট, OG image সরানো।

**5. QA পাস**
- বিভিন্ন input combination test: visiting card 1000, medicine box 500, custom sheet, very large piece (waste warning), unit=cm।
- Bilingual toggle (BN/EN) সব জায়গায় ঠিকভাবে render হচ্ছে কিনা।
- Mobile viewport (375px) এ overflow নাই কিনা।
- PDF দুইটাই খুলে দেখা — text clipping, alignment।

### ডেলিভারেবল
- দুইটা আলাদা PDF (Layout landscape + Job Card portrait)
- পরিষ্কার validation + reset
- পুরোপুরি PressForma-branded shell
- Phase 1 closed ✅ → Phase 2 (Spine Calculator) এর জন্য আপনার approval চাইব

কোনো নতুন dependency লাগবে না, কোনো DB migration লাগবে না।
