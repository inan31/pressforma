import { useState, useRef } from "react";
import { Star, Quote, ChevronLeft, ChevronRight } from "lucide-react";
import { useCustomerReviews } from "@/hooks/useCustomerReviews";
import ImageLightbox from "@/components/ui/image-lightbox";

const CustomerReviewsSection = () => {
  const { data: reviews = [] } = useCustomerReviews();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  if (reviews.length === 0) return null;

  const reviewImages = reviews
    .filter((r) => r.reviewer_image)
    .map((r) => r.reviewer_image!);

  const scroll = (direction: "left" | "right") => {
    if (!scrollRef.current) return;
    const amount = 300;
    scrollRef.current.scrollBy({ left: direction === "left" ? -amount : amount, behavior: "smooth" });
  };

  const openLightbox = (imageUrl: string) => {
    const idx = reviewImages.indexOf(imageUrl);
    setLightboxIndex(idx >= 0 ? idx : 0);
    setLightboxOpen(true);
  };

  return (
    <section
      className="py-8 lg:py-12"
      style={{
        background: "linear-gradient(180deg, hsl(35 60% 97%) 0%, hsl(30 40% 95%) 100%)",
      }}
    >
      <div className="max-w-lg lg:max-w-[1400px] mx-auto px-4 lg:px-8">
        <h2 className="text-lg lg:text-2xl font-bold text-foreground text-center mb-6">
          আমাদের কাস্টমারদের মতামত
        </h2>

        {/* Mobile: Horizontal scroll */}
        <div className="relative lg:hidden">
          <div ref={scrollRef} className="flex gap-3 overflow-x-auto pb-3 scrollbar-hide snap-x snap-mandatory">
            {reviews.map((review) => (
              <ReviewCard key={review.id} review={review} onImageClick={openLightbox} />
            ))}
          </div>
          {reviews.length > 2 && (
            <>
              <button onClick={() => scroll("left")} className="absolute -left-1 top-1/2 -translate-y-1/2 w-7 h-7 bg-background border border-border rounded-full flex items-center justify-center shadow-sm z-10">
                <ChevronLeft size={14} />
              </button>
              <button onClick={() => scroll("right")} className="absolute -right-1 top-1/2 -translate-y-1/2 w-7 h-7 bg-background border border-border rounded-full flex items-center justify-center shadow-sm z-10">
                <ChevronRight size={14} />
              </button>
            </>
          )}
        </div>

        {/* Desktop: Grid */}
        <div className="hidden lg:grid grid-cols-3 gap-4">
          {reviews.map((review) => (
            <ReviewCard key={review.id} review={review} onImageClick={openLightbox} />
          ))}
        </div>
      </div>

      {reviewImages.length > 0 && (
        <ImageLightbox
          images={reviewImages}
          currentIndex={lightboxIndex}
          isOpen={lightboxOpen}
          onClose={() => setLightboxOpen(false)}
          onIndexChange={setLightboxIndex}
        />
      )}
    </section>
  );
};

interface ReviewCardProps {
  review: {
    id: string;
    reviewer_name: string;
    reviewer_designation: string | null;
    review_text: string;
    rating: number | null;
    reviewer_image: string | null;
  };
  onImageClick: (url: string) => void;
}

const ReviewCard = ({ review, onImageClick }: ReviewCardProps) => (
  <div className="bg-card border border-border rounded-xl p-4 shadow-md relative min-w-[260px] max-w-[320px] lg:min-w-0 lg:max-w-none snap-start flex flex-col">
    <Quote size={20} className="text-primary/10 absolute top-3 right-3" />
    <div className="flex items-center gap-1 mb-2">
      {Array.from({ length: review.rating || 5 }).map((_, i) => (
        <Star key={i} size={12} className="fill-accent text-accent" />
      ))}
    </div>
    <p className="text-sm text-foreground/80 mb-3 leading-relaxed line-clamp-4 flex-1">
      "{review.review_text}"
    </p>
    {review.reviewer_image && (
      <div
        className="mb-3 rounded-lg overflow-hidden border border-border cursor-pointer hover:opacity-90 transition-opacity"
        onClick={() => onImageClick(review.reviewer_image!)}
      >
        <img
          src={review.reviewer_image}
          alt={`${review.reviewer_name} এর রিভিউ`}
          className="w-full h-32 lg:h-40 object-cover"
          loading="lazy"
        />
      </div>
    )}
    <div>
      <p className="text-sm font-semibold text-foreground">{review.reviewer_name}</p>
      {review.reviewer_designation && (
        <p className="text-xs text-muted-foreground">{review.reviewer_designation}</p>
      )}
    </div>
  </div>
);

export default CustomerReviewsSection;
