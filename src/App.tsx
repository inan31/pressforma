import { EnglishDigitsOnly } from "@/lib/englishDigits";
import { SHOW_CUSTOMERS } from "@/lib/features";
import PinGate from "@/components/PinGate";
import { HelmetProvider } from 'react-helmet-async';
import SeoHead from '@/components/SeoHead';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { I18nProvider } from "@/lib/i18n";
import { AutoTranslate } from "@/lib/autoTx";
import { CurrencySwap } from "@/lib/currency";
import { ThemeProvider } from "@/lib/theme";
import { UnitProvider } from "@/lib/useUnit";
import Layout from "@/components/layout/Layout";
import ScrollToTop from "@/components/ScrollToTop";
import WorkNavigation from '@/components/WorkNavigation';
import Home from "@/pages/Home";
import { lazy, Suspense, useEffect, type ComponentType } from "react";

// Pages load on first use so the app opens fast; all of them are fetched quietly
// in the background right after start-up, so later taps open instantly.
const LOADERS: (() => Promise<unknown>)[] = [];
function page<T extends ComponentType<any>>(load: () => Promise<{ default: T }>) { LOADERS.push(load); return lazy(load); }
const Job = page(() => import("@/pages/Job"));
const Gang = page(() => import("@/pages/Gang"));
const Quotes = page(() => import("@/pages/Quotes"));
const Notes = page(() => import("@/pages/Notes"));
const QuickTasks = page(() => import("@/pages/QuickTasks"));
const Orders = page(() => import("@/pages/Orders"));
const Parties = page(() => import("@/pages/Parties"));
const Today = page(() => import("@/pages/Today"));
const Quotation = page(() => import("@/pages/Quotation"));
const About = page(() => import("@/pages/About"));

const OurCustomers = page(() => import("@/pages/OurCustomers"));
const Contact = page(() => import("@/pages/Contact"));
const TermsPrivacy = page(() => import("@/pages/TermsPrivacy"));
const Manual = page(() => import("@/pages/Manual"));
const Account = page(() => import("@/pages/Account"));
const Notices = page(() => import("@/pages/Notices"));
const PaperCutting = page(() => import("@/pages/PaperCutting"));
const SettingsPage = page(() => import("@/pages/Settings"));
const MarketRates = page(() => import("@/pages/MarketRates"));
const AuthPage = page(() => import("@/pages/Auth"));
const Books = page(() => import("@/pages/Books"));
const RecycleBin = page(() => import("@/pages/RecycleBin"));
const MemoryUsage = page(() => import("@/pages/MemoryUsage"));
const Admin = page(() => import("@/pages/admin/Admin"));
const BookStudio = page(() => import("@/pages/BookStudio"));
const BookStudio2 = page(() => import("@/pages/BookStudio2"));
const BookStudio3 = page(() => import("@/pages/BookStudio3"));
const BookStudio4 = page(() => import("@/pages/BookStudio4"));
const Verified = page(() => import("@/pages/Verified"));
const ResetPassword = page(() => import("@/pages/ResetPassword"));
const ShortLink = page(() => import("@/pages/ShortLink"));
const PlansPage = page(() => import("@/pages/Plans"));
const RegisterPage = page(() => import("@/pages/Register"));
const CheckoutPage = page(() => import("@/pages/Checkout"));
const AiEstimator = page(() => import("@/pages/AiEstimator"));
const NotFound = page(() => import("@/pages/NotFound"));
const ToolLanding = page(() => import("@/pages/ToolLanding"));
function PreloadPages() {
  useEffect(() => {
    const run = () => LOADERS.forEach((l, i) => window.setTimeout(() => { void l().catch(() => {}); }, i * 120));
    const w = window as Window & { requestIdleCallback?: (f: () => void) => number };
    const t = w.requestIdleCallback ? w.requestIdleCallback(run) : window.setTimeout(run, 1500);
    return () => { if (!w.requestIdleCallback) clearTimeout(t); };
  }, []);
  return null;
}
const PageWait = () => <div className="min-h-[50vh]" aria-busy="true" />;

import AdminRoute from "@/components/AdminRoute";
import ProtectedRoute from "@/components/ProtectedRoute";
import { AuthProvider } from "@/hooks/useAuth";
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
        <CurrencySwap />
        <EnglishDigitsOnly />
        <Toaster />
        <Sonner />
        <HelmetProvider><BrowserRouter><SeoHead />
          <AuthProvider>
          <ScrollToTop />
           <WorkNavigation />
          <PreloadPages />
          <Suspense fallback={<PageWait />}>
          <Routes>
            {/* Public (indexable) pages; everything else requires login */}
            <Route path="/verified" element={<Verified />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/r/:code" element={<ShortLink />} />
            <Route path="/reset/:code" element={<ShortLink />} />
            <Route path="/signin" element={<AuthPage />} />
            <Route path="/auth" element={<LegacyAuthRedirect />} />
            <Route path="/plans" element={<PlansPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<AdminRoute />}><Route path="/badmin" element={<Admin />} /><Route path="/book-studio" element={<BookStudio />} /><Route path="/book-studio-2" element={<BookStudio2 />} /><Route path="/book-studio-3" element={<BookStudio3 />} /><Route path="/book-studio-4" element={<BookStudio4 />} /></Route>
            </Route>
            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route path="/faq" element={<Navigate to="/" replace />} />

              <Route path="/terms-privacy" element={<TermsPrivacy />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/manual" element={<Manual />} />
              <Route path="/help" element={<Navigate to="/manual" replace />} />
              <Route path="/refund-policy" element={<Navigate to="/terms-privacy#refund" replace />} />
              <Route element={<ProtectedRoute />}>
                <Route path="/our-customers" element={SHOW_CUSTOMERS ? <OurCustomers /> : <Navigate to="/" replace />} />
                {SEO_TOOLS.map((t) => <Route key={t.slug} path={t.slug} element={<ToolLanding />} />)}
                <Route path="/cutting" element={<PaperCutting />} />
                <Route path="/spine" element={<Navigate to="/job?mode=spine" replace />} />
                <Route path="/quotation" element={<Quotation />} />
                <Route path="/job" element={<Job />} />
                <Route path="/ai-estimator" element={<AiEstimator />} />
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
                <Route path="/quick-tasks" element={<PinGate area="quick"><QuickTasks /></PinGate>} />
                <Route path="/notes/:folderId" element={<PinGate area="notes"><Notes /></PinGate>} />
                <Route path="/settings" element={<PinGate area="settings"><SettingsPage /></PinGate>} />
                <Route path="/market-rates" element={<MarketRates />} />
                <Route path="/account" element={<Account />} />
                <Route path="/notices" element={<Notices />} />
                {LEGACY_REDIRECTS.map((p) => (
                  <Route key={p} path={p} element={<Navigate to="/job" replace />} />
                ))}
              </Route>
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
          </Suspense>
          </AuthProvider>
        </BrowserRouter></HelmetProvider>
      </TooltipProvider>
      </UnitProvider>
    </I18nProvider>
  </ThemeProvider>
  </QueryClientProvider>
);


function LegacyAuthRedirect() { const l = useLocation(); return <Navigate to={`/signin${l.search}${l.hash}`} replace state={l.state} />; }

export default App;
