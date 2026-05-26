import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { ProductCategory } from "@/hooks/useProductCategories";

/**
 * Shared default sorting: featured first → parent category sort_order → product sort_order.
 * Used by both Homepage and SearchPage to guarantee identical product order.
 */
export const sortProductsDefault = (
  products: Product[],
  allCategories: ProductCategory[]
): Product[] => {
  if (!products.length) return [];

  const getCategorySortOrders = (categoryId: string | null) => {
    if (!categoryId || allCategories.length === 0) return { parent: 9999, sub: 9999 };
    const cat = allCategories.find(c => c.id === categoryId);
    if (!cat) return { parent: 9999, sub: 9999 };
    if (cat.parent_category_id) {
      const parent = allCategories.find(c => c.id === cat.parent_category_id);
      return {
        parent: parent?.sort_order ?? 9999,
        sub: cat.sort_order ?? 9999
      };
    }
    return { parent: cat.sort_order ?? 9999, sub: 0 };
  };

  return [...products].sort((a, b) => {
    const aFeat = a.is_featured ? 1 : 0;
    const bFeat = b.is_featured ? 1 : 0;
    if (aFeat !== bFeat) return bFeat - aFeat;

    const sortA = getCategorySortOrders(a.category_id);
    const sortB = getCategorySortOrders(b.category_id);
    if (sortA.parent !== sortB.parent) return sortA.parent - sortB.parent;

    if (sortA.sub !== sortB.sub) return sortA.sub - sortB.sub;

    return (a.sort_order || 0) - (b.sort_order || 0);
  });
};

export interface Product {
  id: string;
  category_id: string | null;
  name: string;
  name_bn: string;
  slug: string | null;
  description: string | null;
  description_bn: string | null;
  short_description: string | null;
  short_description_bn: string | null;
  price_range_min: number | null;
  price_range_max: number | null;
  price_text: string | null;
  price_unit_text: string | null;
  original_price_text: string | null;
  discount_percentage: number | null;
  is_new: boolean | null;
  unit: string | null;
  is_featured: boolean | null;
  is_featured_slide: boolean | null;
  is_popular: boolean | null;
  is_active: boolean | null;
  sort_order: number | null;
  whatsapp_message_template: string | null;
  meta_title: string | null;
  meta_description: string | null;
  meta_keywords: string | null;
  og_image: string | null;
  moq: string | null;
  moq_bn: string | null;
  tags: string | null;
  tags_bn: string | null;
  delivery_info: string | null;
  delivery_info_bn: string | null;
  sku: string | null;
  product_images?: ProductImage[];
  product_specifications?: ProductSpec[];
  product_sections?: ProductSection[];
  product_options?: ProductOption[];
  product_features?: ProductFeature[];
  category?: { name: string; name_bn: string; slug: string | null; parent_category_id?: string | null; parent?: { name: string; name_bn: string; slug: string | null } | null } | null;
}

export interface ProductImage {
  id: string;
  product_id: string | null;
  image_url: string;
  alt_text: string | null;
  sort_order: number | null;
  is_primary: boolean | null;
}

export interface ProductSpec {
  id: string;
  spec_name: string;
  spec_name_bn: string | null;
  spec_value: string;
  spec_value_bn: string | null;
  sort_order: number | null;
}

export interface ProductSection {
  id: string;
  section_type: string;
  blocks: any;
  sort_order: number | null;
}

export interface ProductOption {
  id: string;
  product_id: string | null;
  option_group: string;
  option_group_en: string | null;
  option_value: string;
  option_value_bn: string | null;
  sort_order: number | null;
}

export interface ProductFeature {
  id: string;
  product_id: string | null;
  feature_text: string;
  feature_text_bn: string | null;
  sort_order: number | null;
}

export const useProducts = (categorySlug?: string) => {
  return useQuery({
    queryKey: ["products", categorySlug],
    queryFn: async () => {
      let query = supabase
        .from("products")
        .select("*, product_images(*), product_specifications(*), product_categories!products_category_id_fkey(name, name_bn, slug, parent_category_id)")
        .eq("is_active", true)
        .order("sort_order");

      if (categorySlug) {
        const { data: cat } = await supabase
          .from("product_categories")
          .select("id, parent_category_id")
          .eq("slug", categorySlug)
          .single();

        if (cat) {
          if (!cat.parent_category_id) {
            const { data: subCats } = await supabase
              .from("product_categories")
              .select("id")
              .eq("parent_category_id", cat.id)
              .eq("is_active", true);

            const allIds = [cat.id, ...(subCats || []).map((s) => s.id)];
            query = query.in("category_id", allIds);
          } else {
            query = query.eq("category_id", cat.id);
          }
        }
      }

      const { data, error } = await query;
      if (error) throw error;

      // Fetch parent categories separately
      const products = data || [];
      const parentIds = [...new Set(
        products
          .map((p: any) => p.product_categories?.parent_category_id)
          .filter(Boolean)
      )] as string[];

      let parentMap: Record<string, { name: string; name_bn: string; slug: string | null }> = {};
      if (parentIds.length > 0) {
        const { data: parents } = await supabase
          .from("product_categories")
          .select("id, name, name_bn, slug")
          .in("id", parentIds);
        if (parents) {
          for (const p of parents) {
            parentMap[p.id] = { name: p.name, name_bn: p.name_bn, slug: p.slug };
          }
        }
      }

      return products.map((p: any) => {
        const cat = p.product_categories;
        return {
          ...p,
          category: cat ? {
            ...cat,
            parent: cat.parent_category_id ? (parentMap[cat.parent_category_id] || null) : null,
          } : null,
        };
      }) as Product[];
    },
  });
};

