import { useState, useMemo } from "react";
import { checkRateLimit, recordSubmission } from "@/utils/rateLimit";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Star, ImagePlus, X, User } from "lucide-react";
import { toast } from "sonner";
import ImageLightbox from "@/components/ui/image-lightbox";

interface ProductReviewsTabProps {
  productId: string;
  productName: string;
  compact?: boolean;
}

const ProductReviewsTab = ({ productId, productName, compact = false }: ProductReviewsTabProps) => {
  const queryClient = useQueryClient();
  const [hoverRating, setHoverRating] = useState(0);
  const [selectedRating, setSelectedRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [reviewerName, setReviewerName] = useState("");
  const [reviewerEmail, setReviewerEmail] = useState("");
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxImages, setLightboxImages] = useState<string[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const { data: reviews = [], isLoading } = useQuery({
    queryKey: ["product-reviews", productId],
    queryFn: async () => {
      const { data, error } = await supabase
        .rpc("get_approved_reviews", { p_product_id: productId });
      if (error) throw error;
      return data || [];
    },
  });

  // Rating summary calculations
  const ratingSummary = useMemo(() => {
    const total = reviews.length;
    const sum = reviews.reduce((acc: number, r: any) => acc + (r.rating || 0), 0);
    const average = total > 0 ? sum / total : 0;
    const breakdown: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach((r: any) => {
      const rating = r.rating || 0;
      if (rating >= 1 && rating <= 5) breakdown[rating]++;
    });
    return { average, total, breakdown };
  }, [reviews]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const remaining = 5 - selectedImages.length;
    const newFiles = files.slice(0, remaining);
    if (files.length > remaining) {
      toast.error(`সর্বোচ্চ ৫টি ছবি যোগ করা যায়`);
    }
    const newPreviews = newFiles.map((f) => URL.createObjectURL(f));
    setSelectedImages((prev) => [...prev, ...newFiles]);
    setImagePreviews((prev) => [...prev, ...newPreviews]);
    e.target.value = "";
  };

  const removeImage = (index: number) => {
    URL.revokeObjectURL(imagePreviews[index]);
    setSelectedImages((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const uploadImages = async (): Promise<string[]> => {
    const urls: string[] = [];
    for (const file of selectedImages) {
      const ext = file.name.split(".").pop();
      const path = `${productId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from("review-images").upload(path, file);
      if (error) throw error;
      const { data: urlData } = supabase.storage.from("review-images").getPublicUrl(path);
      urls.push(urlData.publicUrl);
    }
    return urls;
  };

  const submitReview = useMutation({
    mutationFn: async () => {
      let imageUrls: string[] = [];
      if (selectedImages.length > 0) {
        imageUrls = await uploadImages();
      }
      const { error } = await supabase.from("product_reviews").insert({
        product_id: productId,
        reviewer_name: reviewerName,
        reviewer_email: reviewerEmail || null,
        rating: selectedRating || 5,
        review_text: reviewText,
        review_images: imageUrls.length > 0 ? imageUrls : null,
      } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      recordSubmission("review");
      toast.success("আপনার মূল্যবান রিভিউ সাবমিট করা হয়েছে !");
      setReviewText("");
      setReviewerName("");
      setReviewerEmail("");
      setSelectedRating(0);
      imagePreviews.forEach((p) => URL.revokeObjectURL(p));
      setSelectedImages([]);
      setImagePreviews([]);
      queryClient.invalidateQueries({ queryKey: ["product-reviews", productId] });
    },
    onError: () => {
      toast.error("সমস্যা হয়েছে, আবার চেষ্টা করুন");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const remaining = checkRateLimit("review", 45);
    if (remaining > 0) {
      toast.error(`অনুগ্রহ করে ${remaining} সেকেন্ড অপেক্ষা করুন`);
      return;
    }
    const name = reviewerName.trim();
    const text = reviewText.trim();
    const email = reviewerEmail.trim();
    
    if (!name || name.length < 2 || name.length > 100) {
      toast.error("নাম ২-১০০ অক্ষরের মধ্যে হতে হবে");
      return;
    }
    if (!text || text.length < 5 || text.length > 2000) {
      toast.error("রিভিউ ৫-২০০০ অক্ষরের মধ্যে হতে হবে");
      return;
    }
    if (selectedRating < 1 || selectedRating > 5) {
      toast.error("রেটিং ১-৫ এর মধ্যে দিন");
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("সঠিক ইমেইল দিন");
      return;
    }
    submitReview.mutate();
  };

  const openLightbox = (images: string[], index: number) => {
    setLightboxImages(images);
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  const starSize = compact ? 18 : 28;
  const textSize = compact ? "text-xs" : "text-sm";

  return (
    <div className="space-y-3">
      {/* Rating Summary Section */}
      <div className="bg-card border-2 border-gray-400 dark:border-zinc-500 rounded-xl p-4">
          <div className="flex gap-6 items-start">
            {/* Left: Average rating */}
            <div className="flex flex-col items-center min-w-[80px]">
              <span className="text-4xl font-bold text-foreground">{ratingSummary.average.toFixed(1)}</span>
              <span className="text-sm text-muted-foreground">/5</span>
              <div className="flex gap-0.5 mt-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    size={16}
                    className={s <= Math.round(ratingSummary.average) ? "text-amber-400 fill-amber-400" : "text-muted-foreground/20"}
                  />
                ))}
              </div>
              <span className="text-xs text-muted-foreground mt-1">{ratingSummary.total}টি রেটিং</span>
            </div>

            {/* Right: Star breakdown bars */}
            <div className="flex-1 space-y-1.5">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = ratingSummary.breakdown[star];
                const percentage = ratingSummary.total > 0 ? (count / ratingSummary.total) * 100 : 0;
                return (
                  <div key={star} className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground w-4 text-right">{star}</span>
                    <Star size={12} className="text-amber-400 fill-amber-400 shrink-0" />
                    <div className="flex-1 h-2.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <span className="text-xs text-muted-foreground w-6 text-right">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
      </div>

      {/* Existing approved reviews */}
      {reviews.length > 0 ? (
        <div className="space-y-2">
          {reviews.map((review: any) => {
            const initials = (review.reviewer_name || "?").charAt(0).toUpperCase();
            return (
              <div key={review.id} className="bg-card border-2 border-gray-400 dark:border-zinc-500 rounded-xl p-3 flex gap-3">
                {/* Avatar */}
                <Avatar className="w-10 h-10 shrink-0 mt-0.5">
                  <AvatarFallback className="bg-gray-200 text-gray-500">
                    <User className="w-5 h-5" />
                  </AvatarFallback>
                </Avatar>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex gap-0.5 mb-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} size={compact ? 14 : 16} className={s <= review.rating ? "text-amber-400 fill-amber-400" : "text-muted-foreground/20"} />
                    ))}
                  </div>
                  <p className={`${compact ? "text-[11px]" : "text-sm"} font-bold text-foreground mb-0.5`}>{review.reviewer_name}</p>
                  <p className={`${compact ? "text-[11px]" : "text-sm"} text-foreground/80 leading-relaxed`}>{review.review_text}</p>
                  {/* Review images thumbnails */}
                  {review.review_images && (review.review_images as string[]).length > 0 && (
                    <div className="flex gap-1.5 mt-2 flex-wrap">
                      {(review.review_images as string[]).map((img: string, idx: number) => (
                        <img
                          key={idx}
                          src={img}
                          alt={`রিভিউ ছবি ${idx + 1}`}
                          className="w-12 h-12 object-cover rounded-lg border border-border cursor-pointer hover:opacity-80 transition-opacity"
                          onClick={() => openLightbox(review.review_images as string[], idx)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-muted/30 border border-border rounded-xl p-4 text-center">
          <Star className={`${compact ? "w-8 h-8" : "w-10 h-10"} text-muted-foreground/20 mx-auto mb-1`} />
          <p className={`${textSize} text-muted-foreground font-medium`}>এখনো কোনো রিভিউ দেওয়া হয়নি</p>
        </div>
      )}

      {/* Submit review form */}
      <div className="bg-card border-2 border-gray-400 dark:border-zinc-500 rounded-xl overflow-hidden">
        <div className={`${compact ? "px-3 py-2.5" : "px-5 py-3.5"} border-b-2 border-gray-400 dark:border-zinc-500`}>
          <h3 className={`${compact ? "text-xs" : "text-base"} font-bold text-foreground`}>রিভিউ দিন</h3>
        </div>
        <form onSubmit={handleSubmit} className={`${compact ? "p-3 space-y-2.5" : "p-5 space-y-4"}`}>
          <div>
            <Label className={`${compact ? "text-[10px]" : "text-sm"} font-semibold mb-1 block`}>আপনার রেটিং *</Label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  size={starSize}
                  className={`cursor-pointer transition-all hover:scale-110 ${
                    star <= (hoverRating || selectedRating) ? "text-amber-400 fill-amber-400" : "text-muted-foreground/25"
                  }`}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setSelectedRating(star)}
                />
              ))}
            </div>
          </div>
          <div>
            <Label className={`${compact ? "text-[10px]" : "text-sm"} font-semibold mb-1 block`}>আপনার রিভিউ *</Label>
            <Textarea
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="আপনার রিভিউ লিখুন..."
              rows={compact ? 3 : 4}
              className={`resize-none rounded-lg ${compact ? "text-xs" : ""}`}
              required
            />
          </div>

          {/* Image upload */}
          <div>
            <Label className={`${compact ? "text-[10px]" : "text-sm"} font-semibold mb-1 block`}>ছবি যোগ করুন (সর্বোচ্চ ৫টি)</Label>
            <div className="flex items-center gap-2 flex-wrap">
              {imagePreviews.map((preview, idx) => (
                <div key={idx} className="relative group">
                  <img src={preview} alt="" className="w-14 h-14 object-cover rounded-lg border border-border" />
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X size={10} />
                  </button>
                </div>
              ))}
              {selectedImages.length < 5 && (
                <label className="w-14 h-14 border-2 border-dashed border-border rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-primary/50 transition-colors">
                  <ImagePlus size={16} className="text-muted-foreground" />
                  <input type="file" accept="image/*" multiple className="hidden" onChange={handleImageSelect} />
                </label>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className={`${compact ? "text-[10px]" : "text-sm"} font-semibold mb-1 block`}>নাম *</Label>
              <Input
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder="আপনার নাম"
                className={`rounded-lg ${compact ? "h-8 text-xs" : ""}`}
                required
              />
            </div>
            <div>
              <Label className={`${compact ? "text-[10px]" : "text-sm"} font-semibold mb-1 block`}>ইমেইল</Label>
              <Input
                value={reviewerEmail}
                onChange={(e) => setReviewerEmail(e.target.value)}
                type="email"
                placeholder="ইমেইল"
                className={`rounded-lg ${compact ? "h-8 text-xs" : ""}`}
              />
            </div>
          </div>
          <Button
            type="submit"
            disabled={submitReview.isPending}
            className={`${compact ? "h-8 text-xs" : "h-11 px-8 text-sm"} font-bold rounded-lg bg-primary text-primary-foreground`}
          >
            {submitReview.isPending ? "পাঠানো হচ্ছে..." : "সাবমিট রিভিউ"}
          </Button>
        </form>
      </div>

      <ImageLightbox
        images={lightboxImages}
        currentIndex={lightboxIndex}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        onIndexChange={setLightboxIndex}
      />
    </div>
  );
};

export default ProductReviewsTab;
