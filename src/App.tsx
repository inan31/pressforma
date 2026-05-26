import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { AuthProvider } from "@/hooks/useAuth";
import ScrollToTop from "@/components/ScrollToTop";

// Eager load most-visited pages for fast navigation (no white flash)
import Index from "./pages/Index";
import SearchPage from "./pages/SearchPage";
import ProductDetailPage from "./pages/ProductDetailPage";

// Lazy load less-visited pages
const CategoryPage = lazy(() => import("./pages/CategoryPage"));
const MenuPage = lazy(() => import("./pages/MenuPage"));
const TermsPrivacyPage = lazy(() => import("./pages/TermsPrivacyPage"));
const RefundPolicyPage = lazy(() => import("./pages/RefundPolicyPage"));
const ContactPage = lazy(() => import("./pages/ContactPage"));
const AboutUsPage = lazy(() => import("./pages/AboutUsPage"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Auth = lazy(() => import("./pages/Auth"));

const BlogPage = lazy(() => import("./pages/BlogPage"));
const BlogPostPage = lazy(() => import("./pages/BlogPostPage"));

// Lazy load admin pages
const SettingsAdmin = lazy(() => import("./pages/admin/SettingsAdmin"));
const PageSeoAdmin = lazy(() => import("./pages/admin/PageSeoAdmin"));
const CategoriesAdmin = lazy(() => import("./pages/admin/CategoriesAdmin"));
const ProductEditor = lazy(() => import("./pages/admin/ProductEditor"));
const FAQAdmin = lazy(() => import("./pages/admin/FAQAdmin"));
const QuotationsAdmin = lazy(() => import("./pages/admin/QuotationsAdmin"));
const ReviewsAdmin = lazy(() => import("./pages/admin/ReviewsAdmin"));
const AdminLogin = lazy(() => import("./pages/admin/AdminLogin"));
const BlogAdminLayout = lazy(() => import("./components/admin/BlogAdminLayout"));
const ArticlesManagement = lazy(() => import("./pages/admin/ArticlesManagement"));
const ArticleEditor = lazy(() => import("./pages/admin/ArticleEditor"));
const BlogDashboard = lazy(() => import("./pages/admin/BlogDashboard"));
const BlogHubAdmin = lazy(() => import("./pages/admin/BlogHubAdmin"));
const OffersTickerAdmin = lazy(() => import("./pages/admin/OffersTickerAdmin"));
const PromoBannersAdmin = lazy(() => import("./pages/admin/PromoBannersAdmin"));
const CustomerShowcasesAdmin = lazy(() => import("./pages/admin/CustomerShowcasesAdmin"));
const OurCustomersPage = lazy(() => import("./pages/OurCustomersPage"));

const PageLoader = () => (
  <div className="min-h-screen bg-background">
    {/* Skeleton header */}
    <div className="h-14 border-b border-border bg-card flex items-center px-4 gap-3">
      <div className="w-8 h-8 rounded-full bg-muted animate-pulse" />
      <div className="h-4 w-32 bg-muted rounded animate-pulse" />
      <div className="ml-auto w-8 h-8 rounded-full bg-muted animate-pulse" />
    </div>
    {/* Skeleton content */}
    <div className="p-4 space-y-4">
      <div className="h-5 w-48 bg-muted rounded animate-pulse" />
      <div className="grid grid-cols-2 gap-3">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="bg-card border border-border rounded-xl p-3 space-y-2">
            <div className="aspect-square bg-muted rounded-lg animate-pulse" />
            <div className="h-3 w-3/4 bg-muted rounded animate-pulse" />
            <div className="h-3 w-1/2 bg-muted rounded animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  </div>
);

const BlogSlugRedirect = () => {
  const { slug } = useParams();
  return <Navigate to={`/printing-service-blog/${slug}`} replace />;
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      gcTime: 1000 * 60 * 10,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <ScrollToTop />
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/product/:productSlug" element={<ProductDetailPage />} />
                <Route path="/category/:categorySlug" element={<CategoryPage />} />
                <Route path="/printing-products-service-bd" element={<SearchPage />} />
                <Route path="/search" element={<Navigate to="/printing-products-service-bd" replace />} />
                <Route path="/products" element={<Navigate to="/printing-products-service-bd" replace />} />
                <Route path="/menu" element={<MenuPage />} />
                <Route path="/terms-privacy" element={<TermsPrivacyPage />} />
                <Route path="/refund-policy" element={<RefundPolicyPage />} />
                <Route path="/about" element={<AboutUsPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/our-customers" element={<OurCustomersPage />} />
                <Route path="/printing-service-blog" element={<BlogPage />} />
                <Route path="/printing-service-blog/:slug" element={<BlogPostPage />} />
                <Route path="/blog" element={<Navigate to="/printing-service-blog" replace />} />
                <Route path="/blog/:slug" element={<BlogSlugRedirect />} />
                {/* Admin Routes — hidden path for security */}
                <Route path="/badmin/login" element={<AdminLogin />} />
                <Route path="/badmin" element={<BlogAdminLayout />}>
                  <Route index element={<BlogDashboard />} />
                  <Route path="articles" element={<ArticlesManagement />} />
                  <Route path="articles/new" element={<ArticleEditor />} />
                  <Route path="articles/:id/edit" element={<ArticleEditor />} />
                  <Route path="blog-hub" element={<BlogHubAdmin />} />
                  <Route path="categories" element={<CategoriesAdmin />} />
                  <Route path="products/new" element={<ProductEditor />} />
                  <Route path="products/:id/edit" element={<ProductEditor />} />
                  <Route path="quotations" element={<QuotationsAdmin />} />
                  <Route path="reviews" element={<ReviewsAdmin />} />
                  <Route path="promo-banners" element={<PromoBannersAdmin />} />
                  <Route path="offers" element={<OffersTickerAdmin />} />
                  <Route path="customer-showcases" element={<CustomerShowcasesAdmin />} />
                  <Route path="faqs" element={<FAQAdmin />} />
                  <Route path="settings" element={<SettingsAdmin />} />
                  <Route path="page-seo" element={<PageSeoAdmin />} />
                </Route>
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;
