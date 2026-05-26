import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface ProductCategory {
  id: string;
  name: string;
  name_bn: string;
  slug: string | null;
  icon: string | null;
  image_url: string | null;
  description: string | null;
  description_bn: string | null;
  header_color: string | null;
  sort_order: number | null;
  is_active: boolean | null;
  parent_category_id: string | null;
  product_count?: number;
}

export const useProductCategories = () => {
  return useQuery({
    queryKey: ["product-categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_categories")
        .select("*")
        .eq("is_active", true)
        .is("parent_category_id", null)
        .order("sort_order");
      if (error) throw error;
      return data as ProductCategory[];
    },
  });
};

export const useAllProductCategories = () => {
  return useQuery({
    queryKey: ["all-product-categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_categories")
        .select("*")
        .eq("is_active", true)
        .order("sort_order");
      if (error) throw error;
      return data as ProductCategory[];
    },
  });
};

export const useSubCategories = (parentId: string | undefined) => {
  return useQuery({
    queryKey: ["sub-categories", parentId],
    enabled: !!parentId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_categories")
        .select("*")
        .eq("is_active", true)
        .eq("parent_category_id", parentId!)
        .order("sort_order");
      if (error) throw error;
      return data as ProductCategory[];
    },
  });
};

export const useProductCategoryBySlug = (slug: string | undefined) => {
  return useQuery({
    queryKey: ["product-category", slug],
    enabled: !!slug,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_categories")
        .select("*")
        .eq("slug", slug)
        .single();
      if (error) throw error;
      return data as ProductCategory;
    },
  });
};
