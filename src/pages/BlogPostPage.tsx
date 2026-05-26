import { useParams, Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { usePrerenderReady } from "@/hooks/usePrerenderReady";
import AppLayout from "@/components/app/AppLayout";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronRight, Home } from "lucide-react";
import ContentRenderer from "@/components/blog/ContentRenderer";
import BlogHeroSection from "@/components/blog/BlogHeroSection";
import MetaInfoBox from "@/components/blog/MetaInfoBox";
import ArticleTOC from "@/components/blog/ArticleTOC";
import SourcesSection from "@/components/blog/SourcesSection";
import ShareButtonsEnd from "@/components/blog/ShareButtonsEnd";
import RelatedArticles from "@/components/blog/RelatedArticles";
import BlogArticleSidebar from "@/components/blog/BlogArticleSidebar";
import type { BlogContentData } from "@/types/contentBlocks";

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

const plainTextToBlocks = (text: string) => {
  const lines = text.split("\n");
  const blocks: any[] = [];
  let currentParagraph = "";
  const flushParagraph = () => {
    if (currentParagraph.trim()) {
      blocks.push({ type: "text", content: currentParagraph.trim() });
      currentParagraph = "";
    }
  };
  for (const line of lines) {
    if (line.startsWith("## ")) { flushParagraph(); blocks.push({ type: "heading", level: 2, text: line.replace("## ", "") }); }
    else if (line.startsWith("### ")) { flushParagraph(); blocks.push({ type: "heading", level: 3, text: line.replace("### ", "") }); }
    else if (line.startsWith("- ")) { flushParagraph(); blocks.push({ type: "list", style: "bullet", items: [line.replace("- ", "")] }); }
    else if (line.trim() === "") { flushParagraph(); }
    else { currentParagraph += (currentParagraph ? "\n" : "") + line; }
  }
  flushParagraph();
  return blocks;
};

