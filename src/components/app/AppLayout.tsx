import { ReactNode } from "react";
import AppHeader from "./AppHeader";
import BottomNavigation from "./BottomNavigation";
import DesktopNavbar from "./DesktopNavbar";
import ProfessionalFooter from "./ProfessionalFooter";


interface AppLayoutProps {
  children: ReactNode;
  hideHeader?: boolean;
  hideNav?: boolean;
  darkMode?: boolean;
}

const AppLayout = ({ children, hideHeader, hideNav, darkMode }: AppLayoutProps) => {
  // Apply dark class to document for global dark mode
  if (darkMode && typeof document !== 'undefined') {
    document.documentElement.classList.add('dark');
  }

  return (
    <div className="min-h-screen bg-background flex flex-col overflow-x-hidden">
      {/* Desktop Navbar - visible only on lg screens and above */}
      <div className="hidden lg:block">
        <DesktopNavbar />
      </div>
      
      {/* Mobile Header - visible only below lg screens */}
      {!hideHeader && (
        <div className="lg:hidden">
          <AppHeader />
        </div>
      )}
      
      <main className="flex-1 pb-20 lg:pb-0">
        {children}
      </main>
      
      {/* Desktop Footer */}
      <div className="hidden lg:block">
        <ProfessionalFooter />
      </div>
      
      {/* Bottom Navigation - visible only below lg screens */}
      {!hideNav && (
        <div className="lg:hidden">
          <BottomNavigation />
        </div>
      )}
    </div>
  );
};

export default AppLayout;
