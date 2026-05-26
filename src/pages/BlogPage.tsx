import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { usePrerenderReady } from "@/hooks/usePrerenderReady";
import { Helmet } from "react-helmet-async";
import { usePageSeo } from "@/hooks/usePageSeo";
import AppLayout from "@/components/app/AppLayout";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Filter, FileText, ShoppingBag } from "lucide-react";
import BlogSliderCard from "@/components/blog/BlogSliderCard";
import PaginationSimple from "@/components/ui/pagination-simple";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import type { BlogContentData } from "@/types/contentBlocks";

const ITEMS_PER_PAGE = 12;

const parseBlogData = (contentBn: string | null): BlogContentData | null => {
  if (!contentBn) return null;
  try {
    const parsed = JSON.parse(contentBn);
    if (parsed && typeof parsed === "object" && parsed.content_blocks) return parsed;
    return null;
  } catch {
    return null;
  }
};

const BlogPage = () => {
  const [activeFilter, setActiveFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const { data: seoData, isLoading: seoLoading } = usePageSeo("blog");
  const { data: settings } = useSiteSettings();

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ["blog-posts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("blog_posts")
        .select("*")
        .eq("is_published", true)
        .order("sort_order", { ascending: true })
        .order("published_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  usePrerenderReady(isLoading || seoLoading);

  const allFilterTags = useMemo(() => {
    if (settings?.blog_hub_filter_tags) {
      try {
        const parsed = JSON.parse(settings.blog_hub_filter_tags);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return [];
  }, [settings]);

  const filteredPosts = useMemo(() => {
    if (activeFilter === "all") return posts;
    return posts.filter((post) => {
      const data = parseBlogData(post.content_bn);
      return data?.filter_tags?.includes(activeFilter) || false;
    });
  }, [posts, activeFilter]);

  const totalPages = Math.ceil(filteredPosts.length / ITEMS_PER_PAGE);
  const paginatedPosts = filteredPosts.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const handleFilterChange = (filter: string) => {
    setActiveFilter(filter);
    setCurrentPage(1);
  };

  return (
    <AppLayout>
      <Helmet>
        <title>{seoData?.meta_title || "ব্লগ | প্রিন্টিং টিপস ও গাইড | Sun Printing & Packaging"}</title>
        <meta name="description" content={seoData?.meta_description || "প্রিন্টিং, ডিজাইন এবং মার্কেটিং বিষয়ে দরকারি টিপস ও আর্টিকেল পড়ুন।"} />
        {seoData?.meta_keywords && <meta name="keywords" content={seoData.meta_keywords} />}
        <meta property="og:title" content={seoData?.og_title || seoData?.meta_title || "ব্লগ | Sun Printing & Packaging"} />
        <meta property="og:description" content={seoData?.og_description || seoData?.meta_description || ""} />
        {seoData?.og_image && <meta property="og:image" content={seoData.og_image} />}
        {seoData?.og_image_alt && <meta property="og:image:alt" content={seoData.og_image_alt} />}
        <meta property="og:url" content="https://printingsun.com/printing-service-blog" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Sun Printing & Packaging" />
        <link rel="canonical" href={seoData?.canonical_url || "https://printingsun.com/printing-service-blog"} />
        <meta name="robots" content="index, follow" />
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            "name": seoData?.meta_title || "ব্লগ | প্রিন্টিং টিপস ও গাইড",
            "description": seoData?.meta_description || "প্রিন্টিং, ডিজাইন এবং মার্কেটিং বিষয়ে দরকারি টিপস ও আর্টিকেল পড়ুন।",
            "url": "https://printingsun.com/printing-service-blog",
            "publisher": {
              "@type": "Organization",
              "name": "Sun Printing & Packaging",
              "url": "https://printingsun.com"
            }
          })}
        </script>
      </Helmet>

      <div className="max-w-[1300px] mx-auto px-3 sm:px-4 lg:px-8 py-6 lg:py-10">
        {/* Hub Banner - amber/orange gradient */}
        <div className="relative bg-gradient-to-br from-[hsl(38,92%,50%)] via-[hsl(32,90%,48%)] to-[hsl(25,88%,45%)] rounded-2xl p-5 lg:p-8 mb-6 overflow-hidden">
          {/* Dot pattern */}
          <svg className="absolute inset-0 w-full h-full opacity-[0.08]" xmlns="http://www.w3.org/2000/svg">
            <pattern id="dots" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
              <circle cx="10" cy="10" r="1.5" fill="white" />
            </pattern>
            <rect width="100%" height="100%" fill="url(#dots)" />
          </svg>
          <div className="relative z-10 flex flex-col items-center text-center gap-3">
            <div className="w-20 h-20 md:w-24 md:h-24 rounded-2xl bg-white/15 border-2 border-white/30 backdrop-blur-sm flex items-center justify-center">
              <span className="text-4xl md:text-5xl">{settings?.blog_hub_icon || "📚"}</span>
            </div>
            <div>
              <h1 className="text-2xl md:text-4xl font-extrabold text-white drop-shadow-lg">{settings?.blog_hub_title || "ব্লগ"}</h1>
              <p className="text-sm md:text-lg text-white/80 mt-1">{settings?.blog_hub_subtitle || "প্রিন্টিং, ডিজাইন ও ব্যবসা বিষয়ক আর্টিকেল"}</p>
            </div>
          </div>
        </div>

        {/* CTA Banner */}
        <Link
          to="/printing-products-service-bd"
          className="block bg-gradient-to-r from-primary to-primary/80 rounded-xl p-4 mb-5 group hover:shadow-lg transition-all"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-primary-foreground/80 text-xs font-medium mb-0.5">প্রিন্টিং দরকার?</p>
              <h3 className="text-primary-foreground font-bold text-base">আমাদের সব প্রোডাক্ট দেখুন</h3>
            </div>
            <div className="bg-white/20 rounded-full p-2.5 group-hover:bg-white/30 transition-colors">
              <ShoppingBag size={20} className="text-primary-foreground" />
            </div>
          </div>
        </Link>

        {/* Filter Tags */}
        {allFilterTags.length > 0 && (
          <div className="mb-5 bg-amber-50 rounded-xl border-2 border-amber-300 p-4">
            <div className="flex items-center gap-2 mb-3 text-sm text-foreground">
              <Filter size={14} />
              <span className="font-semibold">Filter by tag</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => handleFilterChange("all")}
                className={`px-3.5 py-1.5 rounded-lg text-sm transition-all border ${
                  activeFilter === "all"
                    ? "bg-amber-600 text-white border-amber-600 shadow-md font-semibold"
                    : "bg-white text-foreground border-amber-400 font-medium hover:border-amber-500"
                }`}
              >
                All
              </button>
              {allFilterTags.map((tag) => (
                <button
                  key={tag}
                  onClick={() => handleFilterChange(tag)}
                  className={`px-3.5 py-1.5 rounded-lg text-sm transition-all border whitespace-nowrap ${
                    activeFilter === tag
                      ? "bg-amber-600 text-white border-amber-600 shadow-md font-semibold"
                      : "bg-white text-foreground border-amber-400 font-medium hover:border-amber-500"
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Count Bar */}
        <div className="flex items-center justify-between mb-4 text-sm text-muted-foreground">
          <span>মোট {filteredPosts.length} টি আর্টিকেল পাওয়া গেছে</span>
          {filteredPosts.length > 0 && totalPages > 1 && (
            <span>পৃষ্ঠা {currentPage} / {totalPages}</span>
          )}
        </div>

        {/* Posts Grid */}
        {isLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-lg overflow-hidden">
                <Skeleton className="h-24 md:h-36 w-full" />
                <div className="p-3 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <FileText size={40} className="mx-auto mb-3 text-muted-foreground/40" />
            <p className="text-lg mb-1">এই ক্যাটাগরিতে কোনো আর্টিকেল নেই</p>
            <p className="text-sm">অন্য ফিল্টার ব্যবহার করুন</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {paginatedPosts.map((post) => {
                const data = parseBlogData(post.content_bn);
                return (
                  <BlogSliderCard
                    key={post.id}
                    title={post.title_bn}
                    description={data?.subtitle || post.excerpt_bn || ""}
                    category={post.category || ""}
                    slug={post.slug}
                    thumbnail={post.featured_image}
                    publishedAt={post.published_at || ""}
                    featured={post.is_featured ?? false}
                    filterTags={data?.filter_tags}
                  />
                );
              })}
            </div>

            {/* Pagination */}
            <PaginationSimple
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              itemsPerPage={ITEMS_PER_PAGE}
              totalItems={filteredPosts.length}
            />
          </>
        )}
      </div>
    </AppLayout>
  );
};

export default BlogPage;
