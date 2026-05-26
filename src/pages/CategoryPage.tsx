import { useState, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { usePrerenderReady } from "@/hooks/usePrerenderReady";
import { Helmet } from "react-helmet-async";
import AppLayout from "@/components/app/AppLayout";
import { useProducts, Product } from "@/hooks/useProducts";
import { useProductCategories, useProductCategoryBySlug, useSubCategories } from "@/hooks/useProductCategories";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import ProductCard from "@/components/marketplace/ProductCard";
import ProductModal from "@/components/marketplace/ProductModal";
import FloatingWhatsApp from "@/components/marketplace/FloatingWhatsApp";
import CountWithSortTabs from "@/components/app/CountWithSortTabs";
import PaginationSimple from "@/components/ui/pagination-simple";
import { ChevronLeft, Search, RotateCcw } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { getIconByName } from "@/utils/iconMapping";

const ITEMS_PER_PAGE = 8;
const DESKTOP_ITEMS_PER_PAGE = 12;

const CategoryPage = () => {
  const { categorySlug } = useParams();
  const navigate = useNavigate();
  const { data: category, isLoading: catMetaLoading } = useProductCategoryBySlug(categorySlug);
  const { data: parentCategories = [] } = useProductCategories();
  const { data: products = [], isLoading } = useProducts(categorySlug);
  const { data: settings } = useSiteSettings();
  usePrerenderReady(isLoading || catMetaLoading);

  const isParentCategory = category ? !category.parent_category_id : true;
  const { data: subCategories = [] } = useSubCategories(isParentCategory ? category?.id : category?.parent_category_id || undefined);

  const [searchQuery, setSearchQuery] = useState("");
  const [priceSort, setPriceSort] = useState("default");
  const [sortBy, setSortBy] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedSubCategoryId, setSelectedSubCategoryId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let result = [...products];

    // Inline sub-category filter
    if (selectedSubCategoryId) {
      result = result.filter((p) => p.category_id === selectedSubCategoryId);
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
    if (priceSort === "low-high") result.sort((a, b) => (a.price_range_min || 0) - (b.price_range_min || 0));
    if (priceSort === "high-low") result.sort((a, b) => (b.price_range_min || 0) - (a.price_range_min || 0));
    return result;
  }, [products, sortBy, priceSort, searchQuery, selectedSubCategoryId]);

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const desktopTotalPages = Math.ceil(filtered.length / DESKTOP_ITEMS_PER_PAGE);
  const paginated = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);
  const desktopPaginated = filtered.slice((currentPage - 1) * DESKTOP_ITEMS_PER_PAGE, currentPage * DESKTOP_ITEMS_PER_PAGE);

  const openModal = (product: Product) => {
    setSelectedProduct(product);
    setModalOpen(true);
  };

  const resetFilters = () => {
    setSearchQuery("");
    setPriceSort("default");
    setSortBy("all");
    setCurrentPage(1);
    setSelectedSubCategoryId(null);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    document.getElementById('product-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const sortOptions = [
    { value: "all", label: "সব" },
    { value: "featured", label: "⭐ ফিচার্ড" },
  ];

  return (
    <AppLayout>
      <Helmet>
        <title>{category?.meta_title || `${category?.name_bn || ""} - Sun Printing & Packaging`}</title>
        <meta name="description" content={category?.meta_description || category?.description || ""} />
        {category?.meta_keywords && <meta name="keywords" content={category.meta_keywords} />}
        <meta property="og:title" content={category?.meta_title || `${category?.name_bn || ""} - Sun Printing & Packaging`} />
        <meta property="og:description" content={category?.meta_description || category?.description_bn || ""} />
        {category?.og_image && <meta property="og:image" content={category.og_image} />}
        <meta property="og:url" content={`https://printingsun.com/category/${categorySlug}`} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Sun Printing & Packaging" />
        <link rel="canonical" href={`https://printingsun.com/category/${categorySlug}`} />
        <meta name="robots" content="index, follow" />
      </Helmet>

      {/* ===================== MOBILE ===================== */}
      <div className="max-w-lg mx-auto lg:hidden">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-background sticky top-0 z-20">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-muted rounded-lg">
            <ChevronLeft size={20} />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-base font-bold text-foreground truncate">
              {category?.name_bn || category?.name || "প্রোডাক্ট"}
            </h1>
            {category?.description_bn && (
              <p className="text-[11px] text-muted-foreground truncate">{category.description_bn}</p>
            )}
          </div>
        </div>

        {/* Parent Category Chips (single row with "সব প্রোডাক্ট") */}
        <div className="border-b border-border bg-muted/20">
          <ScrollArea className="w-full">
            <div className="flex gap-2 px-4 py-3">
              <Link
                to="/printing-products-service-bd"
                className="shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors bg-background text-foreground border-border hover:border-primary/50"
              >
                সব প্রোডাক্ট
              </Link>
              {parentCategories.map((cat) => {
                const isActive = cat.slug === categorySlug;
                return (
                  <Link
                    key={cat.id}
                    to={`/category/${cat.slug}`}
                    className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                      isActive
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-foreground border-border hover:border-primary/50"
                    }`}
                  >
                    {cat.name_bn}
                  </Link>
                );
              })}
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </div>

        {/* Filters */}
        <div className="px-4 py-3 bg-muted/30 border-b border-border space-y-2">
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                placeholder="এই ক্যাটাগরিতে খুঁজুন..."
                className="w-full h-9 pl-9 pr-4 text-xs rounded-lg border border-border bg-background focus:border-primary focus:outline-none"
              />
            </div>
            <Select value={priceSort} onValueChange={(v) => { setPriceSort(v); setCurrentPage(1); }}>
              <SelectTrigger className="w-28 h-9 text-xs bg-background border-border">
                <SelectValue placeholder="মূল্য ক্রম" />
              </SelectTrigger>
              <SelectContent className="bg-background z-50">
                <SelectItem value="default">ডিফল্ট</SelectItem>
                <SelectItem value="low-high">কম → বেশি</SelectItem>
                <SelectItem value="high-low">বেশি → কম</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button variant="destructive" size="sm" onClick={resetFilters} className="h-7 text-xs">
            <RotateCcw size={12} className="mr-1" /> রিসেট
          </Button>
        </div>

        {/* Count + Sort */}
        <CountWithSortTabs
          count={filtered.length}
          countLabel="টি প্রোডাক্ট"
          sortOptions={sortOptions}
          sortValue={sortBy}
          onSortChange={(v) => { setSortBy(v); setCurrentPage(1); }}
        />

        {/* Sub-Category Grid (inline filter, no navigation) */}
        {isParentCategory && subCategories.length > 0 && !searchQuery && sortBy === "all" && (
          <div className="px-4 pt-4 pb-2">
            <h3 className="text-xs font-bold text-muted-foreground mb-2">সাব-ক্যাটাগরি</h3>
            <div className="grid grid-cols-3 gap-2">
              {/* "সব" option to clear sub-category filter */}
              <button
                onClick={() => { setSelectedSubCategoryId(null); setCurrentPage(1); }}
                className={`flex flex-col items-center p-3 border rounded-xl transition-all ${
                  !selectedSubCategoryId
                    ? "bg-primary/10 border-primary/40 shadow-sm"
                    : "bg-card border-border hover:shadow-md hover:border-primary/30"
                }`}
              >
                <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-1.5 bg-muted">
                  <span className="text-sm font-bold text-foreground">সব</span>
                </div>
                <p className="text-[10px] font-medium text-foreground text-center">সব প্রোডাক্ট</p>
              </button>
              {subCategories.map((sub) => {
                const Icon = getIconByName(category?.icon || "Package");
                const color = category?.header_color || "hsl(var(--primary))";
                const isActive = selectedSubCategoryId === sub.id;
                return (
                  <button
                    key={sub.id}
                    onClick={() => { setSelectedSubCategoryId(isActive ? null : sub.id); setCurrentPage(1); }}
                    className={`flex flex-col items-center p-3 border rounded-xl transition-all ${
                      isActive
                        ? "bg-primary/10 border-primary/40 shadow-sm"
                        : "bg-card border-border hover:shadow-md hover:border-primary/30"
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
        )}

        {/* Product Grid */}
        <div id="product-grid" className="px-4 py-4">
          {isLoading ? (
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-64 rounded-xl" />
              ))}
            </div>
          ) : paginated.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <p className="text-sm mb-2">কোনো প্রোডাক্ট পাওয়া যায়নি</p>
              <button onClick={resetFilters} className="text-primary font-medium text-xs">ফিল্টার রিসেট করুন</button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {paginated.map((p) => (
                <ProductCard key={p.id} product={p} whatsappNumber={settings?.whatsapp_number} onViewDetails={() => openModal(p)} />
              ))}
            </div>
          )}
          {filtered.length > 0 && (
            <PaginationSimple currentPage={currentPage} totalPages={totalPages} onPageChange={handlePageChange} itemsPerPage={ITEMS_PER_PAGE} totalItems={filtered.length} />
          )}
        </div>
      </div>

      {/* ===================== DESKTOP ===================== */}
      <div className="hidden lg:block max-w-[1400px] mx-auto border-l border-r border-border">
        {/* Parent Category Chips (single row with "সব প্রোডাক্ট") */}
        <div className="px-8 py-3 border-b border-border bg-muted/20">
          <div className="flex flex-wrap gap-2">
            <Link
              to="/printing-products-service-bd"
              className="px-4 py-2 rounded-full text-sm font-medium border transition-colors bg-background text-foreground border-border hover:border-primary/50"
            >
              সব প্রোডাক্ট
            </Link>
            {parentCategories.map((cat) => {
              const isActive = cat.slug === categorySlug;
              return (
                <Link
                  key={cat.id}
                  to={`/category/${cat.slug}`}
                  className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                    isActive
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background text-foreground border-border hover:border-primary/50"
                  }`}
                >
                  {cat.name_bn}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Category Header */}
        <div className="px-8 py-5 border-b border-border bg-gradient-to-r from-muted/50 to-background">
          <h1 className="text-2xl font-bold text-foreground">
            {category?.name_bn || category?.name || "প্রোডাক্ট"}
          </h1>
          {category?.description_bn && (
            <p className="text-sm text-muted-foreground mt-1">{category.description_bn}</p>
          )}
        </div>

        {/* Filters */}
        <div className="px-8 py-4 bg-muted/30 border-b border-border">
          <div className="flex gap-4 items-end">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                placeholder="এই ক্যাটাগরিতে প্রোডাক্ট খুঁজুন..."
                className="w-full h-10 pl-10 pr-4 text-sm rounded-lg border border-border bg-background focus:border-primary focus:outline-none"
              />
            </div>
            <Select value={priceSort} onValueChange={(v) => { setPriceSort(v); setCurrentPage(1); }}>
              <SelectTrigger className="w-40 h-10 bg-background border-border">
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
          countLabel="টি প্রোডাক্ট"
          sortOptions={sortOptions}
          sortValue={sortBy}
          onSortChange={(v) => { setSortBy(v); setCurrentPage(1); }}
        />

        {/* Sub-Category Grid Cards (inline filter, no navigation) */}
        {isParentCategory && subCategories.length > 0 && !searchQuery && sortBy === "all" && (
          <div className="px-8 pt-6 pb-2">
            <h3 className="text-sm font-bold text-muted-foreground mb-3">সাব-ক্যাটাগরি</h3>
            <div className="grid grid-cols-4 gap-4">
              {/* "সব" option */}
              <button
                onClick={() => { setSelectedSubCategoryId(null); setCurrentPage(1); }}
                className={`flex items-center gap-3 p-4 border rounded-xl transition-all group ${
                  !selectedSubCategoryId
                    ? "bg-primary/10 border-primary/40 shadow-sm"
                    : "bg-card border-border hover:shadow-md hover:border-primary/30"
                }`}
              >
                <div className="w-12 h-12 rounded-lg flex items-center justify-center shrink-0 bg-muted">
                  <span className="text-base font-bold text-foreground">সব</span>
                </div>
                <p className="text-sm font-semibold text-foreground">সব প্রোডাক্ট</p>
              </button>
              {subCategories.map((sub) => {
                const Icon = getIconByName(category?.icon || "Package");
                const color = category?.header_color || "hsl(var(--primary))";
                const isActive = selectedSubCategoryId === sub.id;
                return (
                  <button
                    key={sub.id}
                    onClick={() => { setSelectedSubCategoryId(isActive ? null : sub.id); setCurrentPage(1); }}
                    className={`flex items-center gap-3 p-4 border rounded-xl transition-all group text-left ${
                      isActive
                        ? "bg-primary/10 border-primary/40 shadow-sm"
                        : "bg-card border-border hover:shadow-md hover:border-primary/30"
                    }`}
                  >
                    {sub.image_url ? (
                      <img src={sub.image_url} alt={sub.name_bn} className="w-12 h-12 rounded-lg object-cover" />
                    ) : (
                      <div className="w-12 h-12 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: color }}>
                        <Icon size={20} className="text-white" />
                      </div>
                    )}
                    <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">{sub.name_bn}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Product Grid */}
        <div id="product-grid" className="px-8 py-6">
          {isLoading ? (
            <div className="grid grid-cols-4 gap-5">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-64 rounded-xl" />
              ))}
            </div>
          ) : desktopPaginated.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <p className="text-lg mb-2">কোনো প্রোডাক্ট পাওয়া যায়নি</p>
              <Button variant="outline" onClick={resetFilters}>ফিল্টার রিসেট করুন</Button>
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-5">
              {desktopPaginated.map((p) => (
                <ProductCard key={p.id} product={p} whatsappNumber={settings?.whatsapp_number} onViewDetails={() => openModal(p)} />
              ))}
            </div>
          )}
          {filtered.length > 0 && (
            <div className="mt-8">
              <PaginationSimple currentPage={currentPage} totalPages={desktopTotalPages} onPageChange={handlePageChange} itemsPerPage={DESKTOP_ITEMS_PER_PAGE} totalItems={filtered.length} />
            </div>
          )}
        </div>
      </div>

      <ProductModal product={selectedProduct} open={modalOpen} onOpenChange={setModalOpen} whatsappNumber={settings?.whatsapp_number} phoneNumber={settings?.phone_number} />
      <FloatingWhatsApp />
    </AppLayout>
  );
};

export default CategoryPage;