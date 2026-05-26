import { Link } from "react-router-dom";
import { Product } from "@/hooks/useProducts";
import { Package } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ensureTaka, ensureSlash } from "@/utils/priceUtils";

interface ProductCardProps {
  product: Product;
}

const ProductCard = ({ product }: ProductCardProps) => {
  const sortedImages = [...(product.product_images || [])].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
  );
  const primaryImage = sortedImages[0];
  const productUrl = `/product/${product.slug || product.id}`;

  const priceDisplay = product.price_text
    ? ensureTaka(product.price_text)
    : product.my_price_min
    ? `৳${product.my_price_min}${product.my_price_max && product.my_price_max !== product.my_price_min ? ` - ৳${product.my_price_max}` : ""}`
    : "—";

  return (
    <Link
      to={productUrl}
      className="bg-card border border-border rounded-xl overflow-hidden shadow-sm hover:shadow-md hover:border-primary/40 transition-all duration-200 group flex flex-col h-full"
    >
      <div className="aspect-square overflow-hidden relative bg-muted/30">
        {primaryImage ? (
          <img
            src={primaryImage.image_url}
            alt={primaryImage.alt_text || product.name_bn || product.name}
            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground/50 gap-1">
            <Package className="w-10 h-10" />
            <span className="text-[10px]">ছবি নেই</span>
          </div>
        )}
        {product.is_featured && (
          <span className="absolute top-2 left-2 bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
            ★ Featured
          </span>
        )}
      </div>

      <div className="p-3 flex-1 flex flex-col gap-1.5">
        {product.category && (
          <Badge variant="secondary" className="w-fit text-[9px] px-1.5 py-0">
            {product.category.name_bn}
          </Badge>
        )}
        <h3 className="text-sm font-semibold text-foreground line-clamp-2 leading-snug flex-1">
          {product.name_bn || product.name}
        </h3>
        <div className="flex items-baseline flex-wrap gap-x-1">
          <span className="text-sm font-bold text-primary">{priceDisplay}</span>
          {product.price_unit_text && (
            <span className="text-[10px] text-muted-foreground">{ensureSlash(product.price_unit_text)}</span>
          )}
        </div>
      </div>
    </Link>
  );
};

export default ProductCard;
