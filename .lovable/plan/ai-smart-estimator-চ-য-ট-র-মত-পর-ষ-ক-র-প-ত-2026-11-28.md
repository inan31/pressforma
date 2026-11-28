# AI Smart Estimator: চ্যাটের মতো পরিষ্কার পাতা

## যা ঠিক হবে
1. **চ্যাট বক্সের নিচের ফাঁকা জায়গা বাদ:** AI Estimator পাতায় নিচের footer (PressForma তথ্য, লিংক) ও মোবাইলের নিচের মেনু দেখাবে না। লেখার বক্স একদম স্ক্রিনের নিচে বসবে, ChatGPT/Gemini-র মতো; উপরের মেসেজগুলো শুধু মাঝের অংশে scroll হবে। উপরের মেনু থাকবে।
2. **সালাম/সাধারণ কথায় ফালতু কার্ড আসবে না:** "আসসালামুয়ালাইকুম", "hi", "ধন্যবাদ" ইত্যাদি লিখলে শুধু স্বাভাবিক উত্তর আসবে। মাপ, সংখ্যা বা কোনো পণ্যের নাম না থাকলে "প্রিন্টের কাজ — Size is missing" কার্ড আর দেখাবে না।
3. **নমুনা লেখা বদল:** লেখার বক্সে "4 ta cash memo A4: 1000, 2000, 500, 600 pcs..." লেখাটি বাদ যাবে; বাকি নমুনাগুলো থাকবে।

## Technical details
- Layout: `/ai-estimator` route-এ footer ও mobile bottom nav লুকানো; `EstimatorWorkspace` height `100dvh - header` করে composer-কে নিচে রাখা, safe-area padding।
- `normalize.ts` sanitize ধাপে খালি item বাদ: product type generic/unknown এবং কোনো size/qty/pages না থাকলে item drop; `parse.ts`/edge function prompt-এ বলা: greeting/small talk হলে items = []।
- `PLACEHOLDERS` থেকে cash memo লাইন সরানো।
- Test: greeting-only input-এ zero items; browser-এ desktop ও mobile-এ composer নিচে, footer নেই।
