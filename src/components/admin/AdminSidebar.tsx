import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Layers, Settings, Users, ChevronLeft, ChevronRight, StickyNote, Images } from "lucide-react";
import { cn } from "@/lib/utils";

const menuItems = [
  { id: "categories", label: "প্রোডাক্ট ও ক্যাটাগরি", icon: Layers, path: "/admin/categories" },
  { id: "snippets", label: "কুইক Snippets", icon: StickyNote, path: "/admin/snippets" },
  { id: "quick-media", label: "কুইক Media", icon: Images, path: "/admin/quick-media" },
  { id: "users", label: "ইউজার ম্যানেজমেন্ট", icon: Users, path: "/admin/users" },
  { id: "settings", label: "সেটিংস", icon: Settings, path: "/admin/settings" },
];

const AdminSidebar = () => {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  const isActive = (path: string) => location.pathname.startsWith(path);

  return (
    <div
      className={cn(
        "bg-card border-r border-border flex flex-col transition-all duration-300 sticky top-14 self-start",
        collapsed ? "w-16" : "w-60"
      )}
      style={{ height: "calc(100vh - 3.5rem)" }}
    >
      <div className="p-3 border-b border-border flex items-center justify-between">
        {!collapsed && <span className="text-sm font-semibold text-foreground">Admin Panel</span>}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"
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
              "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
              isActive(item.path)
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <item.icon className="h-4 w-4 flex-shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </Link>
        ))}
      </nav>
    </div>
  );
};

export default AdminSidebar;
