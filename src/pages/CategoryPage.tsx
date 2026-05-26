import { useState, useMemo } from "react";
import { useParams, useSearchParams, Link, useNavigate } from "react-router-dom";
import { useProducts, sortProductsDefault } from "@/hooks/useProducts";
import { useProductCategoryBySlug, useSubCategories, useAllProductCategories } from "@/hooks/useProductCategories";
import { getIconByName } from "@/utils/iconMapping";
import ProductCard from "@/components/marketplace/ProductCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, Search, RotateCcw, Sparkles, Package, ChevronRight } from "lucide-react";

const CategoryPage = () => {
  const { categorySlug } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const subParam = searchParams.get("sub") || "";
  const [query, setQuery] = useState("");

  const { data: category } = useProductCategoryBySlug(categorySlug);
  const { data: subs = [] } = useSubCategories(category?.id);
  const { data: allCategories = [] } = useAllProductCategories();
  // Always fetch the parent's full product set; subcategory filter happens client-side
  const { data: products = [], isLoading } = useProducts(categorySlug);

  const parentCats = allCategories.filter((c) => !c.parent_category_id);
  const activeSub = subs.find((s) => s.slug === subParam);

  const filtered = useMemo(() => {
    let list = products;
    if (activeSub) list = list.filter((p) => p.category_id === activeSub.id);
    const sorted = sortProductsDefault(list, allCategories);
    if (!query.trim()) return sorted;
    const q = query.toLowerCase();
    return sorted.filter(
      (p) =>
        (p.name_bn || "").toLowerCase().includes(q) ||
        (p.name || "").toLowerCase().includes(q) ||
        (p.sku || "").toLowerCase().includes(q) ||
        (p.tags_bn || "").toLowerCase().includes(q)
    );
  }, [products, allCategories, query, activeSub]);

  const setSub = (slug: string) => {
    const p = new URLSearchParams(searchParams);
    if (slug) p.set("sub", slug);
    else p.delete("sub");
    setSearchParams(p, { replace: true });
  };

  const reset = () => {
    setQuery("");
    setSub("");
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 py-6 space-y-5">
      {/* Parent category chips */}
      {parentCats.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {parentCats.map((c) => (
            <button
              key={c.id}
              onClick={() => navigate(`/category/${c.slug}`)}
              className={`px-3 py-1.5 text-xs rounded-full border transition ${
                c.slug === categorySlug
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card border-border hover:border-primary/40"
              }`}
            >
              {c.name_bn}
            </button>
          ))}
        </div>
      )}

      {/* Heading */}
      <div>
        <nav className="text-xs text-muted-foreground flex items-center gap-1 mb-1">
          <Link to="/" className="hover:text-foreground">হোম</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-foreground">{category?.name_bn || categorySlug}</span>
          {activeSub && (
            <>
              <ChevronRight className="h-3 w-3" />
              <span className="text-foreground">{activeSub.name_bn}</span>
            </>
          )}
        </nav>
        <h1 className="text-2xl font-bold text-foreground">{category?.name_bn}</h1>
        {category?.description_bn && (
          <p className="text-sm text-muted-foreground mt-1">{category.description_bn}</p>
        )}
      </div>

      {/* Search + Reset */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="প্রোডাক্টের নাম জানেন না? ক্যাটাগরি চিপ থেকে ব্রাউজ করুন, অথবা নাম লিখুন"
            className="pl-10 h-11"
          />
        </div>
        <Button variant="destructive" onClick={reset} className="h-11">
          <RotateCcw className="h-4 w-4 mr-1" /> রিসেট
        </Button>
      </div>

      {/* Count */}
      <div className="bg-muted/40 rounded-lg px-4 py-2.5 flex items-center gap-2 border border-border">
        <span className="bg-primary text-primary-foreground rounded-full w-7 h-7 text-xs font-bold flex items-center justify-center">
          {filtered.length}
        </span>
        <span className="text-sm text-foreground">টি প্রোডাক্ট পাওয়া গেছে</span>
      </div>

      {/* Sub-category cards */}
      {subs.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-foreground mb-2">সাব-ক্যাটাগরি</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            <button
              onClick={() => setSub("")}
              className={`p-3 rounded-lg border-2 flex items-center gap-2.5 text-left transition ${
                !subParam ? "border-primary bg-primary/5" : "border-border bg-card hover:border-primary/40"
              }`}
            >
              <div className="w-9 h-9 rounded-md bg-primary/10 flex items-center justify-center">
                <Sparkles className="h-4 w-4 text-primary" />
              </div>
              <span className="text-sm font-medium">সব</span>
            </button>
            {subs.map((s) => {
              const Icon = s.icon ? getIconByName(s.icon) : Package;
              const isActive = subParam === s.slug;
              return (
                <button
                  key={s.id}
                  onClick={() => setSub(s.slug || "")}
                  className={`p-3 rounded-lg border-2 flex items-center gap-2.5 text-left transition ${
                    isActive ? "border-primary bg-primary/5" : "border-border bg-card hover:border-primary/40"
                  }`}
                >
                  <div
                    className="w-9 h-9 rounded-md flex items-center justify-center text-white flex-shrink-0"
                    style={{ backgroundColor: s.header_color || category?.header_color || "hsl(var(--primary))" }}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="text-sm font-medium line-clamp-2">{s.name_bn}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Products */}
      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">কোনো প্রোডাক্ট পাওয়া যায়নি</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
};

export default CategoryPage;
