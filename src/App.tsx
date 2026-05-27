import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import ScrollToTop from "@/components/ScrollToTop";
import RequireAuth from "@/components/RequireAuth";

import Index from "./pages/Index";
import SearchPage from "./pages/SearchPage";
import ProductDetailPage from "./pages/ProductDetailPage";

const CategoryPage = lazy(() => import("./pages/CategoryPage"));
const NotFound = lazy(() => import("./pages/NotFound"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const SettingsAdmin = lazy(() => import("./pages/admin/SettingsAdmin"));
const CategoriesAdmin = lazy(() => import("./pages/admin/CategoriesAdmin"));
const ProductEditor = lazy(() => import("./pages/admin/ProductEditor"));
const AdminLayout = lazy(() => import("./components/admin/AdminLayout"));
const UsersAdmin = lazy(() => import("./pages/admin/UsersAdmin"));
const SnippetsAdmin = lazy(() => import("./pages/admin/SnippetsAdmin"));
const QuickMediaAdmin = lazy(() => import("./pages/admin/QuickMediaAdmin"));

const PageLoader = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
  </div>
);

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
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <ScrollToTop />
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route element={<RequireAuth />}>
                <Route path="/" element={<Index />} />
                <Route path="/product/:productSlug" element={<ProductDetailPage />} />
                <Route path="/category/:categorySlug" element={<CategoryPage />} />
                <Route path="/search" element={<SearchPage />} />
                <Route path="/printing-products-service-bd" element={<Navigate to="/search" replace />} />

                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<Navigate to="/admin/categories" replace />} />
                  <Route path="categories" element={<CategoriesAdmin />} />
                  <Route path="products/new" element={<ProductEditor />} />
                  <Route path="products/:id/edit" element={<ProductEditor />} />
                  <Route path="settings" element={<SettingsAdmin />} />
                  <Route path="users" element={<UsersAdmin />} />
                  <Route path="snippets" element={<SnippetsAdmin />} />
                  <Route path="quick-media" element={<QuickMediaAdmin />} />
                </Route>
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
