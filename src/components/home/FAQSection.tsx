import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Play, ChevronLeft, ChevronRight } from "lucide-react";
import useEmblaCarousel from "embla-carousel-react";
import { useCallback, useEffect } from "react";

const extractYoutubeId = (url: string): string | null => {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|shorts\/))([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
};

const VideoSlide = ({ videoId, title }: { videoId: string; title: string }) => {
  const [playing, setPlaying] = useState(false);

  return (
    <div className="aspect-video rounded-xl overflow-hidden bg-muted border border-border shadow-sm">
      {playing ? (
        <iframe
          src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="w-full h-full"
        />
      ) : (
        <button
          onClick={() => setPlaying(true)}
          className="w-full h-full relative flex items-center justify-center bg-gradient-to-br from-primary/10 to-primary/5 hover:from-primary/15 hover:to-primary/10 transition-colors cursor-pointer group"
          aria-label={`${title} ভিডিও চালান`}
        >
          <img
            src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
            alt={title}
            className="absolute inset-0 w-full h-full object-cover"
            loading="lazy"
          />
          <div className="relative z-10 w-16 h-16 rounded-full bg-primary/90 flex items-center justify-center shadow-lg group-hover:bg-primary group-hover:scale-110 transition-all">
            <Play size={28} className="text-primary-foreground ml-1" fill="currentColor" />
          </div>
        </button>
      )}
    </div>
  );
};

const FAQSection = () => {
  const { data: faqs = [] } = useQuery({
    queryKey: ["faqs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("faqs")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const { data: videos = [] } = useQuery({
    queryKey: ["faq-videos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("faq_videos")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: false, align: "start" });
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setCanScrollPrev(emblaApi.canScrollPrev());
    setCanScrollNext(emblaApi.canScrollNext());
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
    return () => { emblaApi.off("select", onSelect); };
  }, [emblaApi, onSelect]);

  if (faqs.length === 0 && videos.length === 0) return null;

  const hasMultipleVideos = videos.length > 1;

  return (
    <section style={{ background: "linear-gradient(180deg, hsl(220 15% 96%) 0%, hsl(220 10% 94%) 100%)" }}>
      <div className="max-w-lg lg:max-w-[1400px] mx-auto px-4 py-8 lg:py-14 lg:px-8">
        <div className="text-center mb-6">
          <h2 className="text-lg lg:text-2xl font-bold text-foreground mb-1">
            কীভাবে অর্ডার করবেন? ও সচরাচর জিজ্ঞাসা
          </h2>
          <p className="text-muted-foreground text-sm">ভিডিও দেখুন এবং আপনার প্রশ্নের উত্তর পান</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-10 max-w-5xl mx-auto">
          {/* Video Section */}
          {videos.length > 0 && (
            <div className="w-full">
              {hasMultipleVideos ? (
                <div className="relative">
                  <div ref={emblaRef} className="overflow-hidden rounded-xl">
                    <div className="flex">
                      {videos.map((video) => {
                        const vid = extractYoutubeId(video.youtube_url);
                        if (!vid) return null;
                        return (
                          <div key={video.id} className="flex-[0_0_100%] min-w-0">
                            <VideoSlide videoId={vid} title={video.title} />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  {/* Nav buttons */}
                  {canScrollPrev && (
                    <button
                      onClick={() => emblaApi?.scrollPrev()}
                      className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-background/80 border border-border flex items-center justify-center shadow-sm hover:bg-background transition-colors"
                      aria-label="আগের ভিডিও"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                  )}
                  {canScrollNext && (
                    <button
                      onClick={() => emblaApi?.scrollNext()}
                      className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-background/80 border border-border flex items-center justify-center shadow-sm hover:bg-background transition-colors"
                      aria-label="পরের ভিডিও"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  )}
                  {/* Dots */}
                  <div className="flex justify-center gap-1.5 mt-2">
                    {videos.map((_, i) => (
                      <button
                        key={i}
                        onClick={() => emblaApi?.scrollTo(i)}
                        className={`w-2 h-2 rounded-full transition-all ${i === selectedIndex ? "bg-primary w-4" : "bg-muted-foreground/30"}`}
                        aria-label={`ভিডিও ${i + 1}`}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                (() => {
                  const vid = extractYoutubeId(videos[0].youtube_url);
                  return vid ? <VideoSlide videoId={vid} title={videos[0].title} /> : null;
                })()
              )}
              <p className="text-xs text-muted-foreground mt-2 text-center lg:text-left">
                <Play size={12} className="inline mr-1" />
                {videos.length > 1
                  ? `${videos.length}টি ভিডিও গাইড দেখুন`
                  : "অর্ডার করার সম্পূর্ণ গাইড দেখুন"}
              </p>
            </div>
          )}

          {/* FAQ Accordion */}
          <div>
            <Accordion type="single" collapsible className="space-y-2">
              {faqs.map((faq) => (
                <AccordionItem
                  key={faq.id}
                  value={faq.id}
                  className="bg-card border border-border/60 rounded-xl px-4 shadow-sm data-[state=open]:shadow-md data-[state=open]:border-primary/30 transition-all"
                >
                  <AccordionTrigger className="text-sm lg:text-base font-medium text-foreground hover:no-underline py-3 lg:py-4">
                    <span className="flex items-center gap-3 text-left">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                      {faq.question}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground text-sm leading-relaxed pb-4 pl-5">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FAQSection;
