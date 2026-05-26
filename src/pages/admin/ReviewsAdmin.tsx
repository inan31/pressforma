import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Star, CheckCircle2, XCircle, Trash2, Calendar, Package, Tag } from "lucide-react";
import { toast } from "sonner";

const ReviewsAdmin = () => {
  const queryClient = useQueryClient();
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const { data: reviews = [], isLoading } = useQuery({
    queryKey: ["admin-reviews"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_reviews")
        .select("*, products(name_bn, name, product_categories(name_bn, name))")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const updateApproval = useMutation({
    mutationFn: async ({ id, is_approved }: { id: string; is_approved: boolean }) => {
      const { error } = await supabase
        .from("product_reviews")
        .update({ is_approved })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-reviews"] });
      toast.success("আপডেট হয়েছে");
    },
  });

  const deleteReview = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("product_reviews")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-reviews"] });
      toast.success("ডিলিট হয়েছে");
    },
  });

  const filtered = filterStatus === "all"
    ? reviews
    : filterStatus === "approved"
    ? reviews.filter((r: any) => r.is_approved)
    : reviews.filter((r: any) => !r.is_approved);

  const pendingCount = reviews.filter((r: any) => !r.is_approved).length;
  const approvedCount = reviews.filter((r: any) => r.is_approved).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">প্রোডাক্ট রিভিউ</h1>
          <p className="text-sm text-muted-foreground mt-1">
            মোট {reviews.length}টি | {pendingCount}টি পেন্ডিং
          </p>
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">সব ({reviews.length})</SelectItem>
            <SelectItem value="pending">পেন্ডিং ({pendingCount})</SelectItem>
            <SelectItem value="approved">অ্যাপ্রুভড ({approvedCount})</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="text-center py-10 text-muted-foreground">লোড হচ্ছে...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-10 text-muted-foreground">
          <Star className="w-12 h-12 mx-auto mb-3 opacity-20" />
          <p>কোনো রিভিউ নেই</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((review: any) => {
            const product = review.products as any;
            const category = product?.product_categories as any;

            return (
              <div key={review.id} className="bg-card border border-border rounded-xl p-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-bold text-foreground">{review.reviewer_name}</h3>
                      <div className="flex gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star key={s} size={12} className={s <= review.rating ? "text-amber-400 fill-amber-400" : "text-muted-foreground/20"} />
                        ))}
                      </div>
                      <Badge className={`text-[10px] ${review.is_approved ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>
                        {review.is_approved ? "অ্যাপ্রুভড" : "পেন্ডিং"}
                      </Badge>
                    </div>
                    {product && (
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="text-xs font-bold text-foreground flex items-center gap-1">
                          <Package size={11} className="text-primary" />
                          {product.name_bn || product.name}
                        </span>
                        {category && (
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                            <Tag size={9} className="mr-0.5" />
                            {category.name_bn || category.name}
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {!review.is_approved ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-green-600 hover:text-green-700 hover:bg-green-50"
                        onClick={() => updateApproval.mutate({ id: review.id, is_approved: true })}
                        title="অ্যাপ্রুভ"
                      >
                        <CheckCircle2 size={15} />
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                        onClick={() => updateApproval.mutate({ id: review.id, is_approved: false })}
                        title="আনঅ্যাপ্রুভ"
                      >
                        <XCircle size={15} />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:text-destructive"
                      onClick={() => {
                        if (confirm("ডিলিট করতে চান?")) deleteReview.mutate(review.id);
                      }}
                    >
                      <Trash2 size={13} />
                    </Button>
                  </div>
                </div>

                <p className="text-xs text-foreground/80 whitespace-pre-line">{review.review_text}</p>

                {review.review_images && (review.review_images as string[]).length > 0 && (
                  <div className="flex gap-1.5 flex-wrap">
                    {(review.review_images as string[]).map((img: string, idx: number) => (
                      <a key={idx} href={img} target="_blank" rel="noopener noreferrer">
                        <img
                          src={img}
                          alt={`রিভিউ ছবি ${idx + 1}`}
                          className="w-14 h-14 object-cover rounded-lg border border-border hover:opacity-80 transition-opacity"
                        />
                      </a>
                    ))}
                  </div>
                )}

                <div className="flex gap-3 text-[10px] text-muted-foreground">
                  {review.reviewer_email && <span>{review.reviewer_email}</span>}
                  <span className="flex items-center gap-1">
                    <Calendar size={10} />
                    {new Date(review.created_at).toLocaleDateString("bn-BD")}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ReviewsAdmin;
