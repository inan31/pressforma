# মেইলের নাম ও বাংলা লেখা ঠিক করা

## সমস্যা
- "From" ঘরে এখনো "Remix of Printingsun.com" দেখাচ্ছে, যদিও মেইলের ভেতরের কোডে নাম PressForma।
- বাংলা লেখার কিছু অক্ষর ভেঙে "�" দেখাচ্ছে (যেমন "মেইলটি", "একবারই")। মূল লেখায় কোনো ভাঙা অক্ষর নেই। তাই সমস্যাটা ফন্টের। মেইলে বাংলা ফন্ট আসে না, আর অন্য ফন্টে যুক্তাক্ষর ভেঙে যায়।

## যা করব
1. সব মেইলে বাংলা ফন্ট (Hind Siliguri / Noto Sans Bengali) ঠিকভাবে যোগ করব, সঙ্গে নিরাপদ বিকল্প ফন্টও রাখব। এতে ফোন আর Gmail-এ যুক্তাক্ষর ঠিক দেখাবে।
2. যেসব বাক্যে অক্ষর ভাঙছে, সেগুলো এমনভাবে লিখব যাতে ভাঙার সম্ভাবনা কম থাকে। মানে একই বাক্যের ভেতরে বাংলা আর ইংরেজি মেশানো হবে না।
3. পাঠানোর নামের ঘরে যেন শুধু "PressForma" থাকে, সেটা নিশ্চিত করে মেইল-পাঠানোর অংশটা আবার চালু করব।
4. এরপর More → Emails-এর প্রিভিউ আবার দেখব। তখনও "Remix" থাকলে বুঝতে হবে নামটা প্রকল্পের নাম থেকে আসছে। তখন প্রকল্পের নাম "PressForma" করতে হবে: Project Settings → Project name। এই কাজটা আপনাকে করতে হবে।

## Technical details
- `_shared/email-templates/layout.tsx`: `<Head>`-এ Google Fonts `<Font>` (Hind Siliguri, Noto Sans Bengali)। fontFamily-তে যোগ হবে: `'Hind Siliguri','Noto Sans Bengali','Nirmala UI','Vrinda',Arial,sans-serif`।
- `auth-email-hook/index.ts`-এ `from`-এর নাম quote করা হবে। তারপর `auth-email-hook` redeploy হবে।
