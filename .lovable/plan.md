# মোবাইলে আসল SMS কোড চালু (24BulkSMSBD)

## এখনকার অবস্থা (আজ পরীক্ষা করা)
- আগে এরর ছিল: "Please contact our support for add sender id" — এখন আর এটা আসছে না, মানে Sender ID চালু হয়েছে।
- এখন নতুন এরর আসছে: **"Please verify account."** — অর্থাৎ ওদের দিকে অ্যাকাউন্ট যাচাই (NID/কাগজ বা অ্যাডমিন অনুমোদন) এখনো বাকি। এজন্য টেস্ট SMS যায়নি।
- হোয়াইটলিস্ট বন্ধ হয়েছে কিনা নিশ্চিত বলা যাচ্ছে না — অ্যাকাউন্ট যাচাই না হওয়া পর্যন্ত ওদের সার্ভার এর আগেই আটকে দিচ্ছে।

## ওদেরকে WhatsApp-এ যা পাঠাবেন
"ভাই, Customer ID 1737। Sender ID চালু হয়েছে ধন্যবাদ। এখন API দিয়ে পাঠালে আসছে 'Please verify account.' অনুগ্রহ করে অ্যাকাউন্টটা verify করে দিন, কোনো কাগজ লাগলে বলুন। আর IP Whitelist বন্ধ (Allow all IP) রাখবেন, কারণ আমাদের সার্ভারের নির্দিষ্ট IP নেই।"

## ওরা ঠিক করার পর যা বানাব
1. SMS কোম্পানির চাবি নিরাপদ জায়গায় রাখা (অ্যাপের কোডে না)।
2. বাংলাদেশের নম্বরে (+880) আসল ৬ সংখ্যার কোড যাবে — নতুন অ্যাকাউন্ট, পাসওয়ার্ড ভুলে গেলে, আর "আমার প্রোফাইল"-এ মোবাইল যাচাই।
3. কোড ৫ মিনিট চলবে, ৫ বার ভুল দিলে বাতিল, আবার পাঠাতে ৬০ সেকেন্ড অপেক্ষা, একটা নম্বরে দিনে সীমিত বার — যাতে কেউ SMS খরচ বাড়াতে না পারে।
4. একটা নম্বর যাচাই হলে সেটা দিয়ে আর নতুন ট্রায়াল নেওয়া যাবে না।
5. বিদেশের নম্বরে আগের মতো "ইমেইল ব্যবহার করুন" বার্তা — খরচ শূন্য।
6. একবার আপনার নম্বরে আসল কোড পাঠিয়ে পুরোটা পরীক্ষা করব।

## Technical details
- Secrets: `SMS_PROVIDER=24bulksmsbd`, `BULKSMS_CUSTOMER_ID`, `BULKSMS_API_KEY` (key was pasted in chat; store via secret, never in code).
- `phone-auth` edge function: `send_code` → POST https://www.24bulksmsbd.com/api/smsSendApi (customer_id, api_key, message, mobile_no as local 01XXXXXXXXX); non-880 → `sms_not_ready`.
- New table `phone_otps` (phone_key, purpose, code_hash, expires_at, attempts, sent_at), service-role only RLS; rate limits per phone and per IP.
- `verify_code` sets `profiles.phone_verified_at`; signup/trial blocks reuse of a verified phone_key; `reset_password` requires a fresh verified code.
- Treat any non-success provider response as failure and show a friendly message.
