import { Link } from "react-router-dom";
import { FileText } from "lucide-react";
import { getImageUrl } from "@/utils/imageUtils";

interface BlogSliderCardProps {
  title: string;
  description?: string;
  category?: string;
  slug: string;
  thumbnail?: string | null;
  publishedAt?: string;
  featured?: boolean;
  filterTags?: string[];
}

const formatDate = (dateStr?: string) => {
  if (!dateStr) return "";
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return "";
    const d = date.getDate();
    const m = date.getMonth() + 1;
    const y = String(date.getFullYear()).slice(-2);
    return `${d}/${m}/${y}`;
  } catch {
    return "";
  }
};

const BlogSliderCard = ({ title, description, category, slug, thumbnail, publishedAt, featured, filterTags }: BlogSliderCardProps) => {
  const imageUrl = getImageUrl(thumbnail);

  return (
    <Link to={`/printing-service-blog/${slug}`} className="block bg-card border border-border rounded-lg overflow-hidden shadow-sm hover:shadow-lg transition-all group">
      {/* Image */}
      <div className="relative">
        {featured && (
          <div className="absolute top-2 left-2 z-10 bg-accent text-accent-foreground text-[9px] md:text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1">
            ★ Featured
          </div>
        )}
        {imageUrl ? (
          <img src={imageUrl} alt={title} className="w-full h-24 md:h-36 object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
        ) : (
          <div className="w-full h-24 md:h-36 bg-[hsl(180,60%,93%)] flex items-center justify-center">
            <FileText size={32} className="text-primary/30" />
          </div>
        )}
      </div>
      {/* Content */}
      <div className="p-3">
        <h3 className="font-bold text-[11px] md:text-sm text-foreground line-clamp-2 group-hover:text-[hsl(217,91%,40%)] transition-colors leading-snug">{title}</h3>
        {description && <p className="text-[9px] md:text-xs text-muted-foreground mt-1.5 line-clamp-2">{description}</p>}
        <div className="flex items-center justify-between mt-3">
          <span className="text-[9px] md:text-[11px] text-muted-foreground font-semibold">
            {formatDate(publishedAt)}
          </span>
        {filterTags && filterTags.length > 0 && (
            <span className="text-[8px] md:text-[10px] font-bold text-white bg-teal-500 px-1.5 py-0.5 rounded">{filterTags[0]}</span>
          )}
        </div>
      </div>
    </Link>
  );
};

export default BlogSliderCard;
