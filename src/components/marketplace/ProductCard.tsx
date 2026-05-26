import { Link } from "react-router-dom";
import { Product } from "@/hooks/useProducts";
import { Package } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ensureTaka, ensureSlash } from "@/utils/priceUtils";

interface ProductCardProps {
  product: Product;
  whatsappNumber?: string;
  onViewDetails?: () => void;
  linkTo?: string;
}

const extractFirstNumber = (text: string): number | null => {
  const match = text.replace(/,/g, '').match(/\d+/);
  return match ? parseInt(match[0], 10) : null;
};

const ProductCard = ({ product, onViewDetails, linkTo }: ProductCardProps) => {
  const primaryImage = product.product_images?.find((i) => i.is_primary) || product.product_images?.[0];

  const getDiscountPercentage = (): number | null => {
    if (product.discount_percentage != null && product.discount_percentage > 0) {
      return product.discount_percentage;
    }
    if (product.price_text && product.original_price_text) {
      const current = extractFirstNumber(product.price_text);
      const original = extractFirstNumber(product.original_price_text);
      if (current && original && original > current) {
        return Math.round(((original - current) / original) * 100);
      }
    }
    return null;
  };

  const discount = getDiscountPercentage();

  const getPriceDisplay = () => {
    if (product.price_text) return ensureTaka(product.price_text);
    const min = product.price_range_min;
    const max = product.price_range_max;
    if (!min && !max) return "মূল্য জানতে যোগাযোগ করুন";
    if (min && max && min !== max) return `৳${min.toLocaleString()} - ৳${max.toLocaleString()}`;
    return `৳${(min || max || 0).toLocaleString()}`;
  };

  // The canonical URL for this product (for crawlers)
  const productUrl = `/product/${product.slug || product.id}`;

  // onClick handler for the CTA button — intercept click for modal/custom link behavior
  const handleCtaClick = (e: React.MouseEvent) => {
    if (onViewDetails) {
      e.preventDefault();
      e.stopPropagation();
      onViewDetails();
    } else if (linkTo) {
      // linkTo is handled by the outer <Link>, but if it differs we navigate there
      // Actually the outer Link always goes to productUrl for SEO, so we don't need special handling
    }
  };

  // onClick handler for the card — intercept for modal behavior
  const handleCardClick = (e: React.MouseEvent) => {
    if (onViewDetails) {
      e.preventDefault();
      onViewDetails();
    }
  };

  const cardContent = (
    <>
      {/* Image — square aspect ratio */}
      <div className="aspect-square overflow-hidden relative border-b border-border">
        {primaryImage ? (
          <img
            src={primaryImage.image_url}
            alt={primaryImage.alt_text || product.name}
            className="w-full h-full object-contain bg-orange-50 group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-orange-50 to-amber-100 text-orange-300 gap-1">
            <Package className="w-10 h-10 opacity-60" />
            <span className="text-[9px] opacity-50 font-medium">ছবি নেই</span>
          </div>
        )}

        {/* Badges overlay — compact */}
        <div className="absolute top-0 left-0 right-0 flex justify-between p-1">
          <div className="flex flex-col gap-0.5">
            {discount != null && discount > 0 && (
              <span className="bg-red-500 text-white text-[11px] font-bold px-2 py-0.5 rounded-full shadow-sm leading-tight">
                {discount}% ছাড়
              </span>
            )}
          </div>
          {product.is_featured && (
            <span className="bg-amber-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow-sm leading-tight">
              ★ Featured
            </span>
          )}
        </div>
      </div>

      {/* Info */}
      <div className="p-2.5 flex-1 flex flex-col gap-1">
        {/* Category badge */}
        {product.category && (
          <Badge variant="secondary" className="w-fit text-[8px] px-1.5 py-0 font-medium">
            {product.category.name_bn}
          </Badge>
        )}

        <h3 className="text-xs font-semibold text-foreground line-clamp-2 leading-snug flex-1">
          {product.name_bn || product.name}
        </h3>

        {/* Price line with strikethrough */}
        <div className="flex items-baseline flex-wrap gap-x-1 gap-y-0.5">
          <span className="text-xs font-bold text-primary">
            {getPriceDisplay()}
          </span>
          {product.original_price_text && (
            <span className="text-[10px] text-muted-foreground line-through">
              {ensureTaka(product.original_price_text)}
            </span>
          )}
          {product.price_unit_text && (
            <span className="text-[9px] font-normal text-muted-foreground">
              {ensureSlash(product.price_unit_text)}
            </span>
          )}
        </div>

        {/* CTA Button */}
        <Button
          onClick={handleCtaClick}
          className="w-full h-7 text-[10px] font-bold rounded-lg bg-gradient-to-r from-green-500 via-teal-500 to-cyan-500 hover:from-green-600 hover:via-teal-600 hover:to-cyan-600 text-white mt-0.5"
        >
          বিস্তারিত দেখুন
        </Button>
      </div>
    </>
  );

  const className = "bg-card border border-gray-300 dark:border-zinc-600 rounded-xl overflow-hidden cursor-pointer shadow-soft hover:shadow-lift transition-all duration-300 group flex flex-col h-full mobile-card-active touch-manipulation no-underline text-inherit";

  // Always render as <Link> (which produces <a>) for SEO crawlability
  // onClick intercepts navigation for modal behavior when needed
  return (
    <Link to={linkTo || productUrl} onClick={handleCardClick} className={className}>
      {cardContent}
    </Link>
  );
};

export default ProductCard;
