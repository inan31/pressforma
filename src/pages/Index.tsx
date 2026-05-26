import { Link } from "react-router-dom";
import { useProductCategories } from "@/hooks/useProductCategories";
import { useProducts } from "@/hooks/useProducts";
import { getIconByName } from "@/utils/iconMapping";
import ProductCard from "@/components/marketplace/ProductCard";
import { Package } from "lucide-react";
import { Loader2 } from "lucide-react";

const Index = () => {
  const { data: categories = [], isLoading: catLoading } = useProductCategories();
  const { data: products = [] } = useProducts();

  const recentProducts = [...products].slice(0, 12);

  return (
    <div className="max-w-[1600px] mx-auto px-4 py-6 space-y-8">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Product Intelligence Hub</h1>
        <p className="text-sm text-muted-foreground mt-1">
          সব প্রোডাক্ট, ছবি, source files, vendor quotes — এক জায়গায়
        </p>
      </div>

      {/* Categories */}
      <section>
        <h2 className="text-base font-semibold text-foreground mb-3">ক্যাটাগরি</h2>
        {catLoading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : categories.length === 0 ? (
          <div className="text-sm text-muted-foreground bg-muted/30 rounded-lg p-6 text-center">
            এখনো কোনো ক্যাটাগরি নেই। Admin panel থেকে যোগ করুন।
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {categories.map((cat) => {
              const Icon = cat.icon ? getIconByName(cat.icon) : Package;
              return (
                <Link
                  key={cat.id}
                  to={`/category/${cat.slug}`}
                  className="bg-card border border-border rounded-xl p-4 flex flex-col items-center gap-2 hover:border-primary/40 hover:shadow-md transition-all"
                  style={{ borderTopColor: cat.header_color || undefined, borderTopWidth: cat.header_color ? "3px" : undefined }}
                >
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center text-white"
                    style={{ backgroundColor: cat.header_color || "hsl(var(--primary))" }}
                  >
                    <Icon size={22} />
                  </div>
                  <span className="text-xs font-semibold text-center text-foreground line-clamp-2">
                    {cat.name_bn}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent products */}
      {recentProducts.length > 0 && (
        <section>
          <h2 className="text-base font-semibold text-foreground mb-3">সাম্প্রতিক প্রোডাক্ট</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {recentProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default Index;
