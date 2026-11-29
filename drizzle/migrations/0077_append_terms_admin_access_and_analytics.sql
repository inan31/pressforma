UPDATE public.site_pages
SET data = jsonb_set(
  data,
  '{sections}',
  COALESCE(data->'sections', '[]'::jsonb) || jsonb_build_array(
    jsonb_build_object(
      'icon', 'UserCheck',
      'title_bn', '৫. অ্যাডমিন কর্তৃক অ্যাকাউন্ট তথ্য দেখা (Admin Account Access)',
      'title_en', '5. Admin Access to Account Information',
      'body_bn', E'অ্যাকাউন্ট চালু রাখা, গ্রাহক সহায়তা, পেমেন্ট ও সাবস্ক্রিপশন যাচাই, সমস্যা সমাধান এবং প্ল্যাটফর্মের নিরাপত্তার জন্য PressForma-এর অনুমোদিত অ্যাডমিন ব্যবহারকারীর অ্যাকাউন্ট তথ্য দেখতে পারেন। এর মধ্যে আপনার নাম, ই-মেইল, ফোন নম্বর, প্ল্যান ও সাবস্ক্রিপশনের অবস্থা, ব্যবহারের তথ্য এবং সেভ করা কাজ বা রেকর্ড অন্তর্ভুক্ত থাকতে পারে।\n\nএই তথ্য কখনোই অন্য কাউকে বিক্রি, ভাড়া বা অপ্রয়োজনে দেখানো হয় না — শুধুমাত্র অ্যাকাউন্ট পরিচালনা, সহায়তা, পেমেন্ট যাচাই ও নিরাপত্তার কাজেই ব্যবহার করা হয়।',
      'body_en', E'Authorized PressForma administrators may view user account information — including your name, email address, phone number, plan or subscription status, usage details, and saved work or records — when needed to keep accounts running, provide support, verify payments, troubleshoot issues, and protect platform security.\n\nThis information is never sold or shared with third parties and is used solely for account management, support, payment verification, and security.'
    )
  )
)
WHERE slug = 'terms'
  AND NOT EXISTS (
    SELECT 1
    FROM jsonb_array_elements(COALESCE(data->'sections', '[]'::jsonb)) AS el
    WHERE el->>'title_en' ILIKE '%Admin Access%'
  );

UPDATE public.site_pages
SET data = jsonb_set(
  data,
  '{sections}',
  COALESCE(data->'sections', '[]'::jsonb) || jsonb_build_array(
    jsonb_build_object(
      'icon', 'ShieldCheck',
      'title_bn', '৬. ভিজিটর পরিসংখ্যান, কুকি ও অন্যান্য টুল (Analytics & Cookies)',
      'title_en', '6. Visitor Analytics, Cookies & Tools',
      'body_bn', E'আমাদের ভিজিটর অ্যানালিটিক্স কোনো কুকি ব্যবহার করে না, আপনার ডিভাইসে কিছু সংরক্ষণ করে না, IP ঠিকানা রাখে না এবং আপনাকে শনাক্ত করে না। Lovable আমাদের হয়ে এই তথ্য সংগ্রহ করে। Lovable-এর গোপনীয়তা নীতি (https://lovable.dev/privacy) থেকে জানতে পারবেন তারা কীভাবে এটি পরিচালনা করে।\n\nএতে যে তথ্য রেকর্ড হয়: কোন পাতা দেখা হয়েছে, ভিজিটর কোথা থেকে এসেছেন, দেশ, ব্রাউজার, অপারেটিং সিস্টেম ও ডিভাইসের ধরন, কতক্ষণ ছিলেন, পাতা লোড হতে কত সময় লেগেছে, ত্রুটি এবং ক্লিক। বিস্তারিত তথ্য ৯০ দিন এবং দৈনিক সারসংক্ষেপ ১ বছর সংরক্ষণ করা হয়।\n\nআপনার ব্রাউজার Global Privacy Control সংকেত না পাঠালে প্রতিটি ভিজিটরের ক্লিক ও অন্যান্য ক্রিয়া রেকর্ড করা হয়। প্রতিটি ভিজিটরের জন্য মৌলিক ভিজিট পরিসংখ্যান (কোন পাতা দেখা হয়েছে, কতক্ষণ থাকা হয়েছে, পাতার গতি ও ত্রুটি) গণনা করা হয় — এতে কোনো কুকি ব্যবহার হয় না এবং আপনাকে শনাক্ত করা হয় না।\n\nআমাদের হোস্টিং প্রদানকারী একটি অতি-প্রয়োজনীয় কুকি সেট করে, যাতে আপনার লোড করা প্রতিটি পাতা সাইটের একই সংস্করণ থেকে আসে। এতে আপনার ব্যক্তিগত কোনো তথ্য থাকে না এবং এটি ৭ দিনের মধ্যে মেয়াদোত্তীর্ণ হয়।\n\nঅন্যান্য টুল: সাইন-ইন করলে লগইন সচল রাখতে ব্রাউজারে সেশন তথ্য এবং থিম, ভাষা ও অফলাইন খসড়া মনে রাখতে লোকাল স্টোরেজ ব্যবহৃত হয়। ঐচ্ছিক AI অ্যাসিস্ট্যান্ট ব্যবহার করলে আপনার পাঠানো লেখা বা ছবি Firebase AI Logic (Google Gemini)-এর মাধ্যমে প্রক্রিয়া করা হয়।',
      'body_en', E'Lovable''s analytics uses no cookies, stores nothing on your device, does not keep IP addresses, and does not identify visitors. Lovable collects this data for us. Lovable''s privacy policy (https://lovable.dev/privacy) explains how it handles it.\n\nIt records the pages visited, where visitors came from, their country, browser, operating system and device type, how long they stay, how fast pages load, errors, and clicks. Detailed data is kept for 90 days and daily summaries for a year.\n\nWe record clicks and other actions for every visitor, unless your browser sends a Global Privacy Control signal. We count basic visit statistics for every visitor: pages visited, time on page, page speed and errors. This uses no cookies and doesn''t identify you.\n\nOur hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.\n\nOther tools used on this site: Sign-in authentication stores session data in your browser to keep signed-in users logged in, and local browser storage saves your theme, language, and offline drafts. When you choose to use the AI assistant, the text or screenshot you submit is processed via Firebase AI Logic (Google Gemini).'
    )
  )
)
WHERE slug = 'terms'
  AND NOT EXISTS (
    SELECT 1
    FROM jsonb_array_elements(COALESCE(data->'sections', '[]'::jsonb)) AS el
    WHERE el->>'title_en' ILIKE '%Visitor Analytics%'
  );