import { useState } from "react";
import { Link } from "react-router-dom";
import { TrendingUp, Clock, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";

interface SidebarArticle {
  id: string;
  title_bn: string;
  slug: string;
  content_bn: string | null;
  published_at: string | null;
}

interface BlogArticleSidebarProps {
  currentSlug?: string;
}

const formatDate = (dateString: string | null) => {
  if (!dateString) return "";
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString("bn-BD", { day: "numeric", month: "long", year: "numeric" });
  } catch {
    return "";
  }
};

const getFirstFilterTag = (contentBn: string | null): string | null => {
  if (!contentBn) return null;
  try {
    const parsed = JSON.parse(contentBn);
    if (parsed?.filter_tags?.length > 0) return parsed.filter_tags[0];
  } catch {}
  return null;
};

const BlogArticleSidebar = ({ currentSlug }: BlogArticleSidebarProps) => {
  const [activeTab, setActiveTab] = useState<"recent" | "popular">("recent");

  const { data: recentArticles = [], isLoading: isLoadingRecent } = useQuery({
    queryKey: ["sidebar-recent-posts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("blog_posts")
        .select("id, title_bn, slug, content_bn, published_at")
        .eq("is_published", true)
        .eq("show_in_recent", true)
        .order("published_at", { ascending: false })
        .limit(5);
      if (error) throw error;
      return (data || []) as SidebarArticle[];
    },
  });

  const { data: popularArticles = [], isLoading: isLoadingPopular } = useQuery({
    queryKey: ["sidebar-popular-posts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("blog_posts")
        .select("id, title_bn, slug, content_bn, published_at")
        .eq("is_published", true)
        .eq("is_popular", true)
        .order("published_at", { ascending: false })
        .limit(5);
      if (error) throw error;
      return (data || []) as SidebarArticle[];
    },
  });

  const isLoading = activeTab === "recent" ? isLoadingRecent : isLoadingPopular;
  const displayedPosts = activeTab === "recent" ? recentArticles : popularArticles;
  const filteredPosts = currentSlug ? displayedPosts.filter(p => p.slug !== currentSlug) : displayedPosts;

  if (isLoading) {
    return (
      <div className="bg-card border-2 border-border rounded-xl overflow-hidden">
        <div className="flex border-b border-border">
          <div className="flex-1 py-3 text-sm font-bold text-center">সাম্প্রতিক</div>
          <div className="flex-1 py-3 text-sm font-bold text-center">জনপ্রিয়</div>
        </div>
        <div className="p-3 space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-start gap-2.5 p-1.5">
              <Skeleton className="w-7 h-7 rounded-full" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card border-2 border-border rounded-xl overflow-hidden">
      <div className="flex border-b border-border">
        <button
          onClick={() => setActiveTab("recent")}
          className={cn(
            "flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 transition-all border-r border-border",
            activeTab === "recent"
              ? "text-foreground bg-gradient-to-r from-[hsl(185,75%,95%)] to-white border-b-2 border-b-[hsl(185,75%,45%)]"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
          )}
        >
          <Clock size={14} />
          সাম্প্রতিক
        </button>
        <button
          onClick={() => setActiveTab("popular")}
          className={cn(
            "flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 transition-all",
            activeTab === "popular"
              ? "text-foreground bg-gradient-to-r from-[hsl(185,75%,95%)] to-white border-b-2 border-b-[hsl(185,75%,45%)]"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
          )}
        >
          <TrendingUp size={14} />
          জনপ্রিয়
        </button>
      </div>

      <div className="p-3 space-y-1">
        {filteredPosts.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-4">
            {activeTab === "recent" ? "কোনো সাম্প্রতিক আর্টিকেল নেই" : "কোনো জনপ্রিয় আর্টিকেল নেই"}
          </p>
        ) : (
          filteredPosts.map((post, index) => {
            const filterTag = getFirstFilterTag(post.content_bn);
            return (
              <Link key={post.id} to={`/printing-service-blog/${post.slug}`} className="flex items-start gap-2.5 group p-1.5 rounded-lg hover:bg-[hsl(185,75%,95%)] transition-colors">
                <div className="w-7 h-7 rounded-full bg-primary text-primary-foreground font-bold text-sm flex items-center justify-center shrink-0 mt-0.5">
                  {index + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors">{post.title_bn}</p>
                  <div className="flex items-center justify-between mt-1">
                    {filterTag && (
                      <span className="bg-teal-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">{filterTag}</span>
                    )}
                    {post.published_at && (
                      <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                        <Calendar size={9} />
                        {formatDate(post.published_at)}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
};

export default BlogArticleSidebar;
