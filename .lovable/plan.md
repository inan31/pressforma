# মোবাইল SMS যাচাই + ইমেইল/মোবাইল দিয়ে লগইন + কর্মচারী পাতা ঠিক করা

## আপনার প্ল্যান কেমন?
ভালো প্ল্যান। একবার মোবাইল যাচাই = একজন মানুষ একবার ট্রায়াল। এরপর সব কাজ ইমেইলে চলবে। দশটা Gmail খুলেও লাভ হবে না, কারণ প্রতিবার নতুন সিম লাগবে।

## ১. অ্যাকাউন্ট খোলা (রেজিস্ট্রেশন)
- দেশ বাছলেই কোড নিজে থেকে বসে যায় (বাংলাদেশ → +880) — এটা আগে থেকেই আছে। মানুষকে কোড মনে রাখতে হবে না, শুধু নিজের নম্বর লিখবে (যেমন 01850...)। শুরুর 0 থাকলে নিজে থেকে বাদ যাবে।
- ফর্ম পূরণের পর মোবাইলে ৬ সংখ্যার কোড যাবে। কোড লিখলে অ্যাকাউন্ট খুলবে আর ট্রায়াল শুরু হবে।
- "আবার কোড পাঠান" বোতাম (৬০ সেকেন্ড পর পর, দিনে সর্বোচ্চ ৫ বার, যেন কেউ খরচ বাড়াতে না পারে)।
- যে নম্বরে আগে অ্যাকাউন্ট আছে, সেটা দিয়ে নতুন অ্যাকাউন্ট খোলা যাবে না।
- ইমেইলে একটা যাচাইয়ের লিংকও যাবে, তবে সেটা না চাপলেও কাজ চলবে। যতদিন ইমেইল যাচাই হয়নি, ঘণ্টির নোটিশে "আপনার ইমেইল যাচাই করুন" দেখাবে।

## ২. প্রবাসী বা যাদের নম্বর নেই
- প্রবাসী যে দেশে আছেন, সেই দেশের নম্বর দিলেই হবে — Twilio প্রায় সব দেশে SMS পাঠায়। দেশের তালিকা থেকে সেই দেশ বাছলেই কোড বসবে।
- যাদের কোনো নম্বরই নেই: "আমার নম্বর নেই" চাপবে। শুধু ইমেইল যাচাই করে অ্যাকাউন্ট খুলবে, কিন্তু আটকে থাকবে, লেখা আসবে "WhatsApp/ইমেইলে যোগাযোগ করুন"। আপনি দেখে Admin থেকে চালু করবেন। এতে আসল মানুষ বাদ পড়বে না, আর প্রতারক সহজে ঢুকতে পারবে না।

## ৩. লগইন (Facebook-এর মতো)
- এক ঘরেই ইমেইল অথবা মোবাইল নম্বর + পাসওয়ার্ড।
- মোবাইল লিখলে দেশ বাছার ছোট ঘর থাকবে (আগে থেকে আপনার দেশ বসানো)।

## ৪. পাসওয়ার্ড ভুলে গেলে
- দুই বোতাম: "ইমেইলে লিংক পাঠান" অথবা "মোবাইলে কোড পাঠান"।
- কোড দিলে নতুন পাসওয়ার্ড দেওয়ার পাতা খুলবে।

## ৫. Admin → ব্যবহারকারী
- প্রত্যেকের পাশে দুই চিহ্ন: "মোবাইল যাচাই হয়েছে / হয়নি" আর "ইমেইল যাচাই হয়েছে / হয়নি"।
- তালিকায় ইমেইলের নিচে মোবাইল নম্বর দেখাবে — মোবাইল ও কম্পিউটার দুইভাবেই পরিষ্কার।
- মোবাইল নম্বর দিয়ে খুঁজলে সদস্য পাওয়া যাবে (0 দিয়ে বা +880 দিয়ে, দুইভাবেই)।
- আপনি নিজে নতুন ব্যবহারকারী বানালে কোনো SMS লাগবে না, আগের মতোই সরাসরি চালু।
- "ব্যবহারকারীর আবেদন" অংশ থাকবে, শুধু "নম্বর নেই" যারা — তাদের জন্য। আমার পরামর্শ এটা রাখা।

## ৬. কর্মচারী পাতা (মোবাইলে পুরো দেখা)
- মোবাইলে কর্মচারীর পুরো নাম আর তালিকার প্রতিটা লেখা কাটা না পড়ে পুরো দেখাবে, দরকারে দুই লাইনে ভাঙবে।

## যা বদলাবে না
- পুরোনো সদস্যরা আগের মতো ইমেইলে ঢুকবেন; তাদের মোবাইল যাচাই চাওয়া হবে না।
- হিসাব, দাম, ব্যাকআপ — কিছুই বদলাবে না।

## আপনার কাছ থেকে যা লাগবে
- বাংলাদেশি SMS কোম্পানির নাম (যেমন SSL Wireless, BulkSMSBD, Alpha SMS) আর তাদের API key / sender ID।
- Twilio সংযোগ (একটা কার্ড আসবে, চাপলেই হবে) আর Twilio-র পাঠানোর নম্বর।
- এগুলো না দেওয়া পর্যন্ত বাকি সব বানিয়ে রাখব; কোড পাঠানো চালু হবে key পেলেই।

## Technical details
- Table `phone_verifications` (user_id, phone_e164, code_hash, purpose signup|reset|login, expires_at, attempts, sent_count_day); `profiles.phone_e164` unique among verified + `phone_verified_at`; GRANTs + RLS, writes service-role only.
- Edge functions: `otp-send` (rate limits, +880 → BD gateway, else Twilio via connector gateway), `otp-verify` (5 tries, 5-min expiry; on signup sets phone_verified_at and starts trial), `phone-login` (resolves verified phone → signs in server-side; never exposes emails to anon), `phone-reset` (verify code then set password via admin API).
- Self sign-up trial start moves from email confirmation to phone verification; email confirmation becomes optional (configure_auth only after confirming), reminder kind `email_unverified` via lib/reminders.
- Phone normalisation helper (strip leading 0, spaces, add dial) with tests; admin search matches normalised phone.
- Staff page: wrap/break text instead of truncate on small screens.
- Tests: normalisation, one-phone-one-account, resend limit, reminder.
