# মোবাইল নম্বর দিয়ে লগইন ও পাসওয়ার্ড রিসেট (চেহারা এখনই, SMS পরে)

## এখনকার অবস্থা
- লাইভ সাইট (pressforma.online) পরীক্ষা হয়েছে: হোম, সাইন ইন, About, যোগাযোগ, প্ল্যান সব ঠিক খুলছে।
- মোবাইল দিয়ে লগইন আর মোবাইলে রিসেট কোড এখনো কোনো পাতায় দেখা যায় না।

## এখন যা বানানো হবে (পুরো চেহারা)
1. **সাইন ইন পাতা:** উপরে দুইটা ট্যাব — "ইমেইল" আর "মোবাইল নম্বর"। মোবাইলে দেশের কোড নিজে বসবে, তারপর নম্বর আর পাসওয়ার্ড।
2. **পাসওয়ার্ড ভুলে গেছি:** দুইটা পথ — "ইমেইলে লিংক পাঠান" আর "মোবাইলে কোড পাঠান"। মোবাইল বাছলে: নম্বর দিন → ৬ সংখ্যার কোডের ঘর → নতুন পাসওয়ার্ড। আবার পাঠাতে ৬০ সেকেন্ড অপেক্ষার ঘড়ি।
3. **নতুন অ্যাকাউন্ট:** নম্বর দেওয়ার পরে "কোড পাঠান" বোতাম আর কোডের ঘর। সিম না থাকলে আগের WhatsApp/ইমেইল ব্যবস্থা।
4. **আমার প্রোফাইল:** মোবাইলের পাশে "যাচাই হয়নি / যাচাই হয়েছে" চিহ্ন আর "যাচাই করুন" বোতাম (ইমেইলের মতোই)।
5. সব নতুন লেখা ১২টা ভাষাতেই অনুবাদ হবে।

## SMS চাবি আসার আগে কী হবে
- মোবাইলের সব ঘর আর বোতাম দেখা যাবে, কিন্তু কোড পাঠাতে চাইলে নরম বার্তা আসবে: "মোবাইলে কোড পাঠানো শীঘ্রই চালু হবে, এখন ইমেইল ব্যবহার করুন।"
- মোবাইল নম্বর + পাসওয়ার্ড দিয়ে লগইন এখনই চালু করা যাবে (যাদের প্রোফাইলে নম্বর আছে), কারণ এতে SMS লাগে না।
- চাবি দিলে শুধু পেছনের পাঠানোর অংশ জোড়া লাগবে, চেহারা বদলাতে হবে না।

## Technical details
- Phone login: Edge Function `phone-login` takes phone + password, matches profiles by phoneSearchKey (last 10 digits), signs in server-side and returns the session; email is never exposed to the browser. Rate-limited per phone via failed-attempt counter.
- OTP: Edge Function `phone-otp` with send/verify actions; until an SMS provider secret exists it returns `sms_not_ready`, which the UI shows as the friendly notice. Codes stored hashed with expiry when enabled.
- Reset via SMS: verify OTP → server sets new password with admin client.
- Account: verify button sets profiles.phone_verified_at after OTP.
- New labels added to autoTxDict and all lang tx files; englishCoverage and langCoverage tests kept passing.
