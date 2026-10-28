# কুইক কাজ, নোটিশ ও রিমাইন্ডার গোছানো

## আপনার প্রশ্নের উত্তর (এখন যেভাবে চলে)
- **নোটিশ:** নিজে থেকে মোছে না। শেষের তারিখ দিলে সেই দিনের পর সদস্যরা আর দেখে না। আপনার তালিকায় পুরোনোগুলো থেকে যায়, আপনি হাতে মুছতে বা বন্ধ করতে পারেন। আপনার পাতায় ১০টা করে দেখায়, তারপর "আরও দেখুন"।
- **সদস্যের ঘণ্টা আইকন:** শুধু শেষ ৩০টা নোটিশ আনে, ৫টা দেখায়। তাই অনেক জমলেও ফোন ধীর হবে না।
- **রিমাইন্ডার:** এগুলো জমা থাকা বার্তা নয়। সদস্যের এখনকার অবস্থা (ট্রায়াল শেষ, মেয়াদ শেষ হচ্ছে ইত্যাদি) দেখে তখনই তৈরি হয়। অবস্থা বদলালে নিজে থেকেই চলে যায়, তাই মুছতে হয় না।
- **সদস্যের প্রোফাইলে:** "নোটিশ" ভাগে এখন শুধু নতুন নোটিশ লেখা যায়। তাকে আগে কী কী পাঠানো হয়েছে আর সে পড়েছে কি না, সেই তালিকা নেই।

## যা বদলানো হবে
1. **কুইক কাজের সময় ঘর**
   - "আজ" আর "কাল" বাটন বাদ।
   - তারিখ আর সময় পাশাপাশি থাকবে। "ঠিক আছে" বাটন নিচে পুরো চওড়ায় যাবে, পর্দার বাইরে কাটা পড়বে না।
   - "সময় মুছুন" ছোট লেখা হিসেবে থাকবে, শুধু সময় বসানো থাকলে দেখাবে।
2. **রিমাইন্ডার তালিকা (অ্যাডমিন)**
   - প্রত্যেক সদস্যের পাশের WhatsApp বাটন বাদ। উপরের লেখা থেকে "WhatsApp-এও পাঠাতে পারেন" কথাটাও বাদ।
   - প্রথমে ১০ জন দেখাবে, তারপর "আরও দেখুন (বাকি X জন)"।
3. **সদস্যের ঘণ্টা আইকন**
   - ৫টার বেশি থাকলে নিচে "আরও দেখুন" বাটন আসবে, সর্বোচ্চ ৩০টা পর্যন্ত। পুরোনোগুলো আনা হবে না, তাই চাপ পড়বে না।
4. **সদস্যের প্রোফাইল → নোটিশ ভাগ**
   - নতুন অংশ "এই সদস্য যা পেয়েছে": যে নোটিশগুলো সে দেখতে পায় (সবার জন্য, তার অঞ্চলের জন্য বা শুধু তার জন্য), প্রতিটার পাশে "পড়েছে / পড়েনি"।
   - তার এখনকার রিমাইন্ডার (যদি থাকে) উপরে দেখাবে।
   - ১০টা করে, তারপর "আরও দেখুন"।

## যা বদলাবে না
- নোটিশ নিজে থেকে মুছে যাবে না। আগের মতো শেষের তারিখ দিয়ে লুকানো বা হাতে মোছা যাবে।
- কোনো হিসাব বা পুরোনো ডেটা বদলাবে না।

## Technical details
- `src/pages/QuickTasks.tsx` DuePicker: remove day(0)/day(1) buttons; layout `grid-cols-2` for date/time, full-width confirm button below.
- `src/pages/admin/NoticeManager.tsx` reminder list: remove WhatsApp button, `wa`/`msg` code and helper text; add `more` state with 10-step pagination.
- `src/components/NoticeCenter.tsx`: replace `items.slice(0,5)` with expandable count (5 → all loaded, max 30).
- `src/components/admin/MemberDetail.tsx` notice pane: new `MemberNoticeHistory` reading `notices` (filtered via audience/target_ids/region, same rule as notice_visible) and `notice_reads` for that user (admin read policy to be verified; add admin SELECT policy on notice_reads if missing), plus `reminderFor(member)`.
- Add new Bangla labels to autoTxDict; keep englishCoverage test passing.