const BlogPostPage = () => {
  const { slug } = useParams();

  const { data: post, isLoading } = useQuery({
    queryKey: ["blog-post", slug],
    enabled: !!slug,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("blog_posts")
        .select("*")
        .eq("slug", slug)
        .eq("is_published", true)
        .single();
      if (error) throw error;
      return data;
    },
  });
  usePrerenderReady(isLoading);

  if (isLoading) {
    return (
      <AppLayout>
        <div className="bg-[#f8f9fb] min-h-screen">
          <div className="max-w-[1300px] mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-5">
            <Skeleton className="h-8 w-3/4 mb-4" />
            <Skeleton className="h-48 rounded-xl mb-4" />
            <Skeleton className="h-4 w-full mb-2" />
            <Skeleton className="h-4 w-full mb-2" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!post) {
    return (
      <AppLayout>
        <div className="bg-[#f8f9fb] min-h-screen">
          <div className="text-center py-20 text-muted-foreground">আর্টিকেল পাওয়া যায়নি</div>
        </div>
      </AppLayout>
    );
  }

  const blogData = parseBlogData(post.content_bn);
  const contentBlocks = blogData?.content_blocks || plainTextToBlocks(post.content_bn || post.content || "");
  const subtitle = blogData?.subtitle || post.excerpt_bn || "";
  const filterTags = blogData?.filter_tags || [];
  const sources = blogData?.sources || [];
  const authorBio = blogData?.author_bio || "";
  const tableOfContents = blogData?.table_of_contents || [];
  const featuredImageCaption = blogData?.featured_image_caption || "";
  const pageUrl = typeof window !== "undefined" ? window.location.href : "";

  return (
    <AppLayout>
      <Helmet>
        <title>{post.meta_title || post.title_bn}</title>
        <meta name="description" content={post.meta_description || subtitle || ""} />
        {post.meta_keywords && <meta name="keywords" content={post.meta_keywords} />}
        <meta property="og:title" content={post.meta_title || post.title_bn} />
        <meta property="og:description" content={post.meta_description || subtitle || ""} />
        {post.featured_image && <meta property="og:image" content={post.featured_image} />}
        {post.featured_image && <meta property="og:image:alt" content={post.title_bn} />}
        <meta property="og:url" content={`https://printingsun.com/printing-service-blog/${slug}`} />
        <meta property="og:type" content="article" />
        <meta property="og:site_name" content="Sun Printing & Packaging" />
        <link rel="canonical" href={`https://printingsun.com/printing-service-blog/${slug}`} />
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: post.title_bn,
          description: post.meta_description || subtitle || "",
          image: post.featured_image || undefined,
          datePublished: post.published_at || post.created_at || undefined,
          dateModified: post.updated_at || undefined,
          author: {
            "@type": "Person",
            name: post.author_name || "Admin"
          },
          publisher: {
            "@type": "Organization",
            name: "Sun Printing & Packaging",
            logo: {
              "@type": "ImageObject",
              url: "https://printingsun.com/favicon.png"
            }
          },
          mainEntityOfPage: {
            "@type": "WebPage",
            "@id": `https://printingsun.com/printing-service-blog/${slug}`
          }
        })}</script>
        <meta name="robots" content="index, follow" />
      </Helmet>

      <div className="bg-[#f8f9fb] min-h-screen">
        <div className="max-w-[1300px] mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-5">
          <div className="lg:grid lg:grid-cols-12 lg:gap-5 xl:gap-8">
            {/* Main Content - 9 columns */}
            <article className="lg:col-span-9 min-w-0">
              {/* Breadcrumb */}
              <nav className="flex items-center gap-1.5 text-xs bg-white border border-[hsl(210,40%,85%)] rounded-lg px-4 py-2.5 shadow-sm mb-4 flex-wrap">
                <Link to="/" className="text-muted-foreground hover:text-primary transition-colors">
                  <Home size={16} />
                </Link>
                <ChevronRight size={14} className="text-muted-foreground/60" />
                <Link to="/printing-service-blog" className="text-[hsl(220,60%,50%)] hover:text-[hsl(220,60%,40%)] font-medium transition-colors">ব্লগ</Link>
                <ChevronRight size={14} className="text-muted-foreground/60" />
                <span className="text-foreground font-medium truncate max-w-[200px]">{post.title_bn}</span>
              </nav>

              {/* Hero Section */}
              <BlogHeroSection
                category={post.category || ""}
                title={post.title_bn}
                subtitle={subtitle}
                filterTags={filterTags}
              />

              {/* Meta Info Box */}
              <MetaInfoBox
                authorName={post.author_name || "Admin"}
                authorBio={authorBio}
                publishedAt={post.published_at || ""}
                updatedAt={post.updated_at || ""}
              />

              {/* Featured Image */}
              {post.featured_image && (
                <div className="mt-5 rounded-xl overflow-hidden border border-border/40 shadow-sm">
                  <img
                    src={post.featured_image}
                    alt={post.title_bn}
                    className="w-full h-auto aspect-[16/9] object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                  {featuredImageCaption && (
                    <p className="px-4 py-2.5 bg-muted/30 text-sm text-muted-foreground text-center border-t border-border/30">
                      {featuredImageCaption}
                    </p>
                  )}
                </div>
              )}

              {/* Content Wrapper with Blue Border */}
              <div className="mt-5 rounded-xl border-2 border-[hsl(220,50%,80%)] bg-white shadow-sm">
                <div className="p-4 sm:p-5">
                  {/* Table of Contents */}
                  {tableOfContents && tableOfContents.length > 0 && (
                    <ArticleTOC items={tableOfContents} />
                  )}

                  {/* Content Blocks */}
                  <div className="mt-4">
                    <ContentRenderer blocks={contentBlocks} />
                  </div>
                </div>
              </div>

              {/* Sources Section */}
              <SourcesSection sources={sources} />

              {/* Share Buttons */}
              <ShareButtonsEnd title={post.title_bn} url={pageUrl} />

              {/* Related Articles */}
              <RelatedArticles currentSlug={post.slug} category={post.category || undefined} categoryName={post.category || undefined} />
            </article>

            {/* Desktop Sidebar - 3 columns */}
            <aside className="hidden lg:block lg:col-span-3">
              <div className="sticky top-24 space-y-4">
                <BlogArticleSidebar currentSlug={slug} />
              </div>
            </aside>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default BlogPostPage;
