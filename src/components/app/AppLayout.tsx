import { ReactNode } from "react";
import AppHeader from "./AppHeader";

interface AppLayoutProps {
  children: ReactNode;
  hideHeader?: boolean;
}

const AppLayout = ({ children, hideHeader }: AppLayoutProps) => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {!hideHeader && <AppHeader />}
      <main className="flex-1">{children}</main>
    </div>
  );
};

export default AppLayout;
