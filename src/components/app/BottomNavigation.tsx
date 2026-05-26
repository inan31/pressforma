import { Link, useLocation } from "react-router-dom";
import { Home, Search, BookOpen, Menu, Users } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons/SocialIcons";

const BottomNavigation = () => {
  const location = useLocation();
  const currentPath = location.pathname;

  const navItems = [
    { path: "/", icon: Home, label: "হোম" },
    { path: "/printing-products-service-bd", icon: Search, label: "ক্যাটাগরি" },
    { path: "/whatsapp", icon: null as any, label: "WhatsApp", isWhatsApp: true },
    { path: "/our-customers", icon: Users, label: "কাস্টমার" },
    { path: "/printing-service-blog", icon: BookOpen, label: "ব্লগ" },
    { path: "/menu", icon: Menu, label: "মেনু" },
  ];

  const handleClick = (item: typeof navItems[0], e: React.MouseEvent) => {
    if (item.isWhatsApp) {
      e.preventDefault();
      window.open("https://wa.me/8801349241386?text=" + encodeURIComponent("আসসালামু আলাইকুম, Sun Printing & Packaging-এ স্বাগতম।\nআমি একটি প্রিন্টিং সার্ভিস সম্পর্কে জানতে চাই —\n\n► প্রোডাক্ট/সার্ভিস: \n► পরিমাণ (Quantity): \n► ডেলিভারি এলাকা: \n\nঅনুগ্রহ করে বিস্তারিত জানাবেন।"), "_blank");
    }
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border/50 shadow-[0_-4px_20px_-4px_hsl(0_0%_0%/0.1)] safe-area-bottom">
      <div className="flex items-center justify-around h-[68px] max-w-lg mx-auto px-1">
        {navItems.map((item) => {
          const isActive = currentPath === item.path;
          const Icon = item.icon;

          const content = (
            <div className={`relative flex flex-col items-center justify-center flex-1 h-full py-1.5 transition-all duration-200 touch-manipulation press-effect ${
              isActive ? "text-primary" : "text-muted-foreground active:text-foreground"
            }`}>
              {isActive && (
                <div className="absolute top-1.5 w-10 h-1 bg-primary rounded-full" />
              )}
              <div className={`relative flex items-center justify-center w-9 h-9 rounded-xl transition-all duration-200 ${
                item.isWhatsApp ? "bg-[#25D366]" : isActive ? "bg-primary/10" : "active:bg-muted"
              }`}>
                {item.isWhatsApp ? (
                  <WhatsAppIcon size={20} className="text-white" />
                ) : (
                  <Icon size={20} className={`transition-transform duration-200 ${
                    isActive ? "stroke-[2.5] scale-105" : ""
                  }`} />
                )}
              </div>
              <span className={`text-[9px] mt-0.5 font-medium transition-all duration-200 ${
                isActive ? "font-bold text-primary" : item.isWhatsApp ? "text-[#25D366]" : ""
              }`}>
                {item.label}
              </span>
            </div>
          );

          if (item.isWhatsApp) {
            return (
              <a key={item.path} href="#" onClick={(e) => handleClick(item, e)} className="flex-1 h-full">
                {content}
              </a>
            );
          }

          return (
            <Link key={item.path} to={item.path} className="flex-1 h-full">
              {content}
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNavigation;
