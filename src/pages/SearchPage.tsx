import { useState, useMemo, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { usePageSeo } from "@/hooks/usePageSeo";
import { usePrerenderReady } from "@/hooks/usePrerenderReady";
import AppLayout from "@/components/app/AppLayout";
import { useProducts, Product, sortProductsDefault } from "@/hooks/useProducts";
import { useProductCategories, useAllProductCategories } from "@/hooks/useProductCategories";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import ProductCard from "@/components/marketplace/ProductCard";
import ProductModal from "@/components/marketplace/ProductModal";
import ProductSearchBanner from "@/components/marketplace/ProductSearchBanner";
import FloatingWhatsApp from "@/components/marketplace/FloatingWhatsApp";
import CountWithSortTabs from "@/components/app/CountWithSortTabs";
import PaginationSimple from "@/components/ui/pagination-simple";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { RotateCcw, Search, Sparkles } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

import { getIconByName } from "@/utils/iconMapping";

const ITEMS_PER_PAGE = 8;
const DESKTOP_ITEMS_PER_PAGE = 12;

/** Extract first number from price text like "৳800" or "৳5,000" */
const extractPriceNumber = (text: string | null | undefined): number => {
  if (!text) return 0;
  const match = text.replace(/,/g, '').match(/\d+/);
  return match ? parseInt(match[0], 10) : 0;
};

const getProductPrice = (p: Product): number => {
  if (p.price_text) return extractPriceNumber(p.price_text);
  return p.price_range_min || 0;
};


const SearchPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: allProducts = [], isLoading } = useProducts();
  const { data: categories = [] } = useProductCategories();
  const { data: allCategories = [] } = useAllProductCategories();
  const { data: settings } = useSiteSettings();
  const { data: seoData, isLoading: seoSearchLoading } = usePageSeo("search");
  usePrerenderReady(isLoading || seoSearchLoading);

  // Read all filter state from URL
  const categoryFromUrl = searchParams.get("category");
  const subFromUrl = searchParams.get("sub");
  const qFromUrl = searchParams.get("q") || "";
  const sortFromUrl = searchParams.get("sort") || "default";
  const filterFromUrl = searchParams.get("filter") || "all";

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const currentPage = Number(searchParams.get("page")) || 1;

  // Derive filter state from URL params
  const selectedCategorySlug = categoryFromUrl;
  const searchQuery = qFromUrl;
  const priceSort = sortFromUrl;
  const sortBy = filterFromUrl;

  // Resolve sub-category ID from slug
  const selectedSubCategoryId = useMemo(() => {
    if (!subFromUrl || allCategories.length === 0) return null;
    const sub = allCategories.find(c => c.slug === subFromUrl);
    return sub?.id || null;
  }, [subFromUrl, allCategories]);

  // Helper to update URL params
  const updateParams = (updates: Record<string, string | null>) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === "" || value === "default" || value === "all") {
          next.delete(key);
        } else {
          next.set(key, value);
        }
      });
      next.delete("page");
      return next;
    }, { replace: true });
  };

  const setSelectedCategorySlug = (slug: string | null) => {
    updateParams({ category: slug, sub: null });
  };

  const setSelectedSubCategoryId_url = (subId: string | null) => {
    if (!subId) {
      updateParams({ sub: null });
      return;
    }
    const sub = allCategories.find(c => c.id === subId);
    updateParams({ sub: sub?.slug || null });
  };

  const setSearchQuery = (q: string) => {
    updateParams({ q: q || null });
  };

  const setPriceSort = (v: string) => {
    updateParams({ sort: v === "default" ? null : v });
  };

  const setSortBy = (v: string) => {
    updateParams({ filter: v === "all" ? null : v });
  };

  const isInitialLoad = useState(true)[0];
  useEffect(() => { if (isInitialLoad) window.scrollTo(0, 0); }, []);


  // No need for separate sync - URL is the source of truth now

  const filtered = useMemo(() => {
    let result = [...allProducts];

    if (selectedSubCategoryId) {
      result = result.filter((p) => p.category_id === selectedSubCategoryId);
    } else if (selectedCategorySlug) {
      // Race condition fix: if categories haven't loaded yet, don't filter
      if (categories.length === 0) {
        // Categories still loading, show all products temporarily
      } else {
        // Find parent category and all its sub-category IDs
        const parentCat = categories.find(c => c.slug === selectedCategorySlug);
        if (parentCat) {
          const subCatIds = allCategories
            .filter(c => c.parent_category_id === parentCat.id)
            .map(c => c.id);
          const allIds = [parentCat.id, ...subCatIds];
          result = result.filter((p) => p.category_id && allIds.includes(p.category_id));
        } else {
          result = result.filter((p) => p.category?.slug === selectedCategorySlug);
        }
      }
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.name_bn.toLowerCase().includes(q) ||
          (p.short_description && p.short_description.toLowerCase().includes(q)) ||
          (p.short_description_bn && p.short_description_bn.toLowerCase().includes(q))
      );
    }

    if (sortBy === "featured") result = result.filter((p) => p.is_featured);

    if (priceSort === "low-high") {
      result.sort((a, b) => getProductPrice(a) - getProductPrice(b));
    } else if (priceSort === "high-low") {
      result.sort((a, b) => getProductPrice(b) - getProductPrice(a));
    } else {
      result = sortProductsDefault(result, allCategories);
    }

    return result;
  }, [allProducts, selectedCategorySlug, selectedSubCategoryId, searchQuery, sortBy, priceSort, allCategories, categories]);

  const resetFilters = () => {
    setSearchParams({}, { replace: true });
  };

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const desktopTotalPages = Math.ceil(filtered.length / DESKTOP_ITEMS_PER_PAGE);
  const paginated = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);
  const desktopPaginated = filtered.slice((currentPage - 1) * DESKTOP_ITEMS_PER_PAGE, currentPage * DESKTOP_ITEMS_PER_PAGE);

  const handlePageChange = (page: number) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      if (page <= 1) next.delete("page"); else next.set("page", String(page));
      return next;
    });
    document.getElementById('product-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const openModal = (product: Product) => {
    setSelectedProduct(product);
    setModalOpen(true);
  };

  const sortOptions = [
    { value: "all", label: "সব" },
    { value: "featured", label: "⭐ ফিচার্ড" },
  ];

  const handleCategoryClick = (slug: string | null) => {
    updateParams({ category: slug, sub: null, q: null });
  };

  const CategoryChips = ({ className = "" }: { className?: string }) => (
    <div className={`w-full ${className}`}>
      <div className="flex flex-wrap gap-2 px-4 lg:px-0 py-2">
          <button
          onClick={() => handleCategoryClick(null)}
          className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border-2 transition-colors ${
            !selectedCategorySlug
              ? "bg-primary text-primary-foreground border-primary"
              : "bg-background text-foreground border-border hover:border-primary/50"
          }`}
        >
          সব প্রোডাক্ট
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => handleCategoryClick(cat.slug)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border-2 transition-colors ${
              selectedCategorySlug === cat.slug
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-background text-foreground border-border hover:border-primary/50"
            }`}
          >
            {cat.name_bn}
          </button>
        ))}
      </div>
    </div>
  );


  return (
    <AppLayout>
      <Helmet>
        <title>{seoData?.meta_title || "সব প্রিন্টিং প্রোডাক্ট | Sun Printing & Packaging"}</title>
        <meta name="description" content={seoData?.meta_description || "সব ধরনের প্রিন্টিং প্রোডাক্ট এক পেজে।"} />
        {seoData?.meta_keywords && <meta name="keywords" content={seoData.meta_keywords} />}
        <meta property="og:title" content={seoData?.og_title || seoData?.meta_title || "সব প্রিন্টিং প্রোডাক্ট | Sun Printing & Packaging"} />
        <meta property="og:description" content={seoData?.og_description || seoData?.meta_description || ""} />
        {seoData?.og_image && <meta property="og:image" content={seoData.og_image} />}
        {seoData?.og_image_alt && <meta property="og:image:alt" content={seoData.og_image_alt} />}
        <meta property="og:url" content="https://printingsun.com/printing-products-service-bd" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Sun Printing & Packaging" />
        <link rel="canonical" href={seoData?.canonical_url || "https://printingsun.com/printing-products-service-bd"} />
        <meta name="robots" content="index, follow" />
      </Helmet>

      {/* ===================== MOBILE ===================== */}
      <div className="max-w-lg mx-auto lg:hidden">
        <ProductSearchBanner />

        {/* Category Chips */}
        <div className="border-b border-border bg-muted/20">
          <CategoryChips />
        </div>

        {/* Dynamic Title */}
        <div className="px-4 py-3 bg-background">
          <h1 className="text-lg font-bold text-foreground">
            {selectedCategorySlug ? categories.find(c => c.slug === selectedCategorySlug)?.name_bn || "সব প্রোডাক্ট" : "সব প্রোডাক্ট"}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {selectedCategorySlug ? categories.find(c => c.slug === selectedCategorySlug)?.description_bn || "আমাদের সকল প্রিন্টিং প্রোডাক্ট" : "আমাদের সকল প্রিন্টিং প্রোডাক্ট"}
          </p>
        </div>

        {/* Filters */}
        <div className="px-4 py-3 bg-muted/30 border-b border-border">
          <div className="flex gap-2 items-center">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); }}
                placeholder="প্রোডাক্ট খুঁজুন..."
                className="w-full h-9 pl-9 pr-4 text-xs rounded-lg border-2 border-border bg-background focus:border-primary focus:outline-none"
              />
            </div>
            <Select value={priceSort} onValueChange={(v) => { setPriceSort(v); }}>
              <SelectTrigger className="w-[72px] h-9 text-[10px] bg-background border-2 border-border px-2">
                <SelectValue placeholder="মূল্য" />
              </SelectTrigger>
              <SelectContent className="bg-background z-50">
                <SelectItem value="default">ডিফল্ট</SelectItem>
                <SelectItem value="low-high">কম→বেশি</SelectItem>
                <SelectItem value="high-low">বেশি→কম</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="destructive" size="sm" onClick={resetFilters} className="h-9 text-[10px] px-2.5 shrink-0">
              <RotateCcw size={12} className="mr-1" /> রিসেট
            </Button>
          </div>
        </div>

        {/* Count + Sort */}
        <CountWithSortTabs
          count={filtered.length}
          countLabel="টি প্রোডাক্ট পাওয়া গেছে"
          sortOptions={sortOptions}
          sortValue={sortBy}
          onSortChange={(v) => { setSortBy(v); }}
        />

        {/* Sub-Category Grid (always show when parent selected) */}
        {selectedCategorySlug && (() => {
          const selectedParent = categories.find(c => c.slug === selectedCategorySlug);
          const subCats = selectedParent ? allCategories.filter(c => c.parent_category_id === selectedParent.id) : [];
          if (subCats.length === 0) return null;
          return (
            <div className="px-4 pt-4 pb-2">
              <h3 className="text-xs font-bold text-muted-foreground mb-2">সাব-ক্যাটাগরি</h3>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => { setSelectedSubCategoryId_url(null); }}
                  className={`flex flex-col items-center p-3 bg-card border rounded-xl transition-all ${
                    !selectedSubCategoryId ? "border-primary shadow-md ring-1 ring-primary/30" : "border-border hover:shadow-md hover:border-primary/30"
                  }`}
                >
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-1.5 bg-primary/10">
                    <Sparkles size={18} className="text-primary" />
                  </div>
                  <p className="text-[10px] font-medium text-foreground text-center leading-tight">সব</p>
                </button>
                {subCats.map((sub) => {
                  const Icon = getIconByName(selectedParent?.icon || "Package");
                  const color = selectedParent?.header_color || "hsl(var(--primary))";
                  return (
                    <button
                      key={sub.id}
                      onClick={() => { setSelectedSubCategoryId_url(sub.id); }}
                      className={`flex flex-col items-center p-3 bg-card border rounded-xl transition-all ${
                        selectedSubCategoryId === sub.id ? "border-primary shadow-md ring-1 ring-primary/30" : "border-border hover:shadow-md hover:border-primary/30"
                      }`}
                    >
                      {sub.image_url ? (
                        <img src={sub.image_url} alt={sub.name_bn} className="w-10 h-10 rounded-lg object-cover mb-1.5" />
                      ) : (
                        <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-1.5" style={{ backgroundColor: color }}>
                          <Icon size={18} className="text-white" />
                        </div>
                      )}
                      <p className="text-[10px] font-medium text-foreground text-center leading-tight line-clamp-2">{sub.name_bn}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Sub-Category Description */}
        {selectedSubCategoryId && (() => {
          const subCat = allCategories.find(c => c.id === selectedSubCategoryId);
          if (!subCat?.description_bn) return null;
          return (
            <div className="mx-4 mb-2 p-3 bg-muted/30 rounded-xl border border-border">
              <h4 className="text-sm font-bold text-foreground">{subCat.name_bn}</h4>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{subCat.description_bn}</p>
            </div>
          );
        })()}

        {/* Product Grid */}
        <div id="product-grid" className="px-3 py-3">
          {isLoading ? (
            <div className="grid grid-cols-2 gap-2.5">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-56 rounded-xl" />
              ))}
            </div>
          ) : paginated.length > 0 ? (
            <div className="grid grid-cols-2 gap-2.5">
              {paginated.map((product) => (
                <ProductCard key={product.id} product={product} whatsappNumber={settings?.whatsapp_number} onViewDetails={() => openModal(product)} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground text-sm mb-2">কোনো প্রোডাক্ট পাওয়া যায়নি</p>
              <button onClick={resetFilters} className="text-primary font-medium text-sm">ফিল্টার রিসেট করুন</button>
            </div>
          )}
          {filtered.length > 0 && (
            <PaginationSimple currentPage={currentPage} totalPages={totalPages} onPageChange={handlePageChange} itemsPerPage={ITEMS_PER_PAGE} totalItems={filtered.length} />
          )}
        </div>

      </div>

      {/* ===================== DESKTOP ===================== */}
      <div className="hidden lg:block">
        <ProductSearchBanner />

        <div className="max-w-[1400px] mx-auto border-l border-r border-gray-300">
        {/* Category Chips */}
        <div className="px-8 py-3 border-b border-border bg-muted/20">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => { updateParams({ category: null, sub: null, q: null }); }}
              className={`px-4 py-2 rounded-full text-sm font-medium border-2 transition-colors ${
                !selectedCategorySlug
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background text-foreground border-border hover:border-primary/50"
              }`}
            >
              সব প্রোডাক্ট
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => { updateParams({ category: cat.slug, sub: null, q: null }); }}
                className={`px-4 py-2 rounded-full text-sm font-medium border-2 transition-colors ${
                  selectedCategorySlug === cat.slug
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background text-foreground border-border hover:border-primary/50"
                }`}
              >
                {cat.name_bn}
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic Title */}
        <div className="px-8 py-4 bg-background">
          <h1 className="text-2xl font-bold text-foreground">
            {selectedCategorySlug ? categories.find(c => c.slug === selectedCategorySlug)?.name_bn || "সব প্রোডাক্ট" : "সব প্রোডাক্ট"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {selectedCategorySlug ? categories.find(c => c.slug === selectedCategorySlug)?.description_bn || "আমাদের সকল প্রিন্টিং প্রোডাক্ট" : "আমাদের সকল প্রিন্টিং প্রোডাক্ট"}
          </p>
        </div>

        {/* Filters */}
        <div className="px-8 py-4 bg-muted/30 border-b border-border">
          <div className="flex gap-4 items-end">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); }}
                placeholder="প্রোডাক্টের নাম জানেন না? ক্যাটাগরি চিপ থেকে ব্রাউজ করুন, অথবা নাম লিখুন"
                className="w-full h-10 pl-10 pr-4 text-sm rounded-lg border-2 border-border bg-background focus:border-primary focus:outline-none"
              />
            </div>
            <Select value={priceSort} onValueChange={(v) => { setPriceSort(v); }}>
              <SelectTrigger className="w-32 h-10 bg-background border-2 border-border">
                <SelectValue placeholder="মূল্য ক্রম" />
              </SelectTrigger>
              <SelectContent className="bg-background z-50">
                <SelectItem value="default">ডিফল্ট</SelectItem>
                <SelectItem value="low-high">কম → বেশি</SelectItem>
                <SelectItem value="high-low">বেশি → কম</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="destructive" onClick={resetFilters} className="h-10">
              <RotateCcw size={14} className="mr-1" /> রিসেট
            </Button>
          </div>
        </div>

        {/* Count + Sort */}
        <CountWithSortTabs
          count={filtered.length}
          countLabel="টি প্রোডাক্ট পাওয়া গেছে"
          sortOptions={sortOptions}
          sortValue={sortBy}
          onSortChange={(v) => { setSortBy(v); }}
        />

        {/* Sub-Category Grid (always show when parent selected) */}
        {selectedCategorySlug && (() => {
          const selectedParent = categories.find(c => c.slug === selectedCategorySlug);
          const subCats = selectedParent ? allCategories.filter(c => c.parent_category_id === selectedParent.id) : [];
          if (subCats.length === 0) return null;
          return (
            <div className="px-8 pt-6 pb-2">
              <h3 className="text-sm font-bold text-muted-foreground mb-3">সাব-ক্যাটাগরি</h3>
              <div className="grid grid-cols-4 gap-4">
                <button
                  onClick={() => { setSelectedSubCategoryId_url(null); }}
                  className={`flex items-center gap-3 p-4 bg-card border rounded-xl transition-all group ${
                    !selectedSubCategoryId ? "border-primary shadow-md ring-1 ring-primary/30" : "border-border hover:shadow-md hover:border-primary/30"
                  }`}
                >
                  <div className="w-12 h-12 rounded-lg flex items-center justify-center shrink-0 bg-primary/10">
                    <Sparkles size={20} className="text-primary" />
                  </div>
                  <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">সব</p>
                </button>
                {subCats.map((sub) => {
                  const Icon = getIconByName(selectedParent?.icon || "Package");
                  const color = selectedParent?.header_color || "hsl(var(--primary))";
                  return (
                    <button
                      key={sub.id}
                      onClick={() => { setSelectedSubCategoryId_url(sub.id); }}
                      className={`flex items-center gap-3 p-4 bg-card border rounded-xl transition-all group text-left ${
                        selectedSubCategoryId === sub.id ? "border-primary shadow-md ring-1 ring-primary/30" : "border-border hover:shadow-md hover:border-primary/30"
                      }`}
                    >
                      {sub.image_url ? (
                        <img src={sub.image_url} alt={sub.name_bn} className="w-12 h-12 rounded-lg object-cover" />
                      ) : (
                        <div className="w-12 h-12 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: color }}>
                          <Icon size={20} className="text-white" />
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">{sub.name_bn}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Sub-Category Description */}
        {selectedSubCategoryId && (() => {
          const subCat = allCategories.find(c => c.id === selectedSubCategoryId);
          if (!subCat?.description_bn) return null;
          return (
            <div className="mx-8 mt-4 p-4 bg-muted/30 rounded-xl border border-border">
              <h4 className="text-base font-bold text-foreground">{subCat.name_bn}</h4>
              <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{subCat.description_bn}</p>
            </div>
          );
        })()}

        {/* Product Grid */}
        <div id="product-grid" className="px-8 py-6">
          {isLoading ? (
            <div className="grid grid-cols-4 gap-5">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <Skeleton key={i} className="h-64 rounded-xl" />
              ))}
            </div>
          ) : desktopPaginated.length > 0 ? (
            <div className="grid grid-cols-4 gap-5">
              {desktopPaginated.map((product) => (
                <ProductCard key={product.id} product={product} whatsappNumber={settings?.whatsapp_number} onViewDetails={() => openModal(product)} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <p className="text-muted-foreground text-xl mb-2">কোনো প্রোডাক্ট পাওয়া যায়নি</p>
              <Button variant="outline" onClick={resetFilters}>ফিল্টার রিসেট করুন</Button>
            </div>
          )}
          {filtered.length > 0 && (
            <div className="mt-8">
              <PaginationSimple currentPage={currentPage} totalPages={desktopTotalPages} onPageChange={handlePageChange} itemsPerPage={DESKTOP_ITEMS_PER_PAGE} totalItems={filtered.length} />
            </div>
          )}
        </div>

        </div>
      </div>

      <ProductModal product={selectedProduct} open={modalOpen} onOpenChange={setModalOpen} whatsappNumber={settings?.whatsapp_number} phoneNumber={settings?.phone_number} />
      <FloatingWhatsApp />
    </AppLayout>
  );
};

export default SearchPage;
