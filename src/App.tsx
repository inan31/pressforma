import { SHOW_CUSTOMERS } from "@/lib/features";
import PinGate from "@/components/PinGate";
import { HelmetProvider } from 'react-helmet-async';
import SeoHead from '@/components/SeoHead';
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { I18nProvider } from "@/lib/i18n";
import { AutoTranslate } from "@/lib/autoTx";
import { ThemeProvider } from "@/lib/theme";
import { UnitProvider } from "@/lib/useUnit";
import Layout from "@/components/layout/Layout";
import ScrollToTop from "@/components/ScrollToTop";
import WorkNavigation from '@/components/WorkNavigation';
import Home from "@/pages/Home";
import Job from "@/pages/Job";
import Gang from "@/pages/Gang";
import Quotes from "@/pages/Quotes";
import Notes from "@/pages/Notes";
import Orders from "@/pages/Orders";
import Parties from "@/pages/Parties";
import Today from "@/pages/Today";
import Quotation from "@/pages/Quotation";
import About from "@/pages/About";
import OurCustomers from "@/pages/OurCustomers";
import Contact from "@/pages/Contact";
import TermsPrivacy from "@/pages/TermsPrivacy";
import RefundPolicy from "@/pages/RefundPolicy";
import Account from "@/pages/Account";
import PaperCutting from "@/pages/PaperCutting";
import SettingsPage from "@/pages/Settings";
import MarketRates from "@/pages/MarketRates";
import AuthPage from "@/pages/Auth";
import Books from "@/pages/Books";
import RecycleBin from "@/pages/RecycleBin";
import MemoryUsage from "@/pages/MemoryUsage";
import Admin from "@/pages/admin/Admin";
import AdminRoute from "@/components/AdminRoute";
import ResetPassword from "@/pages/ResetPassword";
import ProtectedRoute from "@/components/ProtectedRoute";
import { AuthProvider } from "@/hooks/useAuth";
import NotFound from "@/pages/NotFound";
import ToolLanding from "@/pages/ToolLanding";
import { SEO_TOOLS } from "@/lib/seoTools";

import { runMigrationIfNeeded } from "@/lib/settings/migrate";
import { installDebugHelpers } from "@/lib/settings/debug";

// Run one-time boot migration + install dev helpers.
runMigrationIfNeeded();
installDebugHelpers();


const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: Infinity, refetchOnWindowFocus: false, retry: 0 } },
});

// Stage 4: legacy URLs now redirect to /job so old bookmarks never 404.
const LEGACY_REDIRECTS = ["/forma", "/back-to-back", "/plan", "/brain", "/advisor", "/wastage", "/calculator", "/cost", "/combo", "/presstray", "/tray"];

const App = () => (
  <QueryClientProvider client={queryClient}>
  <ThemeProvider>
    <I18nProvider>
      <UnitProvider>
      <TooltipProvider delayDuration={200}>
        <AutoTranslate />
        <Toaster />
        <Sonner />
        <HelmetProvider><BrowserRouter><SeoHead />
          <AuthProvider>
          <ScrollToTop />
           <WorkNavigation />
          <Routes>
            {/* Public (indexable) pages; everything else requires login */}
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<AdminRoute />}><Route path="/badmin" element={<Admin />} /><Route path="/admin" element={<Navigate to="/badmin" replace />} /></Route>
            </Route>
            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route path="/terms-privacy" element={<TermsPrivacy />} />
              <Route path="/refund-policy" element={<Navigate to="/terms-privacy#refund" replace />} />
              <Route element={<ProtectedRoute />}>
                <Route path="/our-customers" element={SHOW_CUSTOMERS ? <OurCustomers /> : <Navigate to="/" replace />} />
                <Route path="/contact" element={<Contact />} />
                {SEO_TOOLS.map((t) => <Route key={t.slug} path={t.slug} element={<ToolLanding />} />)}
                <Route path="/cutting" element={<PaperCutting />} />
                <Route path="/spine" element={<Navigate to="/job?mode=spine" replace />} />
                <Route path="/quotation" element={<Quotation />} />
                <Route path="/job" element={<Job />} />
                <Route path="/gang" element={<Gang />} />
                <Route path="/magazine" element={<Navigate to="/job?mode=magazine" replace />} />
                <Route path="/quotes" element={<Quotes />} />
                <Route path="/books" element={<Books />} />
                <Route path="/recycle-bin" element={<RecycleBin />} />
                <Route path="/memory-usage" element={<MemoryUsage />} />
                <Route path="/orders" element={<PinGate area="orders"><Orders /></PinGate>} />
                <Route path="/parties" element={<PinGate area="parties"><Parties /></PinGate>} />
                <Route path="/parties/:partyId" element={<PinGate area="parties"><Parties /></PinGate>} />
                <Route path="/today" element={<Today />} />
                <Route path="/orders/:orderId" element={<PinGate area="orders"><Orders /></PinGate>} />
                <Route path="/notes" element={<PinGate area="notes"><Notes /></PinGate>} />
                <Route path="/notes/:folderId" element={<PinGate area="notes"><Notes /></PinGate>} />
                <Route path="/settings" element={<PinGate area="settings"><SettingsPage /></PinGate>} />
                <Route path="/market-rates" element={<MarketRates />} />
                <Route path="/account" element={<Account />} />
                {LEGACY_REDIRECTS.map((p) => (
                  <Route key={p} path={p} element={<Navigate to="/job" replace />} />
                ))}
              </Route>
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
          </AuthProvider>
        </BrowserRouter></HelmetProvider>
      </TooltipProvider>
      </UnitProvider>
    </I18nProvider>
  </ThemeProvider>
  </QueryClientProvider>
);


export default App;
