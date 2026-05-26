import { useParams, Link } from "react-router-dom";
import { useProducts } from "@/hooks/useProducts";
import { useProductCategoryBySlug, useSubCategories } from "@/hooks/useProductCategories";
import ProductCard from "@/components/marketplace/ProductCard";
import { Loader2, ChevronRight } from "lucide-react";

const CategoryPage = () => {
  const { categorySlug } = useParams();
  const { data: category } = useProductCategoryBySlug(categorySlug);
  const { data: subs = [] } = useSubCategories(category?.id);
  const { data: products = [], isLoading } = useProducts(categorySlug);

  return (
    <div className="max-w-[1600px] mx-auto px-4 py-6 space-y-6">
      <nav className="text-xs text-muted-foreground flex items-center gap-1">
        <Link to="/" className="hover:text-foreground">হোম</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground">{category?.name_bn || categorySlug}</span>
      </nav>

      <div>
        <h1 className="text-2xl font-bold text-foreground">{category?.name_bn}</h1>
        {category?.description_bn && (
          <p className="text-sm text-muted-foreground mt-1">{category.description_bn}</p>
        )}
      </div>

      {subs.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {subs.map((s) => (
            <Link
              key={s.id}
              to={`/category/${s.slug}`}
              className="px-3 py-1.5 text-xs rounded-full bg-card border border-border hover:border-primary/40"
            >
              {s.name_bn}
            </Link>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">এই ক্যাটাগরিতে কোনো প্রোডাক্ট নেই</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
};

export default CategoryPage;
