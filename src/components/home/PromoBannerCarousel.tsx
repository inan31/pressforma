import { useNavigate } from "react-router-dom";
import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getIconByName } from "@/utils/iconMapping";
import { useIsMobile } from "@/hooks/use-mobile";

const PromoBannerCarousel = () => {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true, align: "start" });
  const [selectedIndex, setSelectedIndex] = useState(0);

  const { data: banners = [] } = useQuery({
    queryKey: ["promo-banners"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("promo_banners")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    return () => { emblaApi.off("select", onSelect); };
  }, [emblaApi, onSelect]);

  useEffect(() => {
    if (!emblaApi) return;
    const interval = setInterval(() => emblaApi.scrollNext(), 4000);
    return () => clearInterval(interval);
  }, [emblaApi]);

  if (banners.length === 0) return null;

  return (
    <section className="bg-background">
      <div className="max-w-lg lg:max-w-[1400px] mx-auto px-4 py-6 lg:py-10 lg:px-8">
        <div ref={emblaRef} className="overflow-hidden rounded-2xl">
          <div className="flex">
            {banners.map((banner) => {
              const hasImage = !!banner.image_url;
              const displayImage = isMobile && banner.mobile_image_url
                ? banner.mobile_image_url
                : banner.image_url;

              return (
                <div
                  key={banner.id}
                  className="flex-[0_0_100%] lg:flex-[0_0_50%] min-w-0 px-1.5 lg:px-2 cursor-pointer"
                  onClick={() => banner.link && navigate(banner.link)}
                >
                  {hasImage ? (
                    <div className="rounded-2xl overflow-hidden transition-transform hover:scale-[1.01] shadow-md min-h-[130px] lg:min-h-[160px]">
                      <img
                        src={displayImage!}
                        alt={banner.title}
                        className="w-full h-full min-h-[130px] lg:min-h-[160px] object-cover rounded-2xl"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                  ) : (
                    <div
                      className="rounded-2xl p-6 lg:p-8 flex items-center gap-5 text-white min-h-[130px] lg:min-h-[160px] transition-transform hover:scale-[1.01] shadow-md relative overflow-hidden"
                      style={{ background: banner.gradient || "hsl(var(--primary))" }}
                    >
                      {(() => {
                        const Icon = getIconByName(banner.icon_name || "Briefcase");
                        return (
                          <>
                            <div className="relative z-10 p-3 rounded-xl bg-white/15 backdrop-blur-sm shrink-0">
                              <Icon size={28} />
                            </div>
                            <div className="relative z-10">
                              <h3 className="font-bold text-lg lg:text-xl">{banner.title}</h3>
                              {banner.subtitle && (
                                <p className="text-white/80 text-xs lg:text-sm mt-1">{banner.subtitle}</p>
                              )}
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <div className="flex justify-center gap-1.5 mt-4">
          {banners.map((_, i) => (
            <button
              key={i}
              onClick={() => emblaApi?.scrollTo(i)}
              className={`h-1.5 rounded-full transition-all ${
                i === selectedIndex ? "w-6 bg-primary" : "w-1.5 bg-muted-foreground/30"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default PromoBannerCarousel;
