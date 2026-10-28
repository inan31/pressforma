# ইমেইল ঠিক করা + সুন্দর "যাচাই হয়েছে" ও "পাসওয়ার্ড বদলেছে" পাতা

## ১. আগে আপনার একটা কাজ (একবারই)
এখনো অ্যাপে কোনো পাঠানোর ঠিকানা (sender domain) যুক্ত নেই। তাই মেইলে "Remix of Printing Sun" নাম আর সাধারণ ডিজাইন আসে।
- "Set up email domain" বাটনে চাপ দিয়ে pressforma.online দিন (যেমন notify.pressforma.online)।
- যে DNS রেকর্ড দেখাবে, সেগুলো Namecheap-এ যোগ করতে হবে। যাচাই হতে কয়েক ঘণ্টা থেকে ৭২ ঘণ্টা লাগতে পারে।
- Netlify শুধু ওয়েবসাইট চালায়। লগইনের মেইল পাঠানোর কোনো সেবা Netlify দেয় না। এই মেইল এখান থেকেই যাবে, আলাদা কিছু কিনতে হবে না।

## ২. পেশাদার মেইল (৬ ধরনের)
সাইন-আপ যাচাই, পাসওয়ার্ড রিসেট, আমন্ত্রণ, ম্যাজিক লিংক, ইমেইল বদল, নিরাপত্তা কোড।
- উপরে PressForma লোগো, সবুজ (#06402B) রঙ, কমলা-অ্যাম্বার বাটন, সাদা ব্যাকগ্রাউন্ড।
- লেখা দুই ভাষায়: আগে বাংলা, তারপর ইংরেজি। ইংরেজি বাক্য শুদ্ধ আর পেশাদার হবে।
- প্রেরকের নাম "PressForma", "Remix of Printing Sun" কোথাও থাকবে না।
- নিচে ছোট নোট থাকবে: লিংকটা কতক্ষণ কাজ করবে, আর "আপনি না চাইলে এই মেইল উপেক্ষা করুন"।

## ৩. নতুন পাতা: "ইমেইল যাচাই হয়েছে" (/verified)
- মেইলের লিংকে চাপ দিলে এই পাতায় যাবে, ফোনে বা কম্পিউটারে যেখানেই খুলুন।
- বড় লোগো, সবুজ টিক চিহ্ন, সুন্দর গ্রাফিক।
- বাংলা: "আপনার ইমেইল যাচাই সম্পন্ন হয়েছে" / ইংরেজি: "Your email has been verified successfully."
- পাতাটা নিজে থেকে লগইন রাখবে না। লেখা থাকবে: "এখন ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করুন" এবং "লগইন করুন" বাটন।
- লিংকের মেয়াদ শেষ হলে বা আগে ব্যবহার হয়ে গেলে আলাদা পরিষ্কার বার্তা আর "আবার পাঠান" উপায় দেখাবে।

## ৪. পাসওয়ার্ড রিসেট পাতা আরও সুন্দর
- নতুন পাসওয়ার্ড আর আবার পাসওয়ার্ড দেওয়ার পর সফল পাতা: "আপনার পাসওয়ার্ড বদলানো হয়েছে" / "Your password has been changed successfully."
- এরপর লগআউট করে "নতুন পাসওয়ার্ড দিয়ে লগইন করুন" বাটন দেখাবে।

## ৫. ভাষা: বাংলাদেশ বনাম বিদেশ
- বাংলাদেশের সদস্য: বাংলা আগে, ইংরেজি নিচে।
- বিদেশের সদস্য: শুধু ইংরেজি (মেইল আর দুই পাতাতেই)। সাইন-আপের সময় দেওয়া region দেখে ঠিক হবে।

## ৬. লিংক কতক্ষণ থাকে
- সাধারণ নিয়মে রিসেট আর যাচাইয়ের লিংক ১ ঘণ্টা (৩৬০০ সেকেন্ড) কাজ করে, আর একবারই ব্যবহার করা যায়। কাজ শুরুর আগে আপনার সেটিং দেখে আসল সময়টা নিশ্চিত করব।
- More → Users → Auth settings → Email → "Email OTP expiration" থেকে আপনি নিজে এই সময় বদলাতে পারবেন।

## Technical details
- Domain dialog → setup_email_infra → scaffold_auth_email_templates → brand + bilingual templates (region from user metadata `signup`; intl = English only) → upload logo to email-assets bucket → deploy auth-email-hook.
- Redirects: signup/resend `emailRedirectTo` → `${origin}/verified` (Register, Account, MemberStatusCard). New public page `Verified.tsx` that reads the hash/error, calls `signOut()`, and shows the success or expired state. ResetPassword success state + signOut. Add both to PUBLIC routes (noindex), plus autoTxDict entries.
- Check the Site URL/redirect list includes pressforma.online.
