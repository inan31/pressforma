# অ্যাডমিনে SEO সেটিং ও পূর্ণ SEO ব্যবস্থা

## আপনি যা পাবেন
- অ্যাডমিন পাতায় নতুন "SEO সেটিং" ট্যাব।
- প্রকাশ্য প্রতিটি পাতার (হোম, About, যোগাযোগ, Terms-Privacy, Refund) জন্য আলাদা শিরোনাম, বিবরণ, কীওয়ার্ড ও শেয়ার ছবি লিখে সেভ করা যাবে।
- সাইটের সাধারণ তথ্য: সাইটের নাম, মূল বিবরণ, ফোন, ঠিকানা, সোশ্যাল লিংক — এগুলো Google-কে প্রতিষ্ঠানের পরিচয় দেবে।
- প্রতিটি লেখার পাশে Google-এ কেমন দেখাবে তার নমুনা, আর লেখা খুব ছোট/বড় হলে সতর্কবার্তা।
- পাতা "Google-এ দেখাবে / দেখাবে না" চালু-বন্ধ।
- লগইন লাগে এমন ভেতরের পাতা (হিসাব, অর্ডার, নোট, অ্যাডমিন) Google থেকে লুকানো থাকবে।
- robots.txt ও sitemap.xml ঠিকঠাক করা, যাতে Google প্রকাশ্য পাতাগুলো খুঁজে পায়।
- পুরোনো ভুল "Sun Printing & Packaging" সাইট-নাম শেয়ার ট্যাগ থেকে বদলে "PressForma"।

## সীমাবদ্ধতা (সৎভাবে)
- ফেসবুক/WhatsApp-এ শেয়ার করলে শুধু সাইটের মূল শিরোনাম-ছবি দেখাবে; প্রতিটি পাতার আলাদা প্রিভিউর জন্য পরে সাইটের ভিত্তি উন্নত করতে হবে। Google নিজে প্রতিটি পাতার আলাদা তথ্য পড়বে।
- পরিবর্তন সত্যিকারের সাইটে যাবে প্রকাশ (Publish) করার পরে।

## Technical details
- New table `seo_settings` (route PK, title, description, keywords, og_image_path, noindex, updated_at) + `site_seo` singleton; RLS: public SELECT, admin-only write via `has_role`; GRANTs.
- Share images in existing private `home-media` bucket, served through `home-content` function signed URLs.
- `react-helmet-async` + `SeoHead` component used in public pages; private routes get `noindex`; fallback to defaults when no row.
- Organization/WebSite JSON-LD in index.html; `public/sitemap.xml` with https://sunprinting.lovable.app public routes; robots.txt Sitemap line, disallow private paths.
- Admin tab `src/pages/admin/SeoManager.tsx` with length validation tests in `adminRules`.
