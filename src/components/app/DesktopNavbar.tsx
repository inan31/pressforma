import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Search, Loader2, Tag } from "lucide-react";
import logoImg from "@/assets/logo.png";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const navLinks = [
  { to: "/", label: "হোম" },
  { to: "/printing-products-service-bd", label: "সব প্রোডাক্ট" },
  { to: "/our-customers", label: "আমাদের কাস্টমার" },
  { to: "/about", label: "আমাদের সম্পর্কে" },
  { to: "/terms-privacy", label: "শর্তাবলী ও গোপনীয়তা" },
  { to: "/refund-policy", label: "রিফান্ড পলিসি" },
  { to: "/printing-service-blog", label: "ব্লগ" },
  { to: "/contact", label: "যোগাযোগ" },
];

const DesktopNavbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const { data: headlines, isLoading: loadingHeadlines } = useQuery({
    queryKey: ['news-ticker'],
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('news_ticker')
        .select('*')
        .eq('is_active', true)
        .order('sort_order');
      if (error) throw error;
      return data;
    },
  });

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  };

  return (
    <div className="sticky top-0 z-50">
      <nav className="bg-navbar-bg shadow-lg">
        <div className="max-w-[1600px] mx-auto px-4">
          <div className="flex items-center justify-between h-[52px]">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2 pr-4 flex-shrink-0">
              <img src={logoImg} alt="Sun Printing & Packaging" className="w-9 h-9 rounded-full object-cover" />
              <span className="text-primary-foreground font-semibold text-sm whitespace-nowrap">Sun Printing & Packaging</span>
            </Link>

            {/* Desktop Nav Links */}
            <div className="hidden lg:flex items-center gap-0.5 ml-auto">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`px-3 py-1.5 text-[13px] font-medium transition-all whitespace-nowrap rounded-lg ${
                    isActive(link.to)
                      ? "bg-red-600 text-white shadow-md"
                      : "text-primary-foreground/75 hover:bg-white/10 hover:text-primary-foreground"
                  }`}
                >
                  {link.label}
                </Link>
              ))}

              {/* Search */}
              <button
                onClick={() => navigate('/printing-products-service-bd')}
                className="px-2.5 py-1.5 transition-colors rounded-lg text-primary-foreground/70 hover:text-primary-foreground hover:bg-white/10 ml-1"
              >
                <Search size={17} />
              </button>

              {/* Promo Badge */}
              <div className="ml-2 px-3.5 py-1.5 bg-gradient-to-r from-navbar-amber to-navbar-orange rounded-full flex items-center gap-1.5 animate-pulse cursor-default">
                <Tag size={12} className="text-primary-foreground" />
                <span className="text-primary-foreground text-xs font-bold whitespace-nowrap">১০০৳ ছাড় প্রথম অর্ডারে!</span>
              </div>
            </div>

            {/* Mobile hamburger */}
            <div className="lg:hidden flex items-center gap-2">
              <button className="p-2 text-primary-foreground hover:bg-primary-foreground/10 rounded-lg" onClick={() => navigate('/printing-products-service-bd')}>
                <Search size={20} />
              </button>
              <button className="p-2 text-primary-foreground hover:bg-primary-foreground/10 rounded-lg" onClick={() => setIsMenuOpen(!isMenuOpen)}>
                {isMenuOpen ? <span className="text-primary-foreground text-xl">✕</span> : <span className="text-primary-foreground text-xl">☰</span>}
              </button>
            </div>
          </div>

          {isMenuOpen && (
            <div className="lg:hidden py-4 border-t border-primary-foreground/10 animate-fade-in">
              <div className="flex flex-col gap-1">
                {navLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setIsMenuOpen(false)}
                    className={`px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                      isActive(link.to)
                        ? "bg-red-600 text-white"
                        : "text-primary-foreground/90 hover:bg-primary-foreground/10"
                    }`}
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Ticker */}
      <div className="bg-ticker-bg border-b border-ticker-border overflow-hidden">
        <div className="max-w-[1600px] mx-auto flex items-center">
          <div className="bg-navbar-active px-4 py-2 flex-shrink-0">
            <span className="text-primary-foreground text-xs font-bold whitespace-nowrap">অফার :</span>
          </div>
          <div className="overflow-hidden flex-1 py-2 px-3">
            {loadingHeadlines ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-3 w-3 animate-spin text-navbar-bg" />
                <span className="text-navbar-bg text-xs">লোড হচ্ছে...</span>
              </div>
            ) : (
              <div className="ticker-scroll flex items-center gap-6 whitespace-nowrap">
                {headlines && headlines.length > 0 ? (
                  [...headlines, ...headlines].map((item, index) => (
                    <a key={index} href={item.link || "#"} className="flex items-center gap-2 text-navbar-bg text-xs font-medium hover:underline">
                      <span className="text-navbar-active">◉</span>
                      {item.headline}
                    </a>
                  ))
                ) : (
                  <span className="text-navbar-bg text-xs">সেরা মানের প্রিন্টিং সেবা — WhatsApp এ অর্ডার করুন!</span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DesktopNavbar;
