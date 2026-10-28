# পরিকল্পনা: সংরক্ষিত কাজ, Sitemap/SEO, নিরাপত্তা, Plans বাটন

## ১. সংরক্ষিত কাজ (Admin → সদস্য)

- ডাইরি, একক জব, এক শিটে অনেক কাজ — এগুলো হারায়নি, সব "হিসাবের কাজ"-এর ভেতরে একসাথে আছে।
- জায়গা: ১৫টা হিসাব মিলে মাত্র ~১৩ KB, কিন্তু ২৮টা ক্যাশ মেমো ~২.২ MB (লোগো/ছবির কারণে)। Admin-এ দেখালে নতুন জায়গা লাগে না, আর বাটন চাপলেই কেবল খোলে। তাই সব রাখাই ভালো।
- "হিসাবের কাজ"-এর নিচে ছোট বাটন যোগ করব: সব / একক জব / এক শিটে অনেক কাজ / ডাইরি-নোটবুক / বক্স / ক্যালেন্ডার / ব্ল্যাংক। প্রতিটা বাটনে সংখ্যা দেখাবে।

## ২. Sitemap ও robots (pressforma.online)

- Sitemap-এ সব ঠিকানা pressforma.online করব: Home, About, শর্ত/নীতি, আর যোগাযোগ পাতা।
- robots: Sitemap লাইনটা pressforma.online করব। যোগাযোগ পাতা খুলে দেব। ভেতরের পাতাগুলো আগের মতোই লুকানো থাকবে।
- যোগাযোগ পাতা Google-এ দেখানোর তালিকায় যোগ করব, তাই প্রকল্পের নিয়মও সেই অনুযায়ী বদলাব।
- robots থেকে "/badmin" আর "/auth" নাম মুছে দেব, যাতে কেউ robots পড়ে লুকানো পাতার নাম জানতে না পারে। লুকানো রাখার কাজটা পাতার ভেতরের "noindex" দিয়েই হবে।
- Publish করার পর Search Console-এ sitemap জমা দেবেন।

## ৩. Admin পাতা ও লগইন পাতার নাম

- আসল নিরাপত্তা নামে নয়। Admin-এর সব তথ্য আর কাজ সার্ভার পরীক্ষা করে, শুধু admin হলেই খোলে। তাই কেউ ঠিকানা জানলেও ভেতরে কিছু পাবে না।
- তবু আপনি চেয়েছেন বলে এটা করব:
  - "/admin" লিখলে "পাতা পাওয়া যায়নি" দেখাবে, আর badmin-এ নিয়ে যাবে না।
  - লগইন পাতা "/auth" থেকে সরে "/signin" হবে। পুরোনো /auth লিংকগুলো (ইমেল, reset) যাতে না ভাঙে, সেগুলো /signin-এ চলে যাবে।
  - যেসব জায়গায় /auth লেখা আছে (প্রায় ১৫টা ফাইল), সবগুলো একসাথে বদলাব, যাতে সব মিলে থাকে।
- /badmin নাম যেমন আছে তেমনই থাকবে।

## ৪. অ্যাকাউন্ট নিরাপত্তা — আরও যা করা যায়

- পাসওয়ার্ড ফাঁস-তালিকা পরীক্ষা চালু করা: আগে চুরি হওয়া পাসওয়ার্ড দিয়ে কেউ অ্যাকাউন্ট খুলতে পারবে না।
- পাসওয়ার্ড বদলাতে আগের পাসওয়ার্ড লাগবে।
- কাজ শেষে নিরাপত্তা পরীক্ষা চালাব।

## ৫. রেজিস্ট্রেশনে কাকে ঢুকতে দেওয়া হয় না

এখনকার নিয়ম (ফর্মে):

- নাম ও ব্যবসার নাম: কমপক্ষে ২ অক্ষর।
- ইমেল: সঠিক ইমেল-এর গঠন হতে হবে (যেমন নাম@ডোমেইন.com)।
- ফোন: শুধু সংখ্যা, ৬ থেকে ১৫ অঙ্ক।
- পাসওয়ার্ড: ৮ থেকে ৭২ অক্ষর, আর দুবার একই লিখতে হবে।
- শর্তে টিক দিতে হবে।
- একই ইমেলে আগে অ্যাকাউন্ট থাকলে আর খোলা যাবে না।
- jokhon account khulbena ,,explanataion kore dite hobe keno account khultechena,,

আপনার ছবির ঘটনা ("অ্যাকাউন্ট খোলা যায়নি"): ফর্ম ঠিকই ছিল, তবু সার্ভার অ্যাকাউন্টটা ফিরিয়ে দিয়েছে। কারণ এখনো নিশ্চিত না। হতে পারে ইমেলটা আসল নয়, অথবা এক ঘণ্টায় অনেক ইমেল পাঠানো হয়ে গেছে। প্রথমে কারণটা খুঁজে বের করব, তারপর ঠিক কারণটা পরিষ্কার বাংলায় দেখাব। যেমন: "এই ইমেলে মেইল যায় না" বা "কিছুক্ষণ পর চেষ্টা করুন"। ,,,email to thik chilo ,,it was my business mail ==info@printingsun.com ,,tao account open hoy nai ,,cause ber kore janao

## ৬. Plans পাতা — লগইন করা সদস্য "এই প্ল্যান নিন" চাপলে

- যিনি আগেই লগইন করা আছেন, তাকে আর রেজিস্ট্রেশন পাতায় পাঠাব না। তার বদলে একটা যোগাযোগ ঘর খুলবে, যেখানে ফোন, WhatsApp আর ইমেল বাটন থাকবে। এই তথ্য আসবে Admin-এর ব্যবসার তথ্য থেকে।
- এটা দেশি আর বিদেশি দুই ধরনের সদস্যের জন্যই হবে। যিনি লগইন করেননি, তার জন্য আগের মতোই রেজিস্ট্রেশন খুলবে।

## Technical

- MemberDetail saved-work: jobType() subtype chips + counts.
- public/sitemap.xml + robots.txt BASE pressforma.online; PUBLIC_PAGES/SEO_PAGES add /contact; AGENTS.md rule updated.
- App.tsx: drop /admin redirect (falls to NotFound); add /signin route, /auth → Navigate to /signin preserving query/hash; replace all "/auth" references; PUBLIC_PAGES/auth-recovery lists updated.
- configure_auth: password_hibp_enabled, require_current_password (account password-change form sends current_password).
- Register: check auth logs, then map error codes (email_address_invalid, over_email_send_rate_limit) to Bangla messages.
- Plans: if session exists, open the contact dialog via lib/businessInfo instead of navigating to /register.