import { useState } from "react";
import { Link, useLocation } from 'react-router-dom';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { 
  LayoutDashboard, 
  Layers, 
  FileText, 
  LogOut,
  ChevronLeft,
  ChevronRight,
  Globe,
  Package,
  Settings,
  HelpCircle,
  MessageSquare,
  Star,
  BookOpen,
  Megaphone,
  PanelTop,
  Users
} from 'lucide-react';
import { cn } from '@/lib/utils';

const menuItems = [
  { id: 'dashboard', label: 'ড্যাশবোর্ড', icon: LayoutDashboard, path: '/badmin' },
  { id: 'articles', label: 'আর্টিকেল', icon: FileText, path: '/badmin/articles' },
  { id: 'blog-hub', label: 'ব্লগ হাব', icon: BookOpen, path: '/badmin/blog-hub' },
  { id: 'categories', label: 'ক্যাটাগরি', icon: Layers, path: '/badmin/categories' },
  
  { id: 'quotations', label: 'কোটেশন', icon: MessageSquare, path: '/badmin/quotations' },
  { id: 'reviews', label: 'রিভিউ', icon: Star, path: '/badmin/reviews' },
  { id: 'customer-showcases', label: 'কাস্টমার শোকেস', icon: Users, path: '/badmin/customer-showcases' },
  { id: 'promo-banners', label: 'প্রোমো ব্যানার', icon: PanelTop, path: '/badmin/promo-banners' },
  { id: 'offers', label: 'অফার টিকার', icon: Megaphone, path: '/badmin/offers' },
  { id: 'faqs', label: 'FAQ', icon: HelpCircle, path: '/badmin/faqs' },
  { id: 'seo', label: 'SEO সেটিংস', icon: Globe, path: '/badmin/page-seo' },
  { id: 'settings', label: 'সেটিংস', icon: Settings, path: '/badmin/settings' },
];

const AdminSidebar = () => {
  const location = useLocation();
  const { user, signOut } = useAdminAuth();
  const [collapsed, setCollapsed] = useState(false);

  const isActive = (path: string) => {
    if (path === '/badmin') return location.pathname === '/badmin';
    return location.pathname.startsWith(path);
  };

  return (
    <div className={cn(
      "h-screen bg-card border-r border-border flex flex-col transition-all duration-300 sticky top-0",
      collapsed ? "w-16" : "w-64"
    )}>
      <div className="p-4 border-b border-border flex items-center justify-between">
        {!collapsed && (
          <h1 className="text-lg font-bold text-foreground">এডমিন প্যানেল</h1>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      <nav className="flex-1 p-2 space-y-1">
        {menuItems.map((item) => (
          <Link
            key={item.id}
            to={item.path}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
              isActive(item.path)
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <item.icon className="h-5 w-5 flex-shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </Link>
        ))}
      </nav>

      <div className="p-2 border-t border-border space-y-1">
        {!collapsed && user && (
          <div className="px-3 py-2">
            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
          </div>
        )}
        <button
          onClick={signOut}
          className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium w-full text-destructive hover:bg-destructive/10 transition-colors"
          )}
        >
          <LogOut className="h-5 w-5 flex-shrink-0" />
          {!collapsed && <span>লগআউট</span>}
        </button>
      </div>
    </div>
  );
};

export default AdminSidebar;
