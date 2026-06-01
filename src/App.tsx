import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { I18nProvider } from "@/lib/i18n";
import { ThemeProvider } from "@/lib/theme";
import { UnitProvider } from "@/lib/useUnit";
import Layout from "@/components/layout/Layout";
import ScrollToTop from "@/components/ScrollToTop";
import Home from "@/pages/Home";
import Job from "@/pages/Job";
import Combo from "@/pages/Combo";
import Calculator from "@/pages/Calculator";
import Brain from "@/pages/Brain";
import Plan from "@/pages/Plan";
import Spine from "@/pages/Spine";
import Forma from "@/pages/Forma";
import Wastage from "@/pages/Wastage";
import Cost from "@/pages/Cost";
import Quotation from "@/pages/Quotation";
import About from "@/pages/About";
import Settings from "@/pages/Settings";
import PaperCutting from "@/pages/PaperCutting";
import Advisor from "@/pages/Advisor";
import NotFound from "@/pages/NotFound";
import { runMigrationIfNeeded } from "@/lib/settings/migrate";
import { installDebugHelpers } from "@/lib/settings/debug";

// Stage 1: run settings migration + install dev helpers exactly once on boot.
runMigrationIfNeeded();
installDebugHelpers();

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: Infinity, refetchOnWindowFocus: false, retry: 0 } },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
  <ThemeProvider>
    <I18nProvider>
      <UnitProvider>
      <TooltipProvider delayDuration={200}>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/plan" element={<Plan />} />
              <Route path="/tray" element={<Navigate to="/combo" replace />} />
              <Route path="/calculator" element={<Calculator />} />

              {/* Unified Combo Plate — Tray + Combo merged */}
              <Route path="/brain" element={<Brain />} />
              <Route path="/combo" element={<Combo />} />
              <Route path="/spine" element={<Spine />} />
              <Route path="/forma" element={<Forma />} />
              <Route path="/wastage" element={<Wastage />} />
              <Route path="/cost" element={<Cost />} />
              <Route path="/quotation" element={<Quotation />} />
              <Route path="/about" element={<About />} />
              <Route path="/cutting" element={<PaperCutting />} />
              <Route path="/advisor" element={<Advisor />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
      </UnitProvider>
    </I18nProvider>
  </ThemeProvider>
  </QueryClientProvider>
);

export default App;
