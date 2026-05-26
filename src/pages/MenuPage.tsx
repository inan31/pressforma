import AppLayout from "@/components/app/AppLayout";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Info, HelpCircle, FileText, ChevronRight, LogIn, Heart, Shield } from "lucide-react";
import { FacebookIcon, YouTubeIcon, LinkedInIcon, InstagramIcon, PinterestIcon } from "@/components/icons/SocialIcons";
import { usePrerenderReady } from "@/hooks/usePrerenderReady";
import { usePageSeo } from "@/hooks/usePageSeo";

const MenuPage = () => {
  const { data: seoData, isLoading: seoLoading } = usePageSeo("menu");
  usePrerenderReady(seoLoading);
  return (
    <AppLayout>
      <Helmet>
        <title>{seoData?.meta_title || "মেনু | Sun Printing & Packaging"}</title>
        <meta name="description" content={seoData?.meta_description || "সেটিংস, যোগাযোগ, শর্তাবলী ও গোপনীয়তা নীতি।"} />
        {seoData?.meta_keywords && <meta name="keywords" content={seoData.meta_keywords} />}
        <meta property="og:title" content={seoData?.og_title || seoData?.meta_title || "মেনু | Sun Printing & Packaging"} />
        <meta property="og:description" content={seoData?.og_description || seoData?.meta_description || ""} />
        <meta property="og:url" content="https://printingsun.com/menu" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Sun Printing & Packaging" />
        {seoData?.og_image && <meta property="og:image" content={seoData.og_image} />}
        {seoData?.og_image_alt && <meta property="og:image:alt" content={seoData.og_image_alt} />}
        <link rel="canonical" href={seoData?.canonical_url || "https://printingsun.com/menu"} />
        <meta name="robots" content="index, follow" />
      </Helmet>
      <div className="max-w-lg sm:max-w-xl md:max-w-2xl mx-auto px-4 py-4 min-h-screen bg-[#1a1d2e]">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white">মেনু</h1>
          <p className="text-white/50 text-sm">সেটিংস ও তথ্য</p>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden mb-4">
          <div className="flex items-center gap-4 p-4 border-b border-white/10 cursor-pointer hover:bg-white/5 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center flex-shrink-0">
              <LogIn className="w-5 h-5 text-purple-400" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-white text-sm">লগইন / রেজিস্টার</p>
              <p className="text-xs text-white/40">Login / Register</p>
            </div>
            <ChevronRight size={18} className="text-white/30" />
          </div>

          <div className="flex items-center gap-4 p-4 cursor-pointer hover:bg-white/5 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center flex-shrink-0">
              <Heart className="w-5 h-5 text-amber-400" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-white text-sm">সেভ করা প্রোডাক্ট</p>
              <p className="text-xs text-white/40">Saved Products • প্রোডাক্ট সেভ করুন</p>
            </div>
            <ChevronRight size={18} className="text-white/30" />
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden mb-4">

          <Link to="/about" className="flex items-center gap-4 p-4 border-b border-white/10 hover:bg-white/5 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center flex-shrink-0">
              <Info className="w-5 h-5 text-blue-400" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-white text-sm">আমাদের সম্পর্কে</p>
              <p className="text-xs text-white/40">About Us</p>
            </div>
            <ChevronRight size={18} className="text-white/30" />
          </Link>

          <Link to="/contact" className="flex items-center gap-4 p-4 border-b border-white/10 hover:bg-white/5 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
              <HelpCircle className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-white text-sm">যোগাযোগ ও সহায়তা</p>
              <p className="text-xs text-white/40">Contact & Help</p>
            </div>
            <ChevronRight size={18} className="text-white/30" />
          </Link>

          <Link to="/terms-privacy" className="flex items-center gap-4 p-4 border-b border-white/10 hover:bg-white/5 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center flex-shrink-0">
              <FileText className="w-5 h-5 text-purple-400" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-white text-sm">শর্তাবলী ও গোপনীয়তা</p>
              <p className="text-xs text-white/40">Terms & Privacy</p>
            </div>
            <ChevronRight size={18} className="text-white/30" />
          </Link>

          <Link to="/refund-policy" className="flex items-center gap-4 p-4 hover:bg-white/5 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-teal-500/20 flex items-center justify-center flex-shrink-0">
              <Shield className="w-5 h-5 text-teal-400" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-white text-sm">রিফান্ড পলিসি</p>
              <p className="text-xs text-white/40">Refund Policy</p>
            </div>
            <ChevronRight size={18} className="text-white/30" />
          </Link>
        </div>

        {/* Social Icons */}
        <div className="flex items-center justify-center gap-3 mb-6 mt-6 flex-wrap">
          <a href="https://facebook.com/printingsunbd" target="_blank" rel="noopener noreferrer" className="w-12 h-12 rounded-full bg-[#1877F2] flex items-center justify-center hover:opacity-80 transition-opacity">
            <FacebookIcon size={22} className="text-white" />
          </a>
          <a href="https://www.instagram.com/sun_printing_packaging_bd" target="_blank" rel="noopener noreferrer" className="w-12 h-12 rounded-full bg-gradient-to-br from-[#F58529] via-[#DD2A7B] to-[#8134AF] flex items-center justify-center hover:opacity-80 transition-opacity">
            <InstagramIcon size={22} className="text-white" />
          </a>
          <a href="https://linkedin.com/company/printingsunbd" target="_blank" rel="noopener noreferrer" className="w-12 h-12 rounded-full bg-[#0A66C2] flex items-center justify-center hover:opacity-80 transition-opacity">
            <LinkedInIcon size={22} className="text-white" />
          </a>
          <a href="#" target="_blank" rel="noopener noreferrer" className="w-12 h-12 rounded-full bg-[#FF0000] flex items-center justify-center hover:opacity-80 transition-opacity">
            <YouTubeIcon size={22} className="text-white" />
          </a>
          <a href="https://www.pinterest.com/printingsunbd" target="_blank" rel="noopener noreferrer" className="w-12 h-12 rounded-full bg-[#E60023] flex items-center justify-center hover:opacity-80 transition-opacity">
            <PinterestIcon size={22} className="text-white" />
          </a>
        </div>

        {/* Brand Badge */}
        <div className="flex justify-center mb-4">
          <div className="bg-gradient-to-r from-purple-600 to-blue-500 text-white px-6 py-2 rounded-full text-sm font-semibold">
            Sun Printing & Packaging
          </div>
        </div>

        <div className="text-center pb-4">
          <p className="text-white/30 text-xs">
            Version 1.0.0
          </p>
          <p className="text-white/40 text-xs mt-1">
            © {new Date().getFullYear()} Sun Printing & Packaging. সর্বস্বত্ব সংরক্ষিত।
          </p>
        </div>
      </div>
    </AppLayout>
  );
};
export default MenuPage;
