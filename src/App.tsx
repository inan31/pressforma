import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { I18nProvider } from "@/lib/i18n";
import { ThemeProvider } from "@/lib/theme";
import { UnitProvider } from "@/lib/useUnit";
import Layout from "@/components/layout/Layout";
import Home from "@/pages/Home";
import Calculator from "@/pages/Calculator";
import Spine from "@/pages/Spine";
import Forma from "@/pages/Forma";
import Combo from "@/pages/Combo";
import Wastage from "@/pages/Wastage";
import Cost from "@/pages/Cost";
import Quotation from "@/pages/Quotation";
import About from "@/pages/About";
import Brain from "@/pages/Brain";
import Settings from "@/pages/Settings";
import NotFound from "@/pages/NotFound";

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
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<Combo />} />
              <Route path="/welcome" element={<Home />} />
              <Route path="/brain" element={<Brain />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/calculator" element={<Calculator />} />
              <Route path="/spine" element={<Spine />} />
              <Route path="/forma" element={<Forma />} />
              <Route path="/combo" element={<Combo />} />
              <Route path="/wastage" element={<Wastage />} />
              <Route path="/cost" element={<Cost />} />
              <Route path="/quotation" element={<Quotation />} />
              <Route path="/about" element={<About />} />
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
