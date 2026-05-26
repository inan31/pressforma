import { Bell, User } from "lucide-react";
import logoImg from "@/assets/logo.png";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface AppHeaderProps {
  showBack?: boolean;
  title?: string;
}

const AppHeader = ({ showBack, title }: AppHeaderProps) => {
  // Fetch news ticker items from database (same as desktop)
  const { data: tickerItems = [] } = useQuery({
    queryKey: ['news-ticker-mobile'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('news_ticker')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      
      if (error) throw error;
      return data || [];
    },
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });

  return (
    <header className="sticky top-0 z-40">
      {/* Top Bar */}
      <div className="bg-[#1a1f4e] text-white">
        <div className="relative flex items-center justify-center h-12 px-2 max-w-lg mx-auto lg:max-w-[1400px]">
          {/* Centered Logo + Text */}
          <Link to="/" className="flex items-center gap-1.5">
            <img src={logoImg} alt="Sun Printing & Packaging" className="h-8 w-8 rounded-full object-cover" />
            <span className="text-white font-bold text-base leading-none">
              Sun Printing & Packaging
            </span>
          </Link>

          {/* Right Actions - Positioned absolute */}
          <div className="absolute right-2 flex items-center gap-0.5">
            <button
              className="relative p-1.5 rounded-md hover:bg-white/10 transition-colors"
              aria-label="Notifications"
            >
              <div className="w-6 h-6 bg-white/10 rounded-md flex items-center justify-center">
                <Bell size={14} className="text-white" />
              </div>
              <span className="absolute top-0.5 right-0.5 w-2 h-2 bg-red-500 rounded-full" />
            </button>
            <button
              className="p-1.5 rounded-md hover:bg-white/10 transition-colors"
              aria-label="Account"
            >
              <div className="w-6 h-6 bg-white/10 rounded-md flex items-center justify-center">
                <User size={14} className="text-white" />
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Ticker Bar */}
      <div className="bg-[#1a1f4e]">
        <div className="flex items-center h-7 max-w-lg mx-auto lg:max-w-[1400px]">
          <span className="bg-red-600 text-white text-[10px] font-bold px-2.5 py-1 whitespace-nowrap flex-shrink-0">
            অফার :
          </span>

          <div className="flex-1 bg-white flex items-center h-full px-2 overflow-hidden">
            <div className="flex items-center gap-5 animate-marquee whitespace-nowrap">
              {tickerItems.length > 0 ? (
                <>
                  {tickerItems.map((item) => (
                    item.link ? (
                      <Link 
                        key={item.id} 
                        to={item.link}
                        className="flex items-center gap-1 whitespace-nowrap hover:text-primary transition-colors"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                        <span className="text-[11px] text-gray-800 font-medium hover:text-primary">
                          {item.headline}
                        </span>
                      </Link>
                    ) : (
                      <div key={item.id} className="flex items-center gap-1 whitespace-nowrap">
                        <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
                        <span className="text-[11px] text-gray-800 font-medium">{item.headline}</span>
                      </div>
                    )
                  ))}
                  {/* Duplicate for seamless loop */}
                  {tickerItems.map((item) => (
                    item.link ? (
                      <Link 
                        key={`dup-${item.id}`} 
                        to={item.link}
                        className="flex items-center gap-1 whitespace-nowrap hover:text-primary transition-colors"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                        <span className="text-[11px] text-gray-800 font-medium hover:text-primary">
                          {item.headline}
                        </span>
                      </Link>
                    ) : (
                      <div key={`dup-${item.id}`} className="flex items-center gap-1 whitespace-nowrap">
                        <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
                        <span className="text-[11px] text-gray-800 font-medium">{item.headline}</span>
                      </div>
                    )
                  ))}
                </>
              ) : (
                <span className="text-[11px] text-gray-500">কোনো নতুন খবর নেই</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default AppHeader;
