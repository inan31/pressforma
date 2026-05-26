import AppLayout from "@/components/app/AppLayout";
import { Helmet } from "react-helmet-async";
import { usePrerenderReady } from "@/hooks/usePrerenderReady";
import { usePageSeo } from "@/hooks/usePageSeo";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import {
  Target, Eye, Heart, Clock, Printer, Package, Palette, PenTool,
  Sticker, MapPin, Phone, Mail, CheckCircle, Award, Shield, Users,
  Sparkles, Truck, Headphones, Star, Building2, Globe } from
"lucide-react";
import logoCircle from "@/assets/logo-circle.png";

const values = [
{ icon: Award, title: "গুণগত মান", titleEn: "Quality", desc: "প্রতিটি প্রোডাক্টে আমরা সর্বোচ্চ মান নিশ্চিত করি", descEn: "We ensure the highest quality in every product" },
{ icon: Shield, title: "সততা ও বিশ্বস্ততা", titleEn: "Integrity", desc: "স্বচ্ছ মূল্য ও সৎ ব্যবসায়িক নীতি আমাদের ভিত্তি", descEn: "Transparent pricing and honest business ethics are our foundation" },
{ icon: Heart, title: "গ্রাহক সন্তুষ্টি", titleEn: "Customer Satisfaction", desc: "গ্রাহকের সন্তুষ্টিই আমাদের সবচেয়ে বড় পুরস্কার", descEn: "Customer satisfaction is our greatest reward" },
{ icon: Clock, title: "সময়ানুবর্তিতা", titleEn: "Punctuality", desc: "প্রতিশ্রুত সময়ে ডেলিভারি — এটাই আমাদের প্রতিশ্রুতি", descEn: "Delivery on promised time — that's our commitment" }];


const services = [
{ icon: Printer, title: "প্রিন্টিং সার্ভিস", titleEn: "Printing Services", desc: "ভিজিটিং কার্ড, লেটারহেড, ইনভয়েস, ক্যাশ মেমো সহ সকল অফসেট ও ডিজিটাল প্রিন্টিং", descEn: "Visiting cards, letterheads, invoices, cash memos and all offset & digital printing" },
{ icon: Package, title: "প্যাকেজিং সলিউশন", titleEn: "Packaging Solutions", desc: "কাস্টম প্যাকেজিং বক্স, পলি ব্যাগ, নন-ওভেন ব্যাগ, জুট ব্যাগ — আপনার ব্র্যান্ডের জন্য", descEn: "Custom packaging boxes, poly bags, non-woven bags, jute bags — for your brand" },
{ icon: Palette, title: "ডিজাইন সার্ভিস", titleEn: "Design Services", desc: "প্রফেশনাল গ্রাফিক ডিজাইন — লোগো, ব্র্যান্ডিং, সোশ্যাল মিডিয়া পোস্ট ও প্রিন্ট ডিজাইন", descEn: "Professional graphic design — logos, branding, social media posts & print design" },
{ icon: PenTool, title: "সাইনবোর্ড ও ব্যানার", titleEn: "Signboards & Banners", desc: "PVC বোর্ড, ফেস্টুন, ব্যানার, নেমপ্লেট — দোকান ও অফিসের জন্য", descEn: "PVC boards, festoons, banners, nameplates — for shops & offices" },
{ icon: Sticker, title: "স্টিকার ও লেবেল", titleEn: "Stickers & Labels", desc: "প্রোডাক্ট লেবেল, বারকোড স্টিকার, ডাই-কাট স্টিকার — যেকোনো সাইজে", descEn: "Product labels, barcode stickers, die-cut stickers — in any size" },
{ icon: Sparkles, title: "কাস্টম প্রোডাক্ট", titleEn: "Custom Products", desc: "আইডি কার্ড, রিস্টব্যান্ড, কী-রিং, কাস্টম ডায়েরি, পেন — কর্পোরেট গিফটিং আইটেম", descEn: "ID cards, wristbands, key rings, custom diaries, pens — corporate gifting items" }];


const whyChoose = [
{ bn: "আধুনিক মেশিনে প্রিমিয়াম কোয়ালিটি প্রিন্টিং", en: "Premium quality printing with modern machinery" },
{ bn: "বাজারের সবচেয়ে সাশ্রয়ী মূল্য", en: "Most affordable prices in the market" },
{ bn: "ঢাকা ও সারাদেশে দ্রুত ডেলিভারি", en: "Fast delivery across Dhaka & nationwide" },
{ bn: "ফ্রি ডিজাইন সাপোর্ট ও পরামর্শ", en: "Free design support & consultation" },
{ bn: "অভিজ্ঞ ডিজাইন ও প্রিন্টিং টিম", en: "Experienced design & printing team" },
{ bn: "WhatsApp এ সহজে অর্ডার ও তাৎক্ষণিক রেসপন্স", en: "Easy ordering via WhatsApp with instant response" },
{ bn: "কর্পোরেট বাল্ক অর্ডারে বিশেষ ছাড়", en: "Special discounts on corporate bulk orders" },
{ bn: "ডেলিভারির আগে প্রোডাক্ট কোয়ালিটি চেক", en: "Product quality check before delivery" }];


