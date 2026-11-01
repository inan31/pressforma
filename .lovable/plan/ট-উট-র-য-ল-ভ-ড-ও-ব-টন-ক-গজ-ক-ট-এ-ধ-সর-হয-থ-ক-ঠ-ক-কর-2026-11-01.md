# টিউটোরিয়াল ভিডিও বাটন — কাগজ কাটিং-এ ধূসর হয়ে থাকা ঠিক করা

## যা দেখা গেছে
- ডাটাবেসে কাগজ কাটিং-এর ৩টি ভিডিও ঠিকমতো সংরক্ষিত আছে (আজ 13:00 UTC)।
- সবার জন্য পড়ার অনুমতিও খোলা আছে।
- আমার পরীক্ষায় (সাইন ইন করে /cutting) বাটন লাল ও চালু দেখা গেছে — কিন্তু আপনার স্ক্রিনে ধূসর। মানে কোনো কোনো সময়ে বাটন পুরোনো "ফাঁকা" অবস্থায় আটকে থাকছে (যেমন পাতা আগে খোলা ছিল, নেট একবার আটকে গেছে, বা ফাঁকা ফল আগে এসে পরে আসা ফল চাপা পড়েছে)।
- লাইভ সাইটে (sunprinting.lovable.app ও pressforma.online) টিউটোরিয়ালের কাজ এখনো পাবলিশ হয়নি — ওখানে দেখতে হলে Publish লাগবে।

## যা করব
1. বাটন কখনো স্থায়ীভাবে ধূসর থাকবে না:
   - পাতা খুললে, ট্যাবে ফিরে এলে এবং নেট ফিরলে আবার ভিডিও তালিকা আনবে।
   - আনতে ব্যর্থ হলে ২-৩ বার আপনা-আপনি আবার চেষ্টা করবে।
   - একসাথে দুটো আনার অনুরোধ গেলে শুধু সর্বশেষ ফলটাই ধরবে, পুরোনো ফাঁকা ফল নতুনটাকে চাপা দেবে না।
2. ভিডিও লোড হওয়ার আগেও বাটন চাপা যাবে; চাপলে সঙ্গে সঙ্গে আবার আনবে, তালিকা দেখাবে, আর সত্যিই ভিডিও না থাকলে "এখনো ভিডিও যোগ হয়নি" লেখা দেখাবে।
3. Admin-এ ভিডিও সংরক্ষণ হলে খোলা সব পাতায় সাথে সাথে নতুন তালিকা দেখাবে।
4. পরীক্ষা: বাংলা ভাষায়, আপনার স্ক্রিনের মাপে, সাইন ইন করে /cutting খুলে বাটন লাল কি না, চাপলে ৩টি ভিডিও দেখায় কি না, একটা ভিডিও চালু হয় কি না — ছবি তুলে নিশ্চিত করব।
5. শেষে লাইভ সাইটে দেখার জন্য Publish করার কথা মনে করিয়ে দেব।

## Technical details
- `src/components/TutorialButton.tsx`: request-id guard so stale responses are ignored; retry with backoff on error; refetch on `focus`, `visibilitychange`, `online`; keep button enabled while loading and refetch on click; empty-state text in dialog (add autoTxDict entry + tx/*.json so coverage tests pass).
- Broadcast a `tutorials-updated` window event (plus `storage` event for other tabs) from `TutorialManager` after save; button listens and refetches.
- Verify with Playwright (bn language, 1016px viewport, signed-in session); run englishCoverage/langCoverage tests.
