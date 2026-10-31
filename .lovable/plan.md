# রেজিস্ট্রেশনে মোবাইল কোড ঠিকমতো চালু করা

## এখন যা আছে (দেখা হয়েছে)
- রেজিস্ট্রেশন ফর্মে "কোড পাঠান" আর "কোড লিখুন" বক্স আছে, আর SMS যাচ্ছে।
- কিন্তু কোড না মিলিয়েও "অ্যাকাউন্ট খুলুন" চাপা যায়। কোড মিললেও নতুন অ্যাকাউন্টে "মোবাইল যাচাই হয়েছে" চিহ্ন বসে না। তাই এখন কোডটা আসলে কোনো কাজে লাগছে না।

## SMS-এর লেখা (template)
আপনাকে কিছু করতে হবে না, আমি করে দেব। লেখাটা ইংরেজিতে ছোট রাখা হবে, কারণ বাংলায় লিখলে একটা SMS-এ অর্ধেকের কম অক্ষর ধরে, তাতে খরচ দ্বিগুণ হতে পারে:
`PressForma OTP: 123456. 5 minute valid. Kauke code deben na.`
(চাইলে পরে বদলানো যাবে।)

## যা ঠিক করা হবে
1. বাংলাদেশি নম্বর দিলে কোড মিলানোর আগে "অ্যাকাউন্ট খুলুন" কাজ করবে না। তখন লাল লেখা দেখাবে: "আগে মোবাইলে আসা কোড মিলান"।
2. কোড মিললে সবুজ টিক দেখাবে আর নম্বরের ঘর তখন আর বদলানো যাবে না। নম্বর বদলাতে চাইলে নতুন করে কোড নিতে হবে।
3. অ্যাকাউন্ট খোলার সময় সার্ভার নিজে দেখে নেবে, ওই নম্বরে গত ১৫ মিনিটে কোড মিলেছে কি না। মিললে নতুন অ্যাকাউন্টে "মোবাইল যাচাই হয়েছে" বসবে। ফলে পরে আর কেউ ওই নম্বর দিয়ে নতুন ট্রায়াল নিতে পারবে না।
4. বিদেশি নম্বর আর "আমার মোবাইল নম্বর নেই" অপশন আগের মতোই থাকবে, সেখানে কোড লাগবে না।
5. শেষে পুরো রেজিস্ট্রেশন একবার পরীক্ষা করা হবে (কোড চাওয়া → কোড ছাড়া আটকে যাওয়া)। আসল কোড আপনার ফোনে আসে বলে শেষ ধাপটা আপনি নিজে করে দেখবেন।

## Technical details
- Register.tsx: track `phoneVerified` via PhoneCodeBox onVerified; block submit for `bd` region when not verified and `!noPhone`; reset on phone/dial change.
- phone-auth: new action `claim_signup` (called after signUp with the new session/user id + phone) — checks latest `signup` purpose OTP verified within 15 min and unused, sets `profiles.phone_verified_at`, marks OTP used. If signUp returns no session (email confirm), pass user id from signUp result and match profile phone key server-side.
- Update SMS message text; add new labels to autoTxDict/lang files so englishCoverage/langCoverage tests pass; run those tests.
