import { Link } from "react-router-dom";
import { getIconByName } from "@/utils/iconMapping";
import { ProductCategory } from "@/hooks/useProductCategories";

interface ProductCategoryCardProps {
  category: ProductCategory;
}

const ProductCategoryCard = ({ category }: ProductCategoryCardProps) => {
  const Icon = getIconByName(category.icon || "Package");
  const color = category.header_color || "hsl(259 94% 51%)";

  return (
    <Link
      to={`/printing-products-service-bd?category=${category.slug || ""}`}
      className="flex flex-col items-center p-3 lg:p-4 rounded-2xl hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 press-effect touch-manipulation border border-border bg-card no-underline"
    >
      <div
        className="w-11 h-11 lg:w-12 lg:h-12 rounded-full flex items-center justify-center mb-2 shadow-sm"
        style={{ backgroundColor: color }}
      >
        <Icon size={20} className="text-white" />
      </div>
      <p className="text-foreground text-[11px] lg:text-xs font-semibold text-center leading-tight">
        {category.name_bn}
      </p>
    </Link>
  );
};

export default ProductCategoryCard;
