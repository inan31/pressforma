# প্ল্যান পাতা ঠিক করা + হোমে প্রশ্ন-উত্তর ও ভিডিও

## আসল সমস্যা (পরীক্ষা করে পাওয়া)
প্ল্যানের নতুন লেখা (পুরো অ্যাপ ৫০০, বাজারদর ৫০০, Full App Access $6) ঠিকই সেভ আছে। কিন্তু লগইন না করা দর্শক প্ল্যান পড়তে গেলে সার্ভার "অনুমতি নেই" বলে আটকে দিচ্ছে (আগের নিরাপত্তা বদলের পার্শ্বফল)। তাই:
- বাংলাদেশ ট্যাবে কোনো প্ল্যান আসছে না, শুধু "WhatsApp-এ যোগাযোগ করুন"।
- International ট্যাবে পুরোনো নমুনা "Monthly / Yearly" আর "Bill yearly / monthly" বোতাম দেখাচ্ছে।

হোমের নিচে প্রশ্ন-উত্তর আর ভিডিও অংশ বানানো আছে, কিন্তু একটাও প্রশ্ন বা ভিডিও যোগ করা নেই, তাই অংশটা লুকিয়ে আছে।

## যা করা হবে
1. **প্ল্যান সবার জন্য দেখা যাবে:** চালু প্ল্যান যেকোনো দর্শক পড়তে পারবে; শুধু অ্যাডমিন বন্ধ প্ল্যানও দেখবে। এতে বাংলাদেশে ২টা আর International-এ ১টা নতুন প্ল্যান দেখাবে।
2. **Yearly পুরোপুরি বাদ:** পুরোনো নমুনা Monthly/Yearly প্ল্যান আর "Bill yearly / Bill monthly" বোতাম মুছে ফেলা হবে, যাতে আর কখনো ফিরে না আসে।
3. **হোমের নিচে প্রশ্ন-উত্তর:** ৮টা প্রশ্ন-উত্তর (বাংলা + ইংরেজি) যোগ হবে, যেমন: অ্যাপটা কী, কারা ব্যবহার করবে, ফ্রি ট্রায়াল, দাম, টাকা কীভাবে দেব, মোবাইলে চলে কিনা, আমার তথ্য নিরাপদ কিনা, ব্যাকআপ। অ্যাডমিনের হোম অংশ থেকে পরে বদলানো যাবে।
4. **একটা নমুনা ভিডিও:** দেখতে কেমন লাগে বোঝার জন্য একটা ইউটিউব ভিডিও লিংক বসানো হবে; পরে অ্যাডমিন থেকে নিজের ভিডিও দিয়ে বদলাবেন।
5. **নিজে পরীক্ষা:** লগইন ছাড়া প্ল্যান পাতা (দুই ট্যাব) আর হোমের নিচের অংশ খুলে ছবি তুলে মিলিয়ে দেখা হবে।

শেষে লাইভ সাইটে দেখতে "Publish" চাপতে হবে।

## Technical details
- Migration: drop policy "Anyone reads enabled plans"; create `anon, authenticated` SELECT `using (enabled)` and a separate authenticated admin SELECT `using (has_role(auth.uid(),'admin'))`. Root cause: anon lacks EXECUTE on `has_role`, so the combined OR expression errors (`42501`).
- `src/lib/plans.ts`: remove the Monthly/Yearly `PLANS` fallback (empty list instead); `planById` fallback handles empty list. Check Checkout/Register usages of `PLANS`/`planById`.
- `src/pages/Plans.tsx`: remove `cycle`/`hasBoth`/bill toggle.
- Data insert (run_sql) into `home_content`: 8 `kind='faq'` rows + 1 `kind='video'` row, enabled, sort_order set.
- Record in AGENTS.md: public-read policies must not call `has_role` for anon.
