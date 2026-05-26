import AppLayout from "@/components/app/AppLayout";
import { Helmet } from "react-helmet-async";
import { usePageSeo } from "@/hooks/usePageSeo";
import { usePrerenderReady } from "@/hooks/usePrerenderReady";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Users, ArrowRight } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons/SocialIcons";
import { normalizeUrl } from "@/utils/imageUtils";

const OurCustomersPage = () => {
  const { data: seoData, isLoading: seoLoading } = usePageSeo("our-customers");
  usePrerenderReady(seoLoading);

  const { data: logos = [] } = useQuery({
    queryKey: ["client-logos"],
    staleTime: 1000 * 60 * 10,
    queryFn: async () => {
      const { data, error } = await supabase.
      from("client_logos").
      select("*").
      eq("is_active", true).
      order("sort_order");
      if (error) throw error;
      return data;
    }
  });

  return (
    <AppLayout>
      <Helmet>
        <title>{seoData?.meta_title || "আমাদের কাস্টমার | Sun Printing & Packaging"}</title>
        <meta name="description" content={seoData?.meta_description || "আমাদের বিশ্বস্ত কাস্টমারদের তালিকা দেখুন।"} />
        {seoData?.meta_keywords && <meta name="keywords" content={seoData.meta_keywords} />}
        <meta property="og:title" content={seoData?.og_title || "আমাদের কাস্টমার | Sun Printing & Packaging"} />
        <meta property="og:description" content={seoData?.og_description || "আমাদের বিশ্বস্ত কাস্টমারদের তালিকা।"} />
        <meta property="og:url" content="https://printingsun.com/our-customers" />
        <meta property="og:type" content="website" />
        {seoData?.og_image && <meta property="og:image" content={seoData.og_image} />}
        <link rel="canonical" href={seoData?.canonical_url || "https://printingsun.com/our-customers"} />
      </Helmet>

      <div className="min-h-screen bg-background">
        {/* Hero Banner with Background Image */}
        <div
          className="relative bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: "url('/images/customers-hero-banner.jpg')" }}>
          
          <div className="absolute inset-0 bg-black/60" />
          <div className="relative z-10 py-16 lg:py-28 text-center">
            <div className="max-w-lg lg:max-w-[1400px] mx-auto px-4 lg:px-8">
              <h1 className="text-3xl lg:text-5xl font-bold text-white mb-4">
                আমাদের বিশ্বস্ত কাস্টমার
              </h1>
              <p className="text-white/80 text-sm lg:text-lg max-w-2xl mx-auto">
                Sun Printing & Packaging দেশের বিভিন্ন প্রতিষ্ঠানের বিশ্বস্ত প্রিন্টিং পার্টনার।
                আমরা গর্বিত যে এত প্রতিষ্ঠান আমাদের উপর আস্থা রেখে তাদের প্রিন্টিং ও প্যাকেজিং সলিউশন নিচ্ছে।
              </p>
            </div>
          </div>
        </div>

        {/* Logo Grid */}
        {logos.length > 0 &&
        <section className="py-10 lg:py-16">
            <div className="max-w-lg lg:max-w-[1200px] mx-auto px-4 lg:px-8">
              <h2 className="text-xl lg:text-3xl font-bold text-foreground mb-3 text-center">
                যারা আমাদের সেবা নিয়েছে  
              </h2>
              <p className="text-sm lg:text-base text-muted-foreground text-center mb-8 max-w-xl mx-auto">
                আমাদের সম্মানিত কাস্টমারদের একটি তালিকা যারা নিয়মিত আমাদের প্রিন্টিং সেবা গ্রহণ করছে বা করেছিল
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
                {logos.map((logo: any) => {
                const CardTag = logo.website_url ? "a" : "div";
                const linkProps = logo.website_url ?
                { href: normalizeUrl(logo.website_url) || '#', target: "_blank" as const, rel: "noopener noreferrer" } :
                {};
                return (
                  <CardTag
                    key={logo.id}
                    {...linkProps}
                    className="bg-card border-2 border-border rounded-xl p-6 lg:p-8 flex flex-col items-center gap-3 hover:shadow-lg hover:border-primary/30 transition-all duration-300">
                    
                    <div className="flex-1 flex items-center justify-center w-full min-h-[120px] lg:min-h-[160px]">
                      <img
                        src={logo.logo_url}
                        alt={logo.name}
                        className="max-h-[120px] lg:max-h-[160px] max-w-[85%] object-contain"
                        loading="lazy" />
                      
                    </div>
                    <span className="text-xs lg:text-sm text-foreground font-semibold text-center line-clamp-2 leading-tight">
                      {logo.name}
                    </span>
                    {logo.description &&
                    <>
                        <div className="w-full border-t border-border" />
                        <p className="text-[11px] lg:text-xs text-muted-foreground text-center leading-relaxed">
                          {logo.description}
                        </p>
                      </>
                    }
                  </CardTag>);

              })}
              </div>
            </div>
          </section>
        }

        {/* Empty State */}
        {logos.length === 0 &&
        <div className="py-24 text-center">
            <Users className="w-14 h-14 text-muted-foreground/30 mx-auto mb-4" />
            <p className="text-muted-foreground text-lg">শীঘ্রই আমাদের কাস্টমারদের তথ্য যোগ করা হবে।</p>
          </div>
        }

        {/* CTA */}
        <section className="py-10 lg:py-14 bg-muted/50">
          <div className="max-w-lg lg:max-w-xl mx-auto px-4 text-center">
            <h3 className="text-xl lg:text-2xl font-bold text-foreground mb-3">
              আপনিও আমাদের কাস্টমার হতে চান?
            </h3>
            <p className="text-sm text-muted-foreground mb-5">
              WhatsApp এ মেসেজ করুন এবং আপনার প্রিন্টিং অর্ডার দিন
            </p>
            <a
              href={"https://wa.me/8801349241386?text=" + encodeURIComponent("আসসালামু আলাইকুম, Sun Printing & Packaging-এ স্বাগতম।\nআমি একটি প্রিন্টিং সার্ভিস সম্পর্কে জানতে চাই —\n\n► প্রোডাক্ট/সার্ভিস: \n► পরিমাণ (Quantity): \n► ডেলিভারি এলাকা: \n\nঅনুগ্রহ করে বিস্তারিত জানাবেন।")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#25D366] text-white px-6 py-3 rounded-xl font-semibold hover:bg-[#1da851] transition-colors">
              
              <WhatsAppIcon size={20} />
              WhatsApp এ অর্ডার করুন
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </section>
      </div>
    </AppLayout>);

};

export default OurCustomersPage;