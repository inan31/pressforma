import { Link, useNavigate } from "react-router-dom";
import { Search, LogOut, Settings, Package } from "lucide-react";
import logoImg from "@/assets/logo.png";
import { useAuth } from "@/hooks/useAuth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

const AppHeader = () => {
  const { user, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 bg-card border-b border-border shadow-sm">
      <div className="max-w-[1600px] mx-auto px-4 h-14 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2 flex-shrink-0">
          <img src={logoImg} alt="Sun Printing" className="w-8 h-8 rounded-lg object-cover" />
          <div className="hidden sm:flex flex-col leading-tight">
            <span className="text-sm font-bold text-foreground">Sun Printing</span>
            <span className="text-[10px] text-muted-foreground">Internal Hub</span>
          </div>
        </Link>

        <button
          onClick={() => navigate("/search")}
          className="flex-1 max-w-xl flex items-center gap-2 px-3 h-9 bg-muted/60 hover:bg-muted text-muted-foreground rounded-lg text-sm transition-colors"
        >
          <Search className="h-4 w-4" />
          <span>প্রোডাক্ট খুঁজুন...</span>
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="rounded-full">
              <div className="w-8 h-8 rounded-full bg-primary/15 text-primary flex items-center justify-center text-sm font-semibold">
                {user?.email?.[0]?.toUpperCase() || "U"}
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <div className="px-2 py-1.5 text-xs text-muted-foreground truncate">{user?.email}</div>
            <div className="px-2 pb-1.5 text-[10px] font-medium uppercase tracking-wide text-primary">
              {isAdmin ? "Admin" : "Staff"}
            </div>
            <DropdownMenuSeparator />
            {isAdmin && (
              <>
                <DropdownMenuItem onClick={() => navigate("/admin/categories")}>
                  <Package className="h-4 w-4 mr-2" /> Manage Products
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/admin/settings")}>
                  <Settings className="h-4 w-4 mr-2" /> Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            )}
            <DropdownMenuItem onClick={signOut} className="text-destructive focus:text-destructive">
              <LogOut className="h-4 w-4 mr-2" /> লগআউট
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};

export default AppHeader;
