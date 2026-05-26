import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { ProductCategory } from "@/hooks/useProductCategories";

export const sortProductsDefault = (products: Product[], allCategories: ProductCategory[]): Product[] => {
  if (!products.length) return [];
  const getOrder = (categoryId: string | null) => {
    if (!categoryId) return { parent: 9999, sub: 9999 };
    const cat = allCategories.find((c) => c.id === categoryId);
    if (!cat) return { parent: 9999, sub: 9999 };
    if (cat.parent_category_id) {
      const parent = allCategories.find((c) => c.id === cat.parent_category_id);
      return { parent: parent?.sort_order ?? 9999, sub: cat.sort_order ?? 9999 };
    }
    return { parent: cat.sort_order ?? 9999, sub: 0 };
  };
  return [...products].sort((a, b) => {
    const fa = a.is_featured ? 1 : 0;
    const fb = b.is_featured ? 1 : 0;
    if (fa !== fb) return fb - fa;
    const sa = getOrder(a.category_id);
    const sb = getOrder(b.category_id);
    if (sa.parent !== sb.parent) return sa.parent - sb.parent;
    if (sa.sub !== sb.sub) return sa.sub - sb.sub;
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
  is_active: boolean | null;
  sort_order: number | null;
  moq: string | null;
  moq_bn: string | null;
  tags: string | null;
  tags_bn: string | null;
  delivery_info: string | null;
  delivery_info_bn: string | null;
  sku: string | null;
  my_price_min: number | null;
  my_price_max: number | null;
  my_price_unit: string | null;
  product_images?: ProductImage[];
  product_specifications?: ProductSpec[];
  product_sections?: ProductSection[];
  product_options?: ProductOption[];
  product_features?: ProductFeature[];
  category?: { name: string; name_bn: string; slug: string | null; parent_category_id?: string | null; parent?: { name: string; name_bn: string; slug: string | null } | null } | null;
}

export interface ProductImage { id: string; product_id: string | null; image_url: string; alt_text: string | null; sort_order: number | null; is_primary: boolean | null; }
export interface ProductSpec { id: string; spec_name: string; spec_name_bn: string | null; spec_value: string; spec_value_bn: string | null; sort_order: number | null; }
export interface ProductSection { id: string; section_type: string; blocks: any; sort_order: number | null; }
export interface ProductOption { id: string; product_id: string | null; option_group: string; option_group_en: string | null; option_value: string; option_value_bn: string | null; sort_order: number | null; }
export interface ProductFeature { id: string; product_id: string | null; feature_text: string; feature_text_bn: string | null; sort_order: number | null; }

export const useProducts = (categorySlug?: string) => {
  return useQuery({
    queryKey: ["products", categorySlug],
    queryFn: async () => {
      let query = supabase
        .from("products")
        .select("*, product_images(*), product_specifications(*), product_categories!products_category_id_fkey(name, name_bn, slug, parent_category_id)")
        .eq("is_active", true)
        .order("sort_order")
        .order("sort_order", { foreignTable: "product_images", ascending: true });


      if (categorySlug) {
        const { data: cat } = await supabase.from("product_categories").select("id, parent_category_id").eq("slug", categorySlug).single();
        if (cat) {
          if (!cat.parent_category_id) {
            const { data: subs } = await supabase.from("product_categories").select("id").eq("parent_category_id", cat.id).eq("is_active", true);
            query = query.in("category_id", [cat.id, ...(subs || []).map((s) => s.id)]);
          } else {
            query = query.eq("category_id", cat.id);
          }
        }
      }

      const { data, error } = await query;
      if (error) throw error;
      const products = data || [];
      const parentIds = [...new Set(products.map((p: any) => p.product_categories?.parent_category_id).filter(Boolean))] as string[];
      let parentMap: Record<string, any> = {};
      if (parentIds.length > 0) {
        const { data: parents } = await supabase.from("product_categories").select("id, name, name_bn, slug").in("id", parentIds);
        if (parents) for (const p of parents) parentMap[p.id] = { name: p.name, name_bn: p.name_bn, slug: p.slug };
      }
      return products.map((p: any) => {
        const cat = p.product_categories;
        return { ...p, category: cat ? { ...cat, parent: cat.parent_category_id ? parentMap[cat.parent_category_id] || null : null } : null };
      }) as Product[];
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
        .order("sort_order", { foreignTable: "product_images", ascending: true })
        .single();

      if (error) throw error;
      const cat = (data as any).product_categories;
      let parent = null;
      if (cat?.parent_category_id) {
        const { data: p } = await supabase.from("product_categories").select("name, name_bn, slug").eq("id", cat.parent_category_id).single();
        parent = p || null;
      }
      return { ...data, category: cat ? { ...cat, parent } : null } as Product;
    },
  });
};
