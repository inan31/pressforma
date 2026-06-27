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
import Quotes from "@/pages/Quotes";
import Spine from "@/pages/Spine";
import Forma from "@/pages/Forma";
import BackToBack from "@/pages/BackToBack";
import Quotation from "@/pages/Quotation";
import About from "@/pages/About";
import Settings from "@/pages/Settings";
import PaperCutting from "@/pages/PaperCutting";
import NotFound from "@/pages/NotFound";
import { runMigrationIfNeeded } from "@/lib/settings/migrate";
import { installDebugHelpers } from "@/lib/settings/debug";

// Stage 1: run settings migration + install dev helpers exactly once on boot.
runMigrationIfNeeded();
installDebugHelpers();
// Stage 2: migrate legacy Rates → v2 simplified settings (idempotent, backed up).
import("@/lib/settings/v2/migrate").then((m) => m.runMigrationV2());

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: Infinity, refetchOnWindowFocus: false, retry: 0 } },
});

// Stage 4: legacy URLs now redirect to /job so old bookmarks never 404.
const LEGACY_REDIRECTS = ["/plan", "/brain", "/advisor", "/wastage", "/calculator", "/cost", "/combo", "/presstray", "/tray"];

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
              <Route path="/job" element={<Job />} />
              <Route path="/cutting" element={<PaperCutting />} />
              <Route path="/spine" element={<Spine />} />
              <Route path="/forma" element={<Forma />} />
              <Route path="/back-to-back" element={<BackToBack />} />
              <Route path="/quotation" element={<Quotation />} />
              <Route path="/quotes" element={<Quotes />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/about" element={<About />} />
              {LEGACY_REDIRECTS.map((p) => (
                <Route key={p} path={p} element={<Navigate to="/job" replace />} />
              ))}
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
