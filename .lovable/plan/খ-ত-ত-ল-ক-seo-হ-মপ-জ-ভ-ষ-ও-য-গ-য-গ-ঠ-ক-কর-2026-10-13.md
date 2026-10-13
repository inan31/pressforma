# খাতা তালিকা, SEO, হোমপেজ, ভাষা ও যোগাযোগ ঠিক করা

## ১. কর্মচারী ও অন্যান্য খাতা — সুন্দর তালিকা (BekarJobs-এর মতো)
- পাশাপাশি দুই কার্ডের বদলে এক সারির টেবিল: ক্রম (#1, #2...), নাম + ফোন, ভাগ, হিসাব/শেষ নোটের তারিখ, স্ট্যাটাস চিহ্ন, ডানে সম্পাদনা ও মুছুন।
- প্রতি সারিতে উপর/নিচ তীর দিয়ে ক্রম বদল; তারকা চাপলে ফেভারিট (সবার উপরে)।
- উপরে খোঁজার ঘর + ড্রপডাউন: সব / ফেভারিট / সর্বশেষ / নাম অনুযায়ী (সংখ্যাসহ)।
- উপরের ভাগের ট্যাব আগের মতো থাকবে।
- মোবাইলে প্রতিটা সারি একটা লম্বা কার্ড হবে, পাশে টানতে হবে না।

## ২. অর্ডারের খাতা — একই ধরনের তালিকা
- ক্রম, কাস্টমার + ফোন, কাজের নাম, ডেলিভারির তারিখ, স্ট্যাটাস (চলছে / শীঘ্রই ডেলিভারি / দেরি / শেষ), ফেভারিট, সম্পাদনা/মুছুন।
- খোঁজা + ড্রপডাউন: সব / ফেভারিট / চলছে / শীঘ্রই ডেলিভারি / দেরি / শেষ।

## ৩. অ্যাডমিনের ব্যবহারকারী তালিকা
- একই টেবিল চেহারা: ক্রম, নাম/ইমেইল, ফোন, সদস্য হওয়ার তারিখ, মেয়াদ শেষ, রঙিন স্ট্যাটাস। আগের বাছাই ও সাজানো বোতাম ড্রপডাউনে থাকবে।

## ৪. SEO সেটিং — আপনার ছবির মতো
- তালিকা: পেজ নাম + ঠিকানা, মেটা টাইটেল, মেটা ডেসক্রিপশন, "সম্পাদনা" বোতাম; উপরে "নতুন পেজ SEO যোগ করুন"।
- সম্পাদনার জানালা: মেটা টাইটেল (অক্ষর গোনা, 60+ হলে সতর্কতা), মেটা ডেসক্রিপশন (160+ সতর্কতা), কীওয়ার্ড, OG টাইটেল, OG ডেসক্রিপশন, OG ছবি আপলোড ও দেখা (1200×630), ছবির Alt Text, Canonical URL, বাতিল / সংরক্ষণ।

## ৫. হোমপেজ "PressForma দিয়ে যা যা করতে পারবেন"
- "বক্স ও কার্টুন" কার্ড বাদ; "কর্মচারী ও অন্যান্য খাতা" কার্ড যোগ।

## ৬. ইংরেজি থেকে বাংলায় ফিরলে কিছু লেখা ইংরেজি থেকে যাওয়া
- ভাষা বদলালে পুরো পাতা নিজে থেকেই সাথে সাথে বাংলায় ফিরবে, রিলোড লাগবে না।

## ৭. "Sun Printing & Packaging" সব জায়গা থেকে বাদ
- About সহ পুরো সাইট, কোটেশন/PDF, SEO লেখা ও পেজের তথ্য থেকে নাম মুছে PressForma।

## ৮. নতুন যোগাযোগ তথ্য
- ঠিকানা: Dhanmondi 32, Dhaka, Bangladesh
- ইমেইল: pressforma.online@gmail.com
- ফোন ও WhatsApp: +8801850880083
- ফুটার, যোগাযোগ পাতা, WhatsApp বোতাম, কোটেশনে পুরোনো নম্বর বদলাবে।
- যোগাযোগ ও সহায়তা পাতার নিচের "ফোন করুন / WhatsApp / ইমেইল" বোতাম বাদ; printingsun.com-এর মতো সাজানো তথ্য কার্ড।

## যা বদলাবে না
- কোনো হিসাব, সেভ করা কাজ বা খাতার তথ্য মুছবে না।

## কারিগরি
- Parties.tsx/Orders.tsx: shared `ListTable` component (rank, sort arrows, star, status badges, search + filter Select); existing sort_order/favorite columns, no schema change.
- Admin.tsx user list re-rendered with same component; server filters unchanged.
- SeoManager.tsx: table + Dialog; add keywords/og_title/og_description/og_alt/canonical into seo_settings.extra; OG image upload to existing settings bucket; SeoHead reads new fields.
- Home.tsx feature cards edit.
- i18n/autoTx: re-run translation on language change via MutationObserver reset + restore original Bangla text cache.
- rg-sweep "Sun Printing", "Printingsun", "8801349241386" and replace; update memory brand/contact.
