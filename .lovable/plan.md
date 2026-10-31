# Telnyx-এর SMS হিসাব কোথায় দেখবেন

## এখনই Telnyx-এ নিজে যা দেখতে পারবেন
- **কত টাকা বাকি আছে:** উপরে ডানদিকে নিজের নামে চাপুন, সেখানে "Available balance" দেখাবে। অথবা বাম মেনুতে Billing, তারপর Overview।
- **কয়টা মেসেজ গেছে:** বাম মেনুতে Reporting (কিংবা Messaging, তারপর Message Detail Records)। প্রতিটা মেসেজ, কোন নম্বরে গেছে, কত খরচ হয়েছে, সব দেখা যাবে।
- **লিমিট:** Telnyx-এ মেসেজের নির্দিষ্ট সংখ্যার কোনো লিমিট নেই। যত টাকা থাকবে তত মেসেজ যাবে, টাকা শেষ হলে বন্ধ। চাইলে Messaging Profile-এর Outbound settings-এ "Spend limit" দিয়ে দৈনিক খরচের সর্বোচ্চ সীমা বসাতে পারেন।
- **কত ভরবেন:** দেশভেদে প্রতিটা মেসেজের দাম আলাদা। কয়েকটা কোড পাঠানোর পর Reporting-এ আসল খরচ দেখে ঠিক করা ভালো। শুরুতে অল্প ($5–10) রাখুন।

(মেনুর নাম Telnyx মাঝেমধ্যে বদলায়। কিছু খুঁজে না পেলে স্ক্রিনশট দিন, আমি দেখিয়ে দেব।)

## চাইলে অ্যাপেই হিসাব (প্রস্তাব)
Admin প্যানেলে ছোট একটা "SMS হিসাব" অংশ যোগ করা যায়:
- আজ, এই মাসে এবং মোট কয়টা কোড পাঠানো হয়েছে, বাংলাদেশ (24BulkSMS) আর বিদেশ (Telnyx) আলাদা করে।
- কোন দেশে কয়টা গেছে।
- Telnyx-এ এখন কত টাকা বাকি আছে (সরাসরি Telnyx থেকে এনে দেখানো)।

## Technical details
- Count from phone_otps grouped by provider (derive from phone_key/country; add a `provider` column going forward).
- New admin-control action `sms-stats` (server role check) that also calls Telnyx GET /v2/balance with TELNYX_API_KEY.
- New admin tab card; translations added for coverage tests.
