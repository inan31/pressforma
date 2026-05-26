import { useState, useRef, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import AppLayout from "@/components/app/AppLayout";
import { useProductCategories } from "@/hooks/useProductCategories";
import { useProducts, useFeaturedProducts, Product, sortProductsDefault } from "@/hooks/useProducts";
import { useAllProductCategories } from "@/hooks/useProductCategories";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { usePageSeo } from "@/hooks/usePageSeo";
import { usePrerenderReady } from "@/hooks/usePrerenderReady";
import ProductCategoryCard from "@/components/marketplace/ProductCategoryCard";
import ProductCard from "@/components/marketplace/ProductCard";
import ProductModal from "@/components/marketplace/ProductModal";
import FloatingWhatsApp from "@/components/marketplace/FloatingWhatsApp";
import WhyChooseUs from "@/components/marketplace/WhyChooseUs";
import CustomerReviewsSection from "@/components/marketplace/CustomerReviewsSection";
import HeroBanner from "@/components/home/HeroBanner";
import PromoBannerCarousel from "@/components/home/PromoBannerCarousel";
import HowToOrderSteps from "@/components/home/HowToOrderSteps";
import FAQSection from "@/components/home/FAQSection";
import CTABanner from "@/components/home/CTABanner";
import TrustBadgesBar from "@/components/home/TrustBadgesBar";
import TrustedBySection from "@/components/home/TrustedBySection";
import ProductSearchBanner from "@/components/marketplace/ProductSearchBanner";
import { ChevronRight, Sparkles, ArrowRight, CircleChevronRight, CircleChevronLeft, Filter } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";

const ITEMS_PER_PAGE = 8;
const DESKTOP_ITEMS_PER_PAGE = 12;

const Index = () => {
  const navigate = useNavigate();
  const { data: seoData, isLoading: seoLoading } = usePageSeo("home");
  const { data: categories = [], isLoading: catLoading } = useProductCategories();
  const { data: allProducts = [], isLoading: prodLoading } = useProducts();
  const { data: allCategories = [] } = useAllProductCategories();
  const { data: featuredProducts = [], isLoading: featProdLoading } = useFeaturedProducts();
  const { data: settings } = useSiteSettings();

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  // Featured scroll
  const featuredScrollRef = useRef<HTMLDivElement>(null);
  const [showFeaturedArrow, setShowFeaturedArrow] = useState(true);
  const [showFeaturedLeftArrow, setShowFeaturedLeftArrow] = useState(false);

  const handleFeaturedScroll = () => {
    const el = featuredScrollRef.current;
    if (!el) return;
    setShowFeaturedArrow(el.scrollLeft + el.clientWidth < el.scrollWidth - 10);
    setShowFeaturedLeftArrow(el.scrollLeft > 10);
  };

  const scrollFeaturedRight = () => {
    featuredScrollRef.current?.scrollBy({ left: 300, behavior: "smooth" });
  };

  const scrollFeaturedLeft = () => {
    featuredScrollRef.current?.scrollBy({ left: -300, behavior: "smooth" });
  };

  useEffect(() => {
    handleFeaturedScroll();
  }, [featuredProducts]);

  const isPageLoading = catLoading || seoLoading;
  usePrerenderReady(isPageLoading);

  const defaultTitle = "প্রিন্টিং ও প্যাকেজিং সার্ভিস বাংলাদেশ | Sun Printing & Packaging";
  const defaultDescription = "ভিজিটিং কার্ড, ব্যানার, স্টিকার, সাইনবোর্ড, প্যাকেজিং — সব প্রিন্টিং সল্যুশন এক জায়গায়।";

  const openModal = (product: Product) => {
    setSelectedProduct(product);
    setModalOpen(true);
  };

  const sortedProducts = useMemo(() => sortProductsDefault(allProducts, allCategories), [allProducts, allCategories]);
  const mobileProducts = sortedProducts.slice(0, ITEMS_PER_PAGE);
  const desktopProducts = sortedProducts.slice(0, DESKTOP_ITEMS_PER_PAGE);

  return (
    <AppLayout>
      <Helmet>
        <title>{seoData?.meta_title || defaultTitle}</title>
        <meta name="description" content={seoData?.meta_description || defaultDescription} />
        {seoData?.meta_keywords && <meta name="keywords" content={seoData.meta_keywords} />}
        <meta property="og:title" content={seoData?.og_title || seoData?.meta_title || defaultTitle} />
        <meta property="og:description" content={seoData?.og_description || seoData?.meta_description || defaultDescription} />
        {seoData?.og_image && <meta property="og:image" content={seoData.og_image} />}
        {seoData?.og_image_alt && <meta property="og:image:alt" content={seoData.og_image_alt} />}
        <meta property="og:url" content="https://printingsun.com" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Sun Printing & Packaging" />
        <link rel="canonical" href={seoData?.canonical_url || "https://printingsun.com"} />
        <meta name="robots" content="index, follow" />
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "Sun Printing & Packaging",
          alternateName: "Printingsun",
          url: "https://printingsun.com",
          logo: "https://printingsun.com/favicon.png",
          contactPoint: {
            "@type": "ContactPoint",
            telephone: "+8801349241386",
            contactType: "customer service",
            availableLanguage: ["Bengali", "English"]
          },
          address: {
            "@type": "PostalAddress",
            streetAddress: "R/A Mirpur Road",
            addressLocality: "Dhaka",
            postalCode: "1209",
            addressCountry: "BD"
          },
          sameAs: [
            "https://www.facebook.com/printingsunbd",
            "https://www.instagram.com/sun_printing_packaging_bd",
            "https://www.linkedin.com/company/printingsunbd",
            "https://www.pinterest.com/printingsunbd"
          ]
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "LocalBusiness",
          name: "Sun Printing & Packaging",
          alternateName: "Printingsun",
          url: "https://printingsun.com",
          logo: "https://printingsun.com/favicon.png",
          telephone: "+8801349241386",
          email: "info@printingsun.com",
          address: {
            "@type": "PostalAddress",
            streetAddress: "R/A Mirpur Road",
            addressLocality: "Dhaka",
            postalCode: "1209",
            addressCountry: "BD"
          },
          geo: {
            "@type": "GeoCoordinates",
            latitude: 23.7536,
            longitude: 90.3795
          },
          areaServed: {
            "@type": "Country",
            name: "Bangladesh"
          },
          openingHours: "Mo-Sa 10:00-20:00",
          priceRange: "৳৳",
          sameAs: [
            "https://www.facebook.com/printingsunbd",
            "https://www.instagram.com/sun_printing_packaging_bd",
            "https://www.linkedin.com/company/printingsunbd",
            "https://www.pinterest.com/printingsunbd"
          ]
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Sun Printing & Packaging",
          url: "https://printingsun.com",
          potentialAction: {
            "@type": "SearchAction",
            target: "https://printingsun.com/printing-products-service-bd?q={search_term_string}",
            "query-input": "required name=search_term_string"
          }
        })}</script>
      </Helmet>

      <div className="w-full bg-background">
        <HeroBanner />
        <TrustBadgesBar />

        {/* Category Grid */}
        <section className="bg-gray-200 dark:bg-card">
          <div className="max-w-lg lg:max-w-[1400px] mx-auto px-4 py-6 lg:py-10 lg:px-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base lg:text-xl font-bold text-foreground">প্রোডাক্ট ক্যাটাগরি</h2>
              <button onClick={() => navigate("/printing-products-service-bd")} className="bg-gray-700 text-white text-sm font-medium flex items-center gap-1 px-3 py-1.5 rounded-full hover:bg-gray-800 transition-colors">
                সব দেখুন <ChevronRight size={16} />
              </button>
            </div>
            {catLoading ? (
              <div className="grid grid-cols-4 lg:grid-cols-6 gap-3 lg:gap-4">
                {Array.from({ length: 12 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
              </div>
            ) : (
              <div className="grid grid-cols-4 lg:grid-cols-6 gap-3 lg:gap-4">
                {categories.map((cat) => (
                  <ProductCategoryCard
                    key={cat.id}
                    category={cat}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        <PromoBannerCarousel />

        {/* ===================== SEARCH SECTION (Simplified) ===================== */}
        <ProductSearchBanner />
        <section className="bg-muted/30">
          <div className="max-w-lg lg:max-w-[1400px] mx-auto lg:border-l lg:border-r lg:border-b border-gray-500 lg:pb-4">
            {/* Category Chips — non-clickable */}
            <div className="border-b border-border bg-muted/20">
              {/* Mobile */}
              <div className="lg:hidden">
                <ScrollArea className="w-full">
                  <div className="flex gap-2 px-4 py-3">
                    <div className="shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border-2 bg-primary text-primary-foreground border-primary cursor-default">
                      সব প্রোডাক্ট
                    </div>
                    {categories.map((cat) => (
                      <div
                        key={cat.id}
                        className="shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border-2 bg-background text-foreground border-border cursor-default opacity-70"
                      >
                        {cat.name_bn}
                      </div>
                    ))}
                  </div>
                  <ScrollBar orientation="horizontal" />
                </ScrollArea>
              </div>
              {/* Desktop */}
              <div className="hidden lg:block px-8 py-3">
                <div className="flex flex-wrap gap-2">
                  <div className="px-4 py-2 rounded-full text-sm font-medium border-2 bg-primary text-primary-foreground border-primary cursor-default">
                    সব প্রোডাক্ট
                  </div>
                  {categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="px-4 py-2 rounded-full text-sm font-medium border-2 bg-background text-foreground border-border cursor-default opacity-70"
                    >
                      {cat.name_bn}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Filter banner message */}
            <div className="px-4 lg:px-8 py-3 bg-muted/30 border-b border-border">
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Filter size={16} />
                <span>ফিল্টার করতে <button onClick={() => navigate("/printing-products-service-bd")} className="text-primary font-bold underline underline-offset-2 hover:text-primary/80">'আরো দেখুন'</button> বাটনে ক্লিক করুন</span>
              </div>
            </div>

            {/* Product Grid */}
            <div className="px-4 lg:px-8 py-4 lg:py-6">
              {prodLoading ? (
                <>
                  <div className="grid grid-cols-2 gap-3 lg:hidden">
                    {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-64 rounded-xl" />)}
                  </div>
                  <div className="hidden lg:grid grid-cols-4 gap-5">
                    {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-64 rounded-xl" />)}
                  </div>
                </>
              ) : (
                <>
                  {/* Mobile */}
                  <div className="lg:hidden">
                    <div className="grid grid-cols-2 gap-3">
                      {mobileProducts.map((product) => (
                        <ProductCard key={product.id} product={product} whatsappNumber={settings?.whatsapp_number} onViewDetails={() => navigate("/printing-products-service-bd")} />
                      ))}
                    </div>
                  </div>
                  {/* Desktop */}
                  <div className="hidden lg:block">
                    <div className="grid grid-cols-4 gap-5">
                      {desktopProducts.map((product) => (
                        <ProductCard key={product.id} product={product} whatsappNumber={settings?.whatsapp_number} onViewDetails={() => navigate("/printing-products-service-bd")} />
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* আরো দেখুন CTA */}
              {allProducts.length > ITEMS_PER_PAGE && (
                <div className="text-center mt-8">
                  <Button
                    onClick={() => navigate("/printing-products-service-bd")}
                    size="lg"
                    className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-primary-foreground font-bold px-8 py-3 rounded-full shadow-lg hover:shadow-xl transition-all text-base gap-2"
                  >
                    আরো দেখুন <ArrowRight size={18} />
                  </Button>
                </div>
              )}
            </div>
          </div>
        </section>

        <div className="h-8 lg:h-12 bg-background" />

        {/* ===================== FEATURED PRODUCTS HORIZONTAL SCROLL ===================== */}
        {featuredProducts.length > 0 && (
          <section style={{ background: "linear-gradient(135deg, hsl(145 35% 78%) 0%, hsl(170 30% 77%) 50%, hsl(200 35% 79%) 100%)" }}>
            <div className="max-w-lg lg:max-w-[1400px] mx-auto px-4 py-6 lg:py-10 lg:px-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base lg:text-xl font-bold text-foreground flex items-center gap-2">
                  <Sparkles size={20} className="text-primary" /> ফিচার্ড প্রোডাক্ট
                </h2>
              </div>
              <div className="relative">
                {showFeaturedLeftArrow && (
                  <button
                    onClick={scrollFeaturedLeft}
                    className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-background/90 backdrop-blur-sm rounded-full shadow-lg border border-border hover:bg-primary hover:text-primary-foreground transition-colors"
                    aria-label="আগের প্রোডাক্ট"
                  >
                    <CircleChevronLeft size={36} />
                  </button>
                )}
                <div
                  ref={featuredScrollRef}
                  className="flex gap-3 lg:gap-4 pb-4 overflow-x-auto scrollbar-hide"
                  style={{ scrollBehavior: "smooth" }}
                  onScroll={handleFeaturedScroll}
                >
                  {featuredProducts.map((product) => (
                    <div key={product.id} className="shrink-0 w-[46vw] md:w-[220px] lg:w-[280px]">
                      <ProductCard product={product} whatsappNumber={settings?.whatsapp_number} onViewDetails={() => openModal(product)} />
                    </div>
                  ))}
                </div>
                {showFeaturedArrow && (
                  <button
                    onClick={scrollFeaturedRight}
                    className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-background/90 backdrop-blur-sm rounded-full shadow-lg border border-border hover:bg-primary hover:text-primary-foreground transition-colors"
                    aria-label="আরও দেখুন"
                  >
                    <CircleChevronRight size={36} />
                  </button>
                )}
              </div>
            </div>
          </section>
        )}

        <HowToOrderSteps />
        <WhyChooseUs />
        <TrustedBySection />
        <CustomerReviewsSection />
        <FAQSection />
        <CTABanner />
      </div>

      <ProductModal
        product={selectedProduct}
        open={modalOpen}
        onOpenChange={setModalOpen}
        whatsappNumber={settings?.whatsapp_number}
        phoneNumber={settings?.phone_number}
      />

      <FloatingWhatsApp />
    </AppLayout>
  );
};

export default Index;
