# PressForma-তে আসল Printingsun ওয়েবসাইটের থিম ও চেহারা আনা

অন্য প্রজেক্টে কাউকে জিজ্ঞেস করতে হবে না: আপনার "REAL PRINTINGSUN" প্রজেক্টটা সরাসরি পড়া যায়। তাই ওই সাইটের রং, ফন্ট, মেনু, ফুটার আর হোমপেজের অংশগুলো হুবহু মিলিয়ে বানানো হবে। হিসাবের কোনো নিয়ম বদলাবে না।

## কী বদলাবে
1. **রং ও থিম**: আসল সাইটের মূল বেগুনি, কমলা অ্যাকসেন্ট, গাঢ় নেভি মেনু বার, লাল সক্রিয় ট্যাব, রঙিন গ্রেডিয়েন্ট কার্ড, শ্যাডো আর 12px গোল কোণা। সাদা ব্যাকগ্রাউন্ড থাকবে, ফন্ট থাকবে Hind Siliguri।
2. **কম্পিউটারের মেনু**: আসল সাইটের DesktopNavbar-এর মতো গাঢ় নেভি বার, যেখানে লেবেলগুলো PressForma-র (হোম, জব, কোটেশন, সেভড, অর্ডার, পরিচিতি, যোগাযোগ)।
3. **মোবাইলের মেনু**: আসল সাইটের AppHeader + BottomNavigation + MenuPage-এর মতো চেহারা, PressForma-র ৬টা বোতাম রেখে।
4. **ফুটার**: আসল সাইটের ProfessionalFooter-এর মতো, সাথে PressForma-র ঠিকানা আর লিংক।
5. **হোমপেজ**: আসল সাইটের অংশগুলো একই ক্রমে আর একই চেহারায় সাজানো হবে, শুধু লেখাগুলো PressForma-র:
   - HeroBanner, তারপর TrustBadgesBar, তারপর PromoBannerCarousel
   - রঙিন কাজের কার্ড (HubCard/ProductCategoryCard-এর মতো)
   - HowToOrderSteps: "কীভাবে হিসাব করবেন" ধাপগুলো
   - WhyChooseUs, তারপর TrustedBySection (যারা সেবা নিয়েছেন)
   - FAQSection, তারপর CTABanner, তারপর FloatingWhatsApp বোতাম
6. **তথ্যের পাতাগুলো** (পরিচিতি, যোগাযোগ, শর্তাবলি ও গোপনীয়তা, রিফান্ড): আসল সাইটের AboutUsPage/ContactPage/TermsPrivacyPage/RefundPolicyPage-এর মতো সাজানো হবে, এখনকার লেখাগুলোই থাকবে।

## যা বদলাবে না
জব, গ্যাং, ম্যাগাজিন, বক্সের হিসাব, সেভ করা কোটেশন, অর্ডার, PDF: সব আগের মতোই থাকবে।

## Technical details
- আসল প্রজেক্টের snapshot থেকে কপি/মানিয়ে নেওয়া হবে: src/index.css-এর টোকেন, tailwind.config.ts, components/app/{DesktopNavbar,AppHeader,BottomNavigation,ProfessionalFooter,HubCard}, components/home/*, pages/MenuPage, info pages।
- ই-কমার্সের যেসব অংশ ডাটাবেসের ওপর নির্ভর করে (products, site settings, SEO hooks), সেগুলো বাদ দিয়ে লেখা এক জায়গায় স্থির রাখা হবে। ব্যানারগুলো পরে অ্যাডমিন থেকে আপলোড করার জন্য তৈরি রাখা হবে।
- PressForma-র যেসব হিসাব-রং আছে (piece/combo/waste/gripper/rough/footer), সেগুলো নতুন রঙের সাথে রেখে দেওয়া হবে, যাতে কাটিং ছবি ঠিক থাকে।
- ফোন (390px) আর কম্পিউটারে (1280px) পরীক্ষা করা হবে। AGENTS.md-এ লেখা হবে যে থিমটা আসল সাইট থেকে নেওয়া।