const AboutUsPage = () => {
  const { data: seoData, isLoading: seoLoading } = usePageSeo("about");
  usePrerenderReady(seoLoading);
  const { data: settings } = useSiteSettings();

  const address = settings?.business_address || "ঢাকা, বাংলাদেশ";
  const phone = settings?.whatsapp_number || "+880 1XXX-XXXXXX";
  const email = settings?.business_email || "info@printingsun.com";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "name": "Sun Printing & Packaging",
    "alternateName": "Printingsun",
    "description": "বাংলাদেশের জনপ্রিয় প্রিন্টিং ও প্যাকেজিং প্ল্যাটফর্ম। সাশ্রয়ী মূল্যে প্রফেশনাল প্রিন্টিং, প্যাকেজিং ও ডিজাইন সার্ভিস।",
    "url": "https://printingsun.com",
    "logo": "https://printingsun.com/favicon.png",
    "foundingDate": "2025",
    "address": { "@type": "PostalAddress", "addressLocality": "Dhaka", "addressCountry": "BD" },
    "telephone": phone,
    "email": email,
    "sameAs": [
      "https://www.facebook.com/printingsunbd",
      "https://www.instagram.com/sun_printing_packaging_bd",
      "https://www.linkedin.com/company/printingsunbd",
      "https://www.pinterest.com/printingsunbd"
    ],
    "priceRange": "৳",
    "areaServed": { "@type": "Country", "name": "Bangladesh" }
  };

  return (
    <AppLayout>
      <Helmet>
        <title>{seoData?.meta_title || "আমাদের সম্পর্কে | Sun Printing & Packaging"}</title>
        <meta name="description" content={seoData?.meta_description || "Sun Printing & Packaging — বাংলাদেশের জনপ্রিয় প্রিন্টিং ও প্যাকেজিং প্ল্যাটফর্ম। ২০২৫ সাল থেকে সাশ্রয়ী মূল্যে মানসম্মত প্রিন্টিং সেবা।"} />
        {seoData?.meta_keywords && <meta name="keywords" content={seoData.meta_keywords} />}
        <meta property="og:title" content={seoData?.og_title || "আমাদের সম্পর্কে | Sun Printing & Packaging"} />
        <meta property="og:description" content={seoData?.og_description || "বাংলাদেশের জনপ্রিয় প্রিন্টিং ও প্যাকেজিং প্ল্যাটফর্ম"} />
        {seoData?.og_image && <meta property="og:image" content={seoData.og_image} />}
        <meta property="og:url" content="https://printingsun.com/about" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Sun Printing & Packaging" />
        <link rel="canonical" href={seoData?.canonical_url || "https://printingsun.com/about"} />
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
        <meta name="robots" content="index, follow" />
      </Helmet>

      <div className="min-h-screen bg-[#1a1d2e]">
        {/* ===== HERO BANNER ===== */}
        <div className="relative h-56 md:h-64 bg-gradient-to-br from-primary/40 via-blue-600/25 to-cyan-600/20 overflow-hidden">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDE4YzAtOS45NC04LjA2LTE4LTE4LTE4cy0xOCA4LjA2LTE4IDE4IDguMDYgMTggMTggMTggMTgtOC4wNiAxOC0xOHoiLz48L2c+PC9nPjwvc3ZnPg==')] opacity-50" />
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
             <img src={logoCircle} alt="Sun Printing & Packaging Logo" className="w-16 h-16 md:w-20 md:h-20 rounded-full shadow-lg mb-3 border-2 border-white/20" loading="lazy" />
            <h1 className="text-xl md:text-2xl font-bold text-white">Sun Printing & Packaging</h1>
            <p className="text-amber-400 text-sm font-medium mt-1">বাংলাদেশের জনপ্রিয় প্রিন্টিং ও প্যাকেজিং প্ল্যাটফর্ম</p>
            <div className="flex items-center gap-2 mt-2">
              
              <span className="px-3 py-0.5 rounded-full bg-white/10 text-white/70 text-xs border border-white/10">Est. 2025</span>
            </div>
          </div>
        </div>

        <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">

          {/* ===== বাংলা: আমাদের পরিচয় ===== */}
          <section className="bg-white/5 border border-white/10 rounded-2xl p-5 md:p-7">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center"><Building2 className="w-5 h-5 text-primary" /></div>
              <h2 className="text-lg font-bold text-white">আমাদের পরিচয়</h2>
            </div>
            <div className="space-y-3 text-white/65 text-sm leading-relaxed">
              <p><strong className="text-white">Sun Printing & Packaging</strong> হলো বাংলাদেশের একটি জনপ্রিয় অনলাইন প্রিন্টিং ও প্যাকেজিং প্ল্যাটফর্ম। ২০২৫ সালে প্রতিষ্ঠিত, আমরা ব্যক্তিগত ও ব্যবসায়িক — সকল ধরনের প্রিন্টিং, প্যাকেজিং ও ডিজাইন সলিউশন প্রদান করে আসছি।</p>
              <p>আমাদের লক্ষ্য হলো বাংলাদেশের যেকোনো প্রান্ত থেকে মানুষ যেন সহজে, সাশ্রয়ী মূল্যে এবং ঘরে বসেই প্রফেশনাল মানের প্রিন্টিং সেবা পান। WhatsApp এ অর্ডার করুন, আমাদের টিম আপনার সাথে যোগাযোগ করে ডিজাইন কনফার্ম করবে এবং দ্রুত ডেলিভারি নিশ্চিত করবে।</p>
              <p>ভিজিটিং কার্ড থেকে শুরু করে কাস্টম প্যাকেজিং বক্স, সাইনবোর্ড, ব্যানার, স্টিকার, আইডি কার্ড, কর্পোরেট গিফটিং আইটেম — সবকিছুই আমরা সরবরাহ করি প্রিমিয়াম কোয়ালিটিতে।</p>
            </div>
          </section>

          {/* ===== বাংলা: মিশন ও ভিশন ===== */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center"><Target className="w-5 h-5 text-amber-400" /></div>
                <h2 className="text-base font-bold text-white">আমাদের মিশন</h2>
              </div>
              <p className="text-white/60 text-sm leading-relaxed">বাংলাদেশের প্রতিটি উদ্যোক্তা, ব্যবসা প্রতিষ্ঠান ও ব্যক্তির কাছে সাশ্রয়ী মূল্যে আন্তর্জাতিক মানের প্রিন্টিং ও প্যাকেজিং সেবা পৌঁছে দেওয়া। ডিজাইন থেকে ডেলিভারি — সম্পূর্ণ প্রক্রিয়া সহজ, দ্রুত ও নির্ভরযোগ্য করা।</p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center"><Eye className="w-5 h-5 text-blue-400" /></div>
                <h2 className="text-base font-bold text-white">আমাদের ভিশন</h2>
              </div>
              <p className="text-white/60 text-sm leading-relaxed">বাংলাদেশের 1 নম্বর অনলাইন প্রিন্টিং ও প্যাকেজিং প্ল্যাটফর্ম হিসেবে নিজেদের প্রতিষ্ঠিত করা — যেখানে প্রযুক্তি ও সৃজনশীলতার সমন্বয়ে প্রতিটি গ্রাহক পাবেন সেরা অভিজ্ঞতা।</p>
            </div>
          </div>

          {/* ===== বাংলা: মূল্যবোধ ===== */}
          <section>
            <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-400" /> আমাদের মূল্যবোধ
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {values.map((v, i) =>
              <div key={i} className="bg-white/5 border border-white/10 rounded-xl p-4 text-center">
                  <div className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center mx-auto mb-2">
                    <v.icon className="w-5 h-5 text-primary" />
                  </div>
                  <h3 className="text-white text-xs font-semibold mb-1">{v.title}</h3>
                  <p className="text-white/50 text-[11px] leading-snug">{v.desc}</p>
                </div>
              )}
            </div>
          </section>

          {/* ===== বাংলা: সেবাসমূহ ===== */}
          <section>
            <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <Globe className="w-5 h-5 text-primary" /> আমাদের সেবাসমূহ
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {services.map((s, i) =>
              <div key={i} className="bg-white/5 border border-white/10 rounded-xl p-4">
                  <div className="w-9 h-9 rounded-lg bg-amber-500/15 flex items-center justify-center mb-2">
                    <s.icon className="w-4 h-4 text-amber-400" />
                  </div>
                  <h3 className="text-white text-xs font-semibold mb-1">{s.title}</h3>
                  <p className="text-white/50 text-[11px] leading-snug">{s.desc}</p>
                </div>
              )}
            </div>
          </section>

          {/* ===== বাংলা: কেন বেছে নেবেন ===== */}
          <section className="bg-white/5 border border-white/10 rounded-2xl p-5">
            <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-400" /> কেন Sun Printing বেছে নেবেন?
            </h2>
            <ul className="space-y-2">
              {whyChoose.map((item, i) =>
              <li key={i} className="text-white/60 text-sm flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-green-400 mt-0.5 shrink-0" />
                  <span>{item.bn}</span>
                </li>
              )}
            </ul>
          </section>

          {/* ===== বাংলা: অবস্থান ও যোগাযোগ ===== */}
          

















          

          {/* ═══════════════ DIVIDER ═══════════════ */}
          <div className="flex items-center gap-4 py-4">
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
            <span className="text-white/40 text-xs font-medium tracking-wider uppercase">English Version</span>
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
          </div>

          {/* ===== ENGLISH: About Us ===== */}
          <section className="bg-white/5 border border-white/10 rounded-2xl p-5 md:p-7">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center"><Building2 className="w-5 h-5 text-primary" /></div>
              <h2 className="text-lg font-bold text-white">About Us</h2>
            </div>
            <div className="space-y-3 text-white/65 text-sm leading-relaxed">
              <p><strong className="text-white">Sun Printing & Packaging</strong> is a popular online printing and packaging platform in Bangladesh. Founded in 2025, we provide personal and commercial printing, packaging, and design solutions with premium quality at affordable prices.</p>
              <p>Our goal is to make professional printing accessible to everyone across Bangladesh. Simply order via WhatsApp — our team will confirm your design and ensure fast delivery right to your doorstep.</p>
              <p>From visiting cards to custom packaging boxes, signboards, banners, stickers, ID cards, and corporate gifting items — we deliver everything in premium quality.</p>
            </div>
          </section>

          {/* ===== ENGLISH: Mission & Vision ===== */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center"><Target className="w-5 h-5 text-amber-400" /></div>
                <h2 className="text-base font-bold text-white">Our Mission</h2>
              </div>
              <p className="text-white/60 text-sm leading-relaxed">To deliver international-standard printing and packaging services at affordable prices to every entrepreneur, business, and individual in Bangladesh. Making the entire process — from design to delivery — simple, fast, and reliable.</p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center"><Eye className="w-5 h-5 text-blue-400" /></div>
                <h2 className="text-base font-bold text-white">Our Vision</h2>
              </div>
              <p className="text-white/60 text-sm leading-relaxed">To establish ourselves as the number one online printing and packaging platform in Bangladesh — where technology and creativity combine to deliver the best experience for every customer.</p>
            </div>
          </div>

          {/* ===== ENGLISH: Values ===== */}
          <section>
            <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-400" /> Our Core Values
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {values.map((v, i) =>
              <div key={`en-${i}`} className="bg-white/5 border border-white/10 rounded-xl p-4 text-center">
                  <div className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center mx-auto mb-2">
                    <v.icon className="w-5 h-5 text-primary" />
                  </div>
                  <h3 className="text-white text-xs font-semibold mb-1">{v.titleEn}</h3>
                  <p className="text-white/50 text-[11px] leading-snug">{v.descEn}</p>
                </div>
              )}
            </div>
          </section>

          {/* ===== ENGLISH: Services ===== */}
          <section>
            <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <Globe className="w-5 h-5 text-primary" /> Our Services
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {services.map((s, i) =>
              <div key={`en-${i}`} className="bg-white/5 border border-white/10 rounded-xl p-4">
                  <div className="w-9 h-9 rounded-lg bg-amber-500/15 flex items-center justify-center mb-2">
                    <s.icon className="w-4 h-4 text-amber-400" />
                  </div>
                  <h3 className="text-white text-xs font-semibold mb-1">{s.titleEn}</h3>
                  <p className="text-white/50 text-[11px] leading-snug">{s.descEn}</p>
                </div>
              )}
            </div>
          </section>

          {/* ===== ENGLISH: Why Choose Us ===== */}
          <section className="bg-white/5 border border-white/10 rounded-2xl p-5">
            <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-400" /> Why Choose Sun Printing?
            </h2>
            <ul className="space-y-2">
              {whyChoose.map((item, i) =>
              <li key={`en-${i}`} className="text-white/60 text-sm flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-green-400 mt-0.5 shrink-0" />
                  <span>{item.en}</span>
                </li>
              )}
            </ul>
          </section>

          {/* ===== ENGLISH: Location ===== */}
          

















          

          {/* ===== Footer ===== */}
          <div className="text-center py-6">
            <p className="text-white/40 text-xs">© {new Date().getFullYear()} Sun Printing & Packaging. সর্বস্বত্ব সংরক্ষিত। All rights reserved.</p>
          </div>
        </div>
      </div>
    </AppLayout>);

};

export default AboutUsPage;