import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, ChevronDown, ChevronRight, Pencil, Trash2, Package, ArrowUp, ArrowDown } from "lucide-react";
import CategoryEditor from "@/components/admin/CategoryEditor";
import type { ProductCategory } from "@/hooks/useProductCategories";
import { getPrimaryPriceText } from "@/utils/priceUtils";

export default function CategoriesAdmin() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [expandedSubIds, setExpandedSubIds] = useState<Set<string>>(new Set());
  const [editingCategory, setEditingCategory] = useState<ProductCategory | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [parentForNew, setParentForNew] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const { data: allCategories = [], isLoading } = useQuery({
    queryKey: ["admin-all-categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_categories")
        .select("*")
        .order("sort_order");
      if (error) throw error;
      return data as ProductCategory[];
    },
  });

  const { data: allProducts = [] } = useQuery({
    queryKey: ["admin-all-products-for-tree"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id, name_bn, name, slug, price_text, is_active, category_id, sort_order")
        .order("sort_order");
      if (error) throw error;
      return data || [];
    },
  });

  const parents = allCategories.filter(c => !c.parent_category_id);
  const getChildren = (parentId: string) => allCategories.filter(c => c.parent_category_id === parentId);
  const getProducts = (categoryId: string) => allProducts.filter(p => p.category_id === categoryId);

  const toggleExpand = (id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleSubExpand = (id: string) => {
    setExpandedSubIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const moveCategory = async (cat: ProductCategory, direction: 'up' | 'down', list: ProductCategory[]) => {
    const parentId = cat.parent_category_id;
    const { data: freshData } = await supabase
      .from('product_categories')
      .select('*')
      .order('sort_order');
    if (!freshData) return;
    const freshList = parentId
      ? freshData.filter(c => c.parent_category_id === parentId)
      : freshData.filter(c => !c.parent_category_id);
    const currentIndex = freshList.findIndex(c => c.id === cat.id);
    const swapIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (swapIndex < 0 || swapIndex >= freshList.length) return;
    const current = freshList[currentIndex];
    const target = freshList[swapIndex];
    let sortA = current.sort_order ?? 0;
    let sortB = target.sort_order ?? 0;
    if (sortA === sortB) {
      sortB = direction === 'up' ? sortA - 1 : sortA + 1;
    }
    await Promise.all([
      supabase.from('product_categories').update({ sort_order: sortB }).eq('id', current.id),
      supabase.from('product_categories').update({ sort_order: sortA }).eq('id', target.id)
    ]);
    queryClient.invalidateQueries({ queryKey: ["admin-all-categories"] });
  };

  const moveProduct = async (product: any, direction: 'up' | 'down', list: any[]) => {
    const categoryId = product.category_id;
    const { data: freshData } = await supabase
      .from('products')
      .select('id, sort_order, category_id')
      .eq('category_id', categoryId)
      .order('sort_order');
    if (!freshData) return;
    const currentIndex = freshData.findIndex(p => p.id === product.id);
    const swapIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (swapIndex < 0 || swapIndex >= freshData.length) return;
    const current = freshData[currentIndex];
    const target = freshData[swapIndex];
    let sortA = current.sort_order ?? 0;
    let sortB = target.sort_order ?? 0;
    if (sortA === sortB) {
      sortB = direction === 'up' ? sortA - 1 : sortA + 1;
    }
    await Promise.all([
      supabase.from('products').update({ sort_order: sortB }).eq('id', current.id),
      supabase.from('products').update({ sort_order: sortA }).eq('id', target.id)
    ]);
    queryClient.invalidateQueries({ queryKey: ["admin-all-products-for-tree"] });
  };

  const deleteCategoryMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("product_categories").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-all-categories"] });
      toast.success("ক্যাটাগরি ডিলিট হয়েছে");
    },
    onError: () => toast.error("ডিলিট করতে সমস্যা হয়েছে"),
  });

  const deleteProductMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-all-products-for-tree"] });
      toast.success("প্রোডাক্ট ডিলিট হয়েছে");
    },
    onError: () => toast.error("ডিলিট করতে সমস্যা হয়েছে"),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase.from("product_categories").update({ is_active }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-all-categories"] }),
  });

  const toggleProductActiveMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase.from("products").update({ is_active }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-all-products-for-tree"] }),
  });

  const handleDeleteCategory = (cat: ProductCategory) => {
    const children = getChildren(cat.id);
    if (children.length > 0) {
      toast.error(`এই ক্যাটাগরির ${children.length}টি সাব-ক্যাটাগরি আছে। আগে সেগুলো ডিলিট করুন।`);
      return;
    }
    const products = getProducts(cat.id);
    if (products.length > 0) {
      toast.error(`এই ক্যাটাগরিতে ${products.length}টি প্রোডাক্ট আছে। আগে সেগুলো সরান বা ডিলিট করুন।`);
      return;
    }
    if (confirm(`"${cat.name_bn}" ডিলিট করতে চান?`)) {
      deleteCategoryMutation.mutate(cat.id);
    }
  };

  const handleDeleteProduct = (product: { id: string; name_bn: string }) => {
    if (confirm(`"${product.name_bn}" প্রোডাক্ট ডিলিট করতে চান?`)) {
      deleteProductMutation.mutate(product.id);
    }
  };

  const filteredParents = search
    ? parents.filter(p => p.name_bn.includes(search) || p.name.toLowerCase().includes(search.toLowerCase()))
    : parents;

  const totalProducts = allProducts.length;

  return (
    <>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">ক্যাটাগরি ও প্রোডাক্ট</h1>
            <p className="text-sm text-muted-foreground">
              {parents.length}টি ক্যাটাগরি, {allCategories.length - parents.length}টি সাব-ক্যাটাগরি, {totalProducts}টি প্রোডাক্ট
            </p>
          </div>
          <Button onClick={() => { setParentForNew(null); setIsCreating(true); }}>
            <Plus size={16} className="mr-2" /> নতুন ক্যাটাগরি
          </Button>
        </div>

        <Input
          placeholder="ক্যাটাগরি খুঁজুন..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="max-w-sm"
        />

        {isLoading ? (
          <p className="text-muted-foreground">লোড হচ্ছে...</p>
        ) : (
          <div className="border rounded-lg divide-y">
            {filteredParents.map((parent, parentIdx) => {
              const children = getChildren(parent.id);
              const isExpanded = expandedIds.has(parent.id);
              const parentProducts = getProducts(parent.id);
              return (
                <div key={parent.id}>
                  {/* Parent Row */}
                  <div className="flex items-center gap-3 px-4 py-3 bg-card hover:bg-muted/30 transition-colors">
                    <span className="text-xs font-mono text-muted-foreground w-6">#{parentIdx + 1}</span>
                    <div className="flex flex-col gap-0.5">
                      <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => moveCategory(parent, 'up', filteredParents)} disabled={parentIdx === 0}>
                        <ArrowUp className="h-3 w-3" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => moveCategory(parent, 'down', filteredParents)} disabled={parentIdx === filteredParents.length - 1}>
                        <ArrowDown className="h-3 w-3" />
                      </Button>
                    </div>
                    <button onClick={() => toggleExpand(parent.id)} className="text-muted-foreground hover:text-foreground">
                      {(children.length > 0 || parentProducts.length > 0) ? (isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />) : <div className="w-[18px]" />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">{parent.name_bn}</span>
                        <span className="text-xs text-muted-foreground">({parent.name})</span>
                        {children.length > 0 && (
                          <Badge variant="secondary" className="text-[10px]">{children.length} সাব</Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">/{parent.slug}</p>
                    </div>
                    <Switch
                      checked={parent.is_active !== false}
                      onCheckedChange={v => toggleActiveMutation.mutate({ id: parent.id, is_active: v })}
                    />
                    <Button variant="ghost" size="icon" onClick={() => { setParentForNew(parent.id); setIsCreating(true); }} title="সাব-ক্যাটাগরি যোগ">
                      <Plus size={14} />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setEditingCategory(parent)}>
                      <Pencil size={14} />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDeleteCategory(parent)} className="text-destructive hover:text-destructive">
                      <Trash2 size={14} />
                    </Button>
                  </div>

                  {/* Expanded: Sub-categories + their products */}
                  {isExpanded && (
                    <>
                      {children.map((child, childIdx) => {
                        const childProducts = getProducts(child.id);
                        const isSubExpanded = expandedSubIds.has(child.id);
                        return (
                          <div key={child.id}>
                            <div className="flex items-center gap-3 px-4 py-2.5 pl-10 bg-muted/10 hover:bg-muted/20 transition-colors border-t border-border/50">
                              <span className="text-xs font-mono text-muted-foreground w-6">#{childIdx + 1}</span>
                              <div className="flex flex-col gap-0.5">
                                <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => moveCategory(child, 'up', children)} disabled={childIdx === 0}>
                                  <ArrowUp className="h-3 w-3" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => moveCategory(child, 'down', children)} disabled={childIdx === children.length - 1}>
                                  <ArrowDown className="h-3 w-3" />
                                </Button>
                              </div>
                              <button onClick={() => toggleSubExpand(child.id)} className="text-muted-foreground hover:text-foreground">
                                {childProducts.length > 0 ? (isSubExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />) : <div className="w-[16px]" />}
                              </button>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm">{child.name_bn}</span>
                                  <span className="text-xs text-muted-foreground">({child.name})</span>
                                  {childProducts.length > 0 && (
                                    <Badge variant="outline" className="text-[10px]">
                                      <Package className="h-3 w-3 mr-1" />{childProducts.length}
                                    </Badge>
                                  )}
                                </div>
                              </div>
                              <Switch
                                checked={child.is_active !== false}
                                onCheckedChange={v => toggleActiveMutation.mutate({ id: child.id, is_active: v })}
                              />
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => navigate(`/admin/products/new?category=${child.id}`)} title="নতুন প্রোডাক্ট">
                                <Plus size={14} />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setParentForNew(child.parent_category_id); setEditingCategory(child); }}>
                                <Pencil size={14} />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDeleteCategory(child)}>
                                <Trash2 size={14} />
                              </Button>
                            </div>

                            {/* Products under sub-category */}
                            {isSubExpanded && (
                              <>
                                {childProducts.map((product, prodIdx) => (
                                  <div key={product.id} className="flex items-center gap-3 px-4 py-2 pl-20 bg-muted/5 hover:bg-muted/15 transition-colors border-t border-border/30">
                                    <span className="text-xs font-mono text-muted-foreground w-6">#{prodIdx + 1}</span>
                                    <div className="flex flex-col gap-0.5">
                                      <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => moveProduct(product, 'up', childProducts)} disabled={prodIdx === 0}>
                                        <ArrowUp className="h-3 w-3" />
                                      </Button>
                                      <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => moveProduct(product, 'down', childProducts)} disabled={prodIdx === childProducts.length - 1}>
                                        <ArrowDown className="h-3 w-3" />
                                      </Button>
                                    </div>
                                    <Package className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                    <div className="flex-1 min-w-0">
                                      <span className="text-sm">{product.name_bn}</span>
                                      {product.price_text && (
                                        <span className="text-xs text-muted-foreground ml-2">{product.price_text}</span>
                                      )}
                                    </div>
                                    <Switch
                                      checked={product.is_active !== false}
                                      onCheckedChange={v => toggleProductActiveMutation.mutate({ id: product.id, is_active: v })}
                                    />
                                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => navigate(`/admin/products/${product.id}/edit`)}>

                                      <Pencil size={12} />
                                    </Button>
                                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDeleteProduct(product)}>
                                      <Trash2 size={12} />
                                    </Button>
                                  </div>
                                ))}
                                <div className="pl-20 py-2 border-t border-border/30">
                                  <Button variant="ghost" size="sm" className="text-xs text-primary" onClick={() => navigate(`/admin/products/new?category=${child.id}`)}>
                                    <Plus className="h-3 w-3 mr-1" /> নতুন প্রোডাক্ট
                                  </Button>
                                </div>
                              </>
                            )}
                          </div>
                        );
                      })}

                      {/* Products directly under parent (if any) */}
                      {parentProducts.length > 0 && parentProducts.map((product, prodIdx) => (
                        <div key={product.id} className="flex items-center gap-3 px-4 py-2 pl-14 bg-muted/5 hover:bg-muted/15 transition-colors border-t border-border/30">
                          <span className="text-xs font-mono text-muted-foreground w-6">#{prodIdx + 1}</span>
                          <div className="flex flex-col gap-0.5">
                            <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => moveProduct(product, 'up', parentProducts)} disabled={prodIdx === 0}>
                              <ArrowUp className="h-3 w-3" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => moveProduct(product, 'down', parentProducts)} disabled={prodIdx === parentProducts.length - 1}>
                              <ArrowDown className="h-3 w-3" />
                            </Button>
                          </div>
                          <Package className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                          <div className="flex-1 min-w-0">
                            <span className="text-sm">{product.name_bn}</span>
                            {product.price_text && (
                              <span className="text-xs text-muted-foreground ml-2">{product.price_text}</span>
                            )}
                          </div>
                          <Switch
                            checked={product.is_active !== false}
                            onCheckedChange={v => toggleProductActiveMutation.mutate({ id: product.id, is_active: v })}
                          />
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => navigate(`/admin/products/${product.id}/edit`)}>
                            <Pencil size={12} />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDeleteProduct(product)}>
                            <Trash2 size={12} />
                          </Button>
                        </div>
                      ))}

                      {/* Add new sub-category button */}
                      <div className="pl-10 py-2 border-t border-border/50 bg-muted/5">
                        <Button variant="ghost" size="sm" className="text-xs text-primary" onClick={() => { setParentForNew(parent.id); setIsCreating(true); }}>
                          <Plus className="h-3 w-3 mr-1" /> সাব-ক্যাটাগরি যোগ
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create/Edit Dialog */}
      {(isCreating || editingCategory) && (
        <CategoryEditor
          category={editingCategory}
          parentId={editingCategory?.parent_category_id || parentForNew}
          parents={parents}
          open={true}
          onClose={() => { setIsCreating(false); setEditingCategory(null); setParentForNew(null); }}
          onSaved={() => {
            queryClient.invalidateQueries({ queryKey: ["admin-all-categories"] });
            setIsCreating(false);
            setEditingCategory(null);
            setParentForNew(null);
          }}
        />
      )}
    </>
  );
}
