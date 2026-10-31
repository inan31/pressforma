# রেজিস্ট্রেশন পাতা গোছানো + অভিনন্দন পাতা

## ১. "মোবাইল যাচাই করুন" বক্স আরও পেশাদার
- ফোনের ঘরের নিচে একটা পরিষ্কার কার্ড: ছোট শিরোনাম + এক লাইনের ব্যাখ্যা ("এই নম্বরে ৬ সংখ্যার কোড যাবে")।
- এক সারিতে: কোড লেখার ঘর + "কোড পাঠান" বোতাম; কোড পাঠানোর পর "কোড মিলান" সক্রিয় হবে।
- ঝাপসা বড় সবুজ বোতাম আর আলাদা বড় বক্সগুলো থাকবে না; সাহায্যের লেখা ছোট ধূসর।
- যাচাই হলে সবুজ টিক সহ "মোবাইল যাচাই হয়েছে"।

## ২. "আরেকটা নম্বর" সরানো
- রেজিস্ট্রেশন পাতা থেকে বাদ; শুধু My Account-এ থাকবে (সেখানে আগে থেকেই আছে)।

## ৩. "আমার মোবাইল নম্বর নেই"
- চাপলে লিংকটা লুকিয়ে যাবে, শুধু যোগাযোগের বক্স দেখাবে — কথাটা দুইবার আসবে না।
- বক্সের উপরে ডানে **✕** বোতাম; চাপলে বক্স বন্ধ হয়ে লিংক ফিরে আসবে।

## ৪. রেজিস্ট্রেশনের পরে অভিনন্দন পাতা (ইমেইল ঐচ্ছিক)
"ইমেইল দেখুন" পাতার বদলে:
- বড় সবুজ টিক + **"অভিনন্দন! আপনার অ্যাকাউন্ট তৈরি হয়েছে"**।
- "এখন সাইন ইন পাতায় গিয়ে ইমেইল বা মোবাইল নম্বর আর পাসওয়ার্ড দিয়ে লগইন করুন।"
- প্রধান বড় বোতাম: **সাইন ইন পাতায় যান**।
- নিচে ছোট, হালকা অংশ: "আপনার ইমেইলে একটা যাচাইয়ের লিংক পাঠানো হয়েছে — চাইলে যাচাই করে রাখতে পারেন।" সাথে ছোট "আবার পাঠান"। এটা বাধ্যতামূলক নয়।

**ইমেইল যাচাই না করেও লগইন:** মোবাইল কোড মিলিয়ে রেজিস্ট্রেশন করলে সার্ভার নিজেই অ্যাকাউন্টটা লগইনের জন্য চালু করে দেবে, আর তখনই ৩ দিনের ট্রায়াল শুরু হবে। ভুয়া ইমেইল দিয়ে বারবার ট্রায়াল নেওয়া তবুও আটকে থাকবে, কারণ মোবাইল কোড ছাড়া এটা হবে না।
- "আমার মোবাইল নম্বর নেই" দিয়ে যারা আসবেন, তাদের আগের মতো আপনি নিজে চালু করবেন।

## যা বদলাবে না
- কোডের সীমা, SMS খরচের নিয়ম, admin-এর hold/অনুমোদন।

## Technical
- Register.tsx: drop extras UI; hide noPhone link when open; X close in noPhone box; replace `done` screen with congratulations card (sign-in CTA primary, ResendEmailButton secondary/small).
- PhoneCodeBox: restyle to input+send row, verify button, muted helper; same props.
- Server: in phone-auth `claim_signup` (service role), after OTP match set `email_confirmed_at` via admin updateUserById({ email_confirm: true }) so password sign-in works without email click; existing confirmation trigger then starts the trial. Verify trigger fires on that update.
- Add new phrases to autoTxDict + lang files; run coverage tests; Playwright check of register page and success screen.
