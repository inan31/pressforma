import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface ProductVoice {
  id: string;
  product_id: string;
  url: string; // storage path inside product-voices bucket
  caption: string | null;
  mime_type: string | null;
  file_size: number | null;
  duration_seconds: number | null;
  sort_order: number;
  created_at: string;
}

export const useProductVoices = (productId: string | undefined) =>
  useQuery({
    queryKey: ["product-voices", productId],
    enabled: !!productId,
    staleTime: 0,
    refetchOnMount: "always",
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_voices")
        .select("*")
        .eq("product_id", productId!)
        .order("sort_order")
        .order("created_at");
      if (error) throw error;
      return (data || []) as ProductVoice[];
    },
  });
