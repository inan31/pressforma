import AppLayout from "@/components/app/AppLayout";
import { Phone, MessageSquare, Mail, MapPin, Clock } from "lucide-react";
import { Helmet } from "react-helmet-async";
import { usePrerenderReady } from "@/hooks/usePrerenderReady";
import { usePageSeo } from "@/hooks/usePageSeo";

const ContactPage = () => {
  const { data: seoData, isLoading: seoLoading } = usePageSeo("contact");
  usePrerenderReady(seoLoading);
  return (
    <AppLayout>
      <Helmet>
        <title>{seoData?.meta_title || "যোগাযোগ | Sun Printing & Packaging"}</title>
        <meta name="description" content={seoData?.meta_description || "প্রিন্টিং অর্ডার, কোটেশন ও পরামর্শের জন্য আমাদের সাথে যোগাযোগ করুন।"} />
        {seoData?.meta_keywords && <meta name="keywords" content={seoData.meta_keywords} />}
        <meta property="og:title" content={seoData?.og_title || seoData?.meta_title || "যোগাযোগ | Sun Printing & Packaging"} />
        <meta property="og:description" content={seoData?.og_description || seoData?.meta_description || ""} />
        {seoData?.og_image && <meta property="og:image" content={seoData.og_image} />}
        {seoData?.og_image_alt && <meta property="og:image:alt" content={seoData.og_image_alt} />}
        <meta property="og:url" content="https://printingsun.com/contact" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Sun Printing & Packaging" />
        <link rel="canonical" href={seoData?.canonical_url || "https://printingsun.com/contact"} />
        <meta name="robots" content="index, follow" />
      </Helmet>
      <div className="min-h-screen bg-[#1a1d2e]">
        <div className="relative h-36 bg-gradient-to-br from-emerald-600/20 via-teal-600/15 to-cyan-600/10 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-xl font-bold text-white">যোগাযোগ</h1>
            <p className="text-white/50 text-xs mt-1">Contact Us</p>
          </div>
        </div>

        <div className="max-w-xl mx-auto px-4 py-6 space-y-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-emerald-500" />
              <span className="text-white text-sm font-medium">ফোন</span>
            </div>
            <a href="tel:+8801349241386" className="block p-3 rounded-lg bg-white/5 border border-white/10 hover:border-emerald-500/30 transition-colors">
              <p className="text-white text-sm font-medium">+8801349241386</p>
            </a>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-green-500" />
              <span className="text-white text-sm font-medium">WhatsApp এ অর্ডার ও কোটেশন</span>
            </div>
            <a href="https://wa.me/8801349241386" target="_blank" rel="noopener noreferrer" className="block p-3 rounded-lg bg-white/5 border border-white/10 hover:border-green-500/30 transition-colors">
              <p className="text-white text-sm font-medium">+8801349241386 <span className="text-green-500">(WhatsApp)</span></p>
            </a>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-blue-500" />
              <span className="text-white text-sm font-medium">ই-মেইল</span>
            </div>
            <a href="mailto:info@printingsun.com" className="block p-3 rounded-lg bg-white/5 border border-white/10 hover:border-blue-500/30 transition-colors">
              <p className="text-white text-sm font-medium">info@printingsun.com</p>
            </a>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-white/50" />
              <span className="text-white text-sm font-medium">ঠিকানা</span>
            </div>
            <div className="p-3 rounded-lg bg-white/5 border border-white/10">
              <p className="text-white/60 text-sm">R/A Mirpur Road, Dhaka 1209, Bangladesh</p>
            </div>
          </div>

          <div className="flex items-start gap-2 text-white/40 text-xs pt-2">
            <Clock className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
            <p>দ্রুত উত্তর পেতে WhatsApp ব্যবহার করুন। অফিস সময়: সকাল ১০টা - রাত ৮টা।</p>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};
export default ContactPage;
