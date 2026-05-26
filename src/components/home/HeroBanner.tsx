import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Search, Sparkles, Package, LayoutGrid } from "lucide-react";
import { useState } from "react";

const HeroBanner = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/printing-products-service-bd?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate("/printing-products-service-bd");
    }
  };

  return (
    <section
      className="relative overflow-hidden py-10 md:py-16 lg:py-14 px-6 lg:px-10"
      style={{
        background: "linear-gradient(135deg, hsl(220 65% 10%) 0%, hsl(225 60% 16%) 30%, hsl(230 55% 22%) 60%, hsl(240 50% 26%) 100%)"
      }}>

          {/* Decorative glows */}
          <div
        className="absolute inset-0 opacity-30"
        style={{
          background: "radial-gradient(ellipse at 30% 20%, hsl(259 94% 51% / 0.3) 0%, transparent 50%), radial-gradient(ellipse at 70% 80%, hsl(38 92% 50% / 0.2) 0%, transparent 50%)"
        }} />

          {/* Floating dots pattern */}
          <div className="absolute inset-0 opacity-[0.04]" style={{
        backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)",
        backgroundSize: "24px 24px"
      }} />

          <div className="relative z-10 max-w-3xl mx-auto text-center">
            <h1 className="text-2xl md:text-3xl lg:text-5xl font-bold text-white mb-3 leading-tight">
              প্রিন্টিং সার্ভিস বাংলাদেশ — ডিজাইন থেকে ডেলিভারি,{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-amber-400 to-orange-500">
                সবকিছু এক প্ল্যাটফর্মে
              </span>
            </h1>
            <p className="text-sm md:text-base lg:text-lg text-white/70 mb-6 max-w-xl mx-auto leading-relaxed">
              ভিজিটিং কার্ড, ব্যানার, প্যাকেজিং, স্টিকার, সাইনবোর্ড, আইডি কার্ড — সেরা মানের প্রিন্টিং সাশ্রয়ী মূল্যে, সারাদেশে ডেলিভারি
            </p>

            {/* Search Bar */}
            <form onSubmit={handleSearch} className="max-w-lg mx-auto mb-6">
              <div className="relative">
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="প্রোডাক্ট খুঁজুন... (যেমন: ভিজিটিং কার্ড)"
              className="w-full h-12 pl-11 pr-28 rounded-full bg-white/95 backdrop-blur text-foreground text-sm border-0 outline-none placeholder:text-muted-foreground" />

                <Button
              type="submit"
              size="sm"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full px-5 h-9 bg-gradient-to-r from-primary to-accent text-white font-medium">

                  খুঁজুন
                </Button>
              </div>
            </form>

            {/* Stats Badges */}
            <div className="flex items-center justify-center gap-3 md:gap-6 flex-wrap">
              <div className="flex items-center gap-1.5 text-white/80 text-xs md:text-sm">
                <Package size={15} className="text-amber-400" />
                <span>অসংখ্য প্রোডাক্ট</span>
              </div>
              <div className="w-px h-4 bg-white/20 hidden md:block" />
              <div className="flex items-center gap-1.5 text-white/80 text-xs md:text-sm">
                <LayoutGrid size={15} className="text-emerald-400" />
                <span>ক্যাটাগরি</span>
              </div>
              <div className="w-px h-4 bg-white/20 hidden md:block" />
              <div className="flex items-center gap-1.5 text-white/80 text-xs md:text-sm">
                
                
              </div>
            </div>

            {/* CTA */}
            <div className="mt-6">
              <Button
            variant="accent"
            size="lg"
            className="rounded-full px-8 group"
            onClick={() => navigate("/printing-products-service-bd")}>

                <Sparkles className="w-4 h-4 mr-1 group-hover:animate-pulse" />
                সব প্রোডাক্ট দেখুন
              </Button>
            </div>
          </div>
    </section>);

};

export default HeroBanner;