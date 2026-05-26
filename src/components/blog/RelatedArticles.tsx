import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Layers, FileText, Calendar, ArrowRight } from "lucide-react";
import type { BlogContentData } from "@/types/contentBlocks";

interface RelatedArticlesProps {
  currentSlug: string;
  category?: string;
  categoryName?: string;
}

const formatDate = (dateStr: string | null) => {
  if (!dateStr) return "";
  try { return new Date(dateStr).toLocaleDateString("bn-BD"); } catch { return ""; }
};

const parseFilterTags = (contentBn: string | null): string[] => {
  if (!contentBn) return [];
  try {
    const parsed = JSON.parse(contentBn);
    return parsed?.filter_tags || [];
  } catch { return []; }
};

const RelatedArticles = ({ currentSlug, category, categoryName }: RelatedArticlesProps) => {
  const { data: articles = [], isLoading } = useQuery({
    queryKey: ["related-articles", currentSlug, category],
    queryFn: async () => {
      let query = supabase
        .from("blog_posts")
        .select("id, slug, title_bn, category, featured_image, published_at, content_bn")
        .eq("is_published", true)
        .neq("slug", currentSlug)
        .order("sort_order", { ascending: true })
        .order("published_at", { ascending: false })
        .limit(4);

      if (category) query = query.eq("category", category);
      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    },
  });

  const headerText = `${categoryName || category || "সম্পর্কিত"} এর আরো পোষ্ট`;

  if (isLoading) {
    return (
      <div className="my-6 rounded-xl overflow-hidden border-2 border-[hsl(12,85%,55%)]">
        <div className="bg-gradient-to-r from-[hsl(12,85%,50%)] to-[hsl(25,90%,55%)] rounded-t-lg px-3 sm:px-4 py-2.5 sm:py-3 shadow-md flex items-center gap-2.5">
          <div className="w-7 h-7 sm:w-9 sm:h-9 bg-white rounded-lg shadow-sm flex items-center justify-center shrink-0">
            <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[hsl(12,80%,50%)]" />
          </div>
          <span className="text-white font-bold text-xs sm:text-sm tracking-wide drop-shadow-sm">{headerText}</span>
        </div>
        <div className="bg-card p-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-40 rounded-xl" />)}
          </div>
        </div>
      </div>
    );
  }

  if (articles.length === 0) return null;

  return (
    <div className="my-6 rounded-xl overflow-hidden border-2 border-[hsl(12,85%,55%)]">
      <div className="bg-gradient-to-r from-[hsl(12,85%,50%)] to-[hsl(25,90%,55%)] rounded-t-lg px-3 sm:px-4 py-2.5 sm:py-3 shadow-md flex items-center gap-2.5">
        <div className="w-7 h-7 sm:w-9 sm:h-9 bg-white rounded-lg shadow-sm flex items-center justify-center shrink-0">
          <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[hsl(12,80%,50%)]" />
        </div>
        <span className="text-white font-bold text-xs sm:text-sm tracking-wide drop-shadow-sm">{headerText}</span>
      </div>
      <div className="bg-card p-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {articles.map((article) => {
            const tags = parseFilterTags(article.content_bn);
            return (
              <Link key={article.id} to={`/printing-service-blog/${article.slug}`} className="bg-card border border-border rounded-lg overflow-hidden hover:shadow-lg transition-all group">
                {article.featured_image ? (
                  <img src={article.featured_image} alt={article.title_bn} className="w-full h-24 md:h-36 object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
                ) : (
                  <div className="w-full h-24 md:h-36 bg-[#d5f5f6] flex items-center justify-center">
                    <FileText size={24} className="text-primary/40" />
                  </div>
                )}
                <div className="p-3">
                  <p className="text-[11px] md:text-sm font-bold text-foreground line-clamp-2 group-hover:text-[hsl(217,91%,40%)] transition-colors">{article.title_bn}</p>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="flex items-center gap-1 text-[9px] md:text-[11px] text-muted-foreground font-semibold">
                      <Calendar size={10} />
                      {formatDate(article.published_at)}
                    </span>
                    {tags.length > 0 && (
                      <span className="bg-teal-500 text-white text-[8px] md:text-[10px] font-bold px-1.5 py-0.5 rounded">{tags[0]}</span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
        <div className="text-center mt-4">
          <Link to="/printing-service-blog" className="inline-flex items-center gap-1.5 bg-teal-500 hover:bg-teal-600 text-white rounded-full px-6 py-2 text-sm font-semibold transition-colors" onClick={() => window.scrollTo({ top: 0, behavior: 'instant' })}>
            আরো পোষ্ট <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default RelatedArticles;
