import { Link } from "react-router-dom";
import { Phone, Mail, MapPin, Globe } from "lucide-react";
import { FacebookIcon, InstagramIcon, YouTubeIcon, LinkedInIcon, PinterestIcon } from "@/components/icons/SocialIcons";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import logoImg from "@/assets/logo.png";

const ProfessionalFooter = () => {
  const { data: settings } = useSiteSettings();

  const whatsappNumber = settings?.whatsapp_number || "+8801349241386";
  const phoneNumber = settings?.phone_number || whatsappNumber;
  const email = settings?.contact_email || "info@printingsun.com";
  const address = settings?.address || "R/A Mirpur Road, Dhaka 1209, Bangladesh";
  const facebookUrl = settings?.facebook_url || "#";

  return (
    <footer className="bg-[#1a1d2e] text-white">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">

          {/* Brand */}
          <div>
            <div className="flex items-center gap-3 mb-5">
              <img src={logoImg} alt="Sun Printing & Packaging" className="w-11 h-11 rounded-full object-cover" />
              <span className="font-bold text-xl tracking-tight">Sun Printing & Packaging</span>
            </div>
            <p className="text-white/60 text-sm leading-relaxed">
              বাংলাদেশের বিশ্বস্ত প্রিন্টিং ও ডিজাইন সার্ভিস — ভিজিটিং কার্ড,ফেস্টুন ,ব্যানার, প্যাকেজিং, সাইনবোর্ড, স্টিকার প্রিন্ট থেকে শুরু করে ডিজাইন সার্ভিস পর্যন্ত সবকিছু সাশ্রয়ী মূল্যে।
            </p>
          </div>

          {/* Useful Links */}
          <div>
            <h3 className="font-bold text-base mb-5">দরকারি লিংক</h3>
            <ul className="space-y-3">
              <li><Link to="/printing-products-service-bd" className="text-sm text-white/60 hover:text-white transition-colors flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />সব প্রোডাক্ট</Link></li>
              <li><Link to="/printing-service-blog" className="text-sm text-white/60 hover:text-white transition-colors flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />ব্লগ</Link></li>
              <li><Link to="/about" className="text-sm text-white/60 hover:text-white transition-colors flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />আমাদের সম্পর্কে</Link></li>
              <li><Link to="/contact" className="text-sm text-white/60 hover:text-white transition-colors flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />যোগাযোগ ও সহায়তা</Link></li>
              <li><Link to="/terms-privacy" className="text-sm text-white/60 hover:text-white transition-colors flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />শর্তাবলী ও গোপনীয়তা</Link></li>
              <li><Link to="/refund-policy" className="text-sm text-white/60 hover:text-white transition-colors flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />রিফান্ড পলিসি</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-bold text-base mb-5">যোগাযোগের তথ্য</h3>
            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <MapPin size={16} className="mt-0.5 text-amber-400 shrink-0" />
                <span className="text-sm text-white/60">{address}</span>
              </li>
              <li className="flex items-start gap-3">
                <Mail size={16} className="mt-0.5 text-amber-400 shrink-0" />
                <a href={`mailto:${email}`} className="text-sm text-white/60 hover:text-white transition-colors break-all">{email}</a>
              </li>
              <li className="flex items-start gap-3">
                <Phone size={16} className="mt-0.5 text-amber-400 shrink-0" />
                <a href={`tel:${phoneNumber}`} className="text-sm text-white/60 hover:text-white transition-colors">{phoneNumber}</a>
              </li>
            </ul>
          </div>

          {/* Follow Us */}
          <div>
            <h3 className="font-bold text-base mb-5">ফলো করুন</h3>
            <div className="flex gap-3 mb-6 flex-wrap">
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
            <a href="/" className="inline-flex items-center gap-3 bg-white/10 border border-white/20 rounded-xl px-5 py-3 hover:bg-white/15 transition-colors">
              <Globe size={28} className="text-white/80" />
              <div className="flex flex-col items-start leading-tight">
                <span className="text-[10px] text-white/60 uppercase tracking-wider">Available on the</span>
                <span className="text-sm font-bold text-white">Browser</span>
              </div>
            </a>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-white/10">
        <div className="max-w-[1400px] mx-auto px-6 lg:px-8 py-5 text-center text-xs text-white/40">
          <p>© {new Date().getFullYear()} Sun Printing & Packaging. সর্বস্বত্ব সংরক্ষিত।</p>
        </div>
      </div>
    </footer>);

};

export default ProfessionalFooter;