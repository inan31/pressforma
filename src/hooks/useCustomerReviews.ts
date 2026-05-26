import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface CustomerReview {
  id: string;
  reviewer_name: string;
  reviewer_designation: string | null;
  review_text: string;
  rating: number | null;
  is_featured: boolean | null;
  sort_order: number | null;
  is_active: boolean | null;
  reviewer_image: string | null;
}

export const useCustomerReviews = () => {
  return useQuery({
    queryKey: ["customer-reviews"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("customer_reviews")
        .select("*")
        .eq("is_active", true)
        .order("sort_order");
      if (error) throw error;
      return data as CustomerReview[];
    },
  });
};
