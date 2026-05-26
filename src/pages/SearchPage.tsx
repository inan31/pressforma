import { useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useProducts, sortProductsDefault } from "@/hooks/useProducts";
import { useAllProductCategories } from "@/hooks/useProductCategories";
import ProductCard from "@/components/marketplace/ProductCard";
import { Input } from "@/components/ui/input";
import { Search, Loader2 } from "lucide-react";

const SearchPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get("q") || "";
  const categoryParam = searchParams.get("category") || "";
  const [query, setQuery] = useState(initialQ);

  const { data: products = [], isLoading } = useProducts(categoryParam || undefined);
  const { data: allCategories = [] } = useAllProductCategories();

  const filtered = useMemo(() => {
    const sorted = sortProductsDefault(products, allCategories);
    if (!query.trim()) return sorted;
    const q = query.toLowerCase();
    return sorted.filter(
      (p) =>
        (p.name_bn || "").toLowerCase().includes(q) ||
        (p.name || "").toLowerCase().includes(q) ||
        (p.sku || "").toLowerCase().includes(q) ||
        (p.tags_bn || "").toLowerCase().includes(q)
    );
  }, [products, allCategories, query]);

  const updateQuery = (v: string) => {
    setQuery(v);
    const params = new URLSearchParams(searchParams);
    if (v) params.set("q", v);
    else params.delete("q");
    setSearchParams(params, { replace: true });
  };

  const parentCats = allCategories.filter((c) => !c.parent_category_id);

  return (
    <div className="max-w-[1600px] mx-auto px-4 py-6 space-y-6">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => updateQuery(e.target.value)}
          placeholder="প্রোডাক্ট, SKU, ট্যাগ খুঁজুন..."
          className="pl-10 h-11"
        />
      </div>

      {parentCats.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              const p = new URLSearchParams(searchParams);
              p.delete("category");
              setSearchParams(p, { replace: true });
            }}
            className={`px-3 py-1.5 text-xs rounded-full border ${
              !categoryParam ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"
            }`}
          >
            সব
          </button>
          {parentCats.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                const p = new URLSearchParams(searchParams);
                p.set("category", c.slug || "");
                setSearchParams(p, { replace: true });
              }}
              className={`px-3 py-1.5 text-xs rounded-full border ${
                categoryParam === c.slug ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"
              }`}
            >
              {c.name_bn}
            </button>
          ))}
        </div>
      )}

      <div className="text-xs text-muted-foreground">{filtered.length} টি প্রোডাক্ট</div>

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

export default SearchPage;
