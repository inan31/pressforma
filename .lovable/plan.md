# SMS কোড দিয়ে ফ্রি ট্রায়াল (একটা নম্বর = একবার ট্রায়াল)

## কীভাবে চলবে
1. নতুন মানুষ ইমেইল দিয়ে অ্যাকাউন্ট খোলে, তারপর মোবাইল নম্বর দেয়।
2. সেই নম্বরে ৬ সংখ্যার কোড যায় (৫ মিনিট চলে)। কোড মিললে ফ্রি ট্রায়াল শুরু।
3. যে নম্বরে আগে ট্রায়াল নেওয়া হয়েছে, সেটা দিয়ে আবার ট্রায়াল হবে না — লেখা আসবে "এই নম্বরে আগেই ট্রায়াল নেওয়া হয়েছে"।
4. বারবার কোড চেয়ে খরচ বাড়ানো ঠেকাতে: এক নম্বরে ১ মিনিটে একবার, দিনে সর্বোচ্চ ৫টা কোড।

## যাদের মোবাইল নম্বর নেই
- "আমার নম্বর নেই" বোতাম চাপবে। অ্যাকাউন্ট খুলবে, তবে আটকে থাকবে।
- পর্দায় লেখা: "WhatsApp বা ইমেইলে যোগাযোগ করুন, যাচাই করে চালু করে দেওয়া হবে"।
- Admin-এ তাদের পাশে "নম্বর যাচাই হয়নি" চিহ্ন; আপনি এক চাপে ট্রায়াল দিতে পারবেন।

## কোন দেশে কোন SMS
- বাংলাদেশ (+880): আপনার বাংলাদেশি SMS গেটওয়ে।
- বিদেশ: Twilio।
- Twilio-তে "SMS Pumping Protection" চালু করে, শুধু দরকারি দেশ খোলা রাখতে হবে — নইলে প্রতারকরা বিল বাড়িয়ে দিতে পারে।

## যা বদলাবে না
- পুরোনো সদস্য, Admin-এর বানানো অ্যাকাউন্ট, হিসাব-দাম — কিছুই বদলাবে না।

## আপনার কাছ থেকে যা লাগবে
- বাংলাদেশি গেটওয়ের নাম আর তাদের API key / sender ID।
- Twilio সংযোগ (একটা কার্ড দেখাব, সেখানে চাপলেই হবে) আর Twilio-র পাঠানোর নম্বর।

## Technical details
- Table `phone_verifications` (user_id, phone_e164, code_hash, expires_at, attempts, verified_at); unique verified phone across users. Service-role only access; GRANTs + RLS.
- Edge functions `send-otp` (rate limit, routes +880 to BD gateway, else Twilio via connector gateway) and `verify-otp` (hash compare, max 5 tries, then starts trial).
- Trial start moves from email-confirmation trigger to verified phone for new self sign-ups only; no-phone users stay on hold with flag `phone_skipped`.
- Admin member list badge + existing grant-trial action.
- Tests: one-number-one-trial, expiry, rate limit.
