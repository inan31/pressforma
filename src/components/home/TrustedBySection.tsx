import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { normalizeUrl } from "@/utils/imageUtils";

const TrustedBySection = () => {
  const { data: logos = [] } = useQuery({
    queryKey: ["client-logos"],
    staleTime: 1000 * 60 * 10,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("client_logos")
        .select("*")
        .eq("is_active", true)
        .order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: true,
    align: "start",
    slidesToScroll: 1,
  });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [scrollSnaps, setScrollSnaps] = useState<number[]>([]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    setScrollSnaps(emblaApi.scrollSnapList());
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", () => {
      setScrollSnaps(emblaApi.scrollSnapList());
      onSelect();
    });
    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, onSelect]);

  useEffect(() => {
    if (!emblaApi) return;
    const interval = setInterval(() => emblaApi.scrollNext(), 3000);
    return () => clearInterval(interval);
  }, [emblaApi]);

  if (logos.length === 0) return null;

  const LogoWrapper = ({ logo, children }: { logo: any; children: React.ReactNode }) => {
    if (logo.website_url) {
      return (
        <a
          href={normalizeUrl(logo.website_url) || '#'}
          target="_blank"
          rel="noopener noreferrer"
          className="block"
          title={logo.name}
        >
          {children}
        </a>
      );
    }
    return <div title={logo.name}>{children}</div>;
  };

  return (
    <section className="py-10 lg:py-16" style={{ backgroundColor: 'hsl(210, 30%, 88%)' }}>
      <div className="max-w-lg lg:max-w-[1400px] mx-auto px-4 lg:px-8">
        {/* Header */}
        <div className="text-center mb-7 lg:mb-10">
          <h2 className="text-2xl lg:text-3xl font-bold text-foreground mb-2">
            যারা আমাদের সেবা নিয়েছে
          </h2>
          <p className="text-sm lg:text-base text-muted-foreground max-w-xl mx-auto leading-relaxed">
            আমাদের সম্মানিত কাস্টমারদের একটি তালিকা যারা নিয়মিত আমাদের প্রিন্টিং সেবা গ্রহণ করছে বা করেছিল
          </p>
        </div>

        {/* Logo Carousel */}
        <div ref={emblaRef} className="overflow-hidden">
          <div className="flex">
            {logos.map((logo) => (
              <div
                key={logo.id}
                className="flex-[0_0_33.333%] lg:flex-[0_0_16.666%] min-w-0 px-1.5 lg:px-2.5"
              >
                <LogoWrapper logo={logo}>
                  <div className="bg-white rounded-xl border border-gray-200 p-3 lg:p-4 flex items-center justify-center aspect-square hover:shadow-lg hover:border-primary/30 transition-all duration-300">
                    <img
                      src={logo.logo_url}
                      alt={logo.name}
                      className="max-h-[60px] lg:max-h-[80px] max-w-[90%] object-contain"
                      loading="lazy"
                    />
                  </div>
                </LogoWrapper>
              </div>
            ))}
          </div>
        </div>

        {/* Dots */}
        {scrollSnaps.length > 0 && (
          <div className="flex justify-center gap-2 mt-5">
            {scrollSnaps.map((_, i) => (
              <button
                key={i}
                onClick={() => emblaApi?.scrollTo(i)}
                className={`h-1.5 rounded-sm transition-all ${
                  i === selectedIndex ? "w-8 bg-gray-800" : "w-5 bg-gray-400"
                }`}
              />
            ))}
          </div>
        )}

        {/* CTA Link */}
        <div className="text-center mt-6">
          <Link
            to="/our-customers"
            className="inline-flex items-center gap-1.5 text-sm lg:text-base font-semibold text-primary hover:underline"
          >
            সব কাস্টমার দেখুন <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default TrustedBySection;