export const useFeaturedProducts = () => {
  return useQuery({
    queryKey: ["featured-products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*, product_images(*)")
        .eq("is_active", true)
        .eq("is_featured_slide", true)
        .order("sort_order")
        .limit(12);
      if (error) throw error;
      return data as Product[];
    },
  });
};

export const useProductBySlug = (slug: string | undefined) => {
  return useQuery({
    queryKey: ["product", slug],
    enabled: !!slug,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*, product_images(*), product_specifications(*), product_sections(*), product_options(*), product_features(*), product_categories!products_category_id_fkey(name, name_bn, slug, parent_category_id)")
        .eq("slug", slug)
        .single();
      if (error) throw error;
      const cat = (data as any).product_categories;
      
      let parent = null;
      if (cat?.parent_category_id) {
        const { data: parentCat } = await supabase
          .from("product_categories")
          .select("name, name_bn, slug")
          .eq("id", cat.parent_category_id)
          .single();
        parent = parentCat || null;
      }

      return {
        ...data,
        category: cat ? { ...cat, parent } : null,
      } as Product;
    },
  });
};

export const useRelatedProducts = (
  categoryId: string | null,
  excludeProductId: string,
  parentCategoryId?: string | null
) => {
  return useQuery({
    queryKey: ["related-products", categoryId, excludeProductId, parentCategoryId],
    enabled: !!categoryId,
    queryFn: async () => {
      const LIMIT = 4;

      // Step 1: Fetch from same sub-category
      const { data: subData, error: subError } = await supabase
        .from("products")
        .select("*, product_images(*), product_categories!products_category_id_fkey(name, name_bn, slug, parent_category_id)")
        .eq("is_active", true)
        .eq("category_id", categoryId!)
        .neq("id", excludeProductId)
        .order("sort_order")
        .limit(LIMIT);
      if (subError) throw subError;

      let products = subData || [];

      // Step 2: If fewer than 4 and we have a parent category, fill from sibling sub-categories
      if (products.length < LIMIT && parentCategoryId) {
        const excludeIds = [excludeProductId, ...products.map((p: any) => p.id)];
        // Get all sub-categories under this parent
        const { data: siblingCats } = await supabase
          .from("product_categories")
          .select("id")
          .eq("parent_category_id", parentCategoryId)
          .eq("is_active", true);

        if (siblingCats && siblingCats.length > 0) {
          const siblingCatIds = siblingCats.map((c) => c.id).filter((id) => id !== categoryId);
          if (siblingCatIds.length > 0) {
            const remaining = LIMIT - products.length;
            const { data: parentData } = await supabase
              .from("products")
              .select("*, product_images(*), product_categories!products_category_id_fkey(name, name_bn, slug, parent_category_id)")
              .eq("is_active", true)
              .in("category_id", siblingCatIds)
              .not("id", "in", `(${excludeIds.join(",")})`)
              .order("sort_order")
              .limit(remaining);
            if (parentData) {
              products = [...products, ...parentData];
            }
          }
        }
      }

      // Map parent categories
      const parentIds = [...new Set(
        products.map((p: any) => p.product_categories?.parent_category_id).filter(Boolean)
      )] as string[];

      let parentMap: Record<string, { name: string; name_bn: string; slug: string | null }> = {};
      if (parentIds.length > 0) {
        const { data: parents } = await supabase
          .from("product_categories")
          .select("id, name, name_bn, slug")
          .in("id", parentIds);
        if (parents) {
          for (const p of parents) {
            parentMap[p.id] = { name: p.name, name_bn: p.name_bn, slug: p.slug };
          }
        }
      }

      return products.map((p: any) => {
        const cat = p.product_categories;
        return {
          ...p,
          category: cat ? {
            ...cat,
            parent: cat.parent_category_id ? (parentMap[cat.parent_category_id] || null) : null,
          } : null,
        };
      }) as Product[];
    },
  });
};
