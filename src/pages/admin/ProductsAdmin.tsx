import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Plus, Pencil, Trash2, Search, ChevronLeft, ChevronRight, ArrowUp, ArrowDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

const PAGE_SIZE = 20;

export default function ProductsAdmin() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [page, setPage] = useState(0);

  const { data: categories } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: async () => {
      const { data } = await supabase
        .from('product_categories')
        .select('id, name, name_bn, parent_category_id')
        .order('sort_order');
      return data || [];
    },
  });

  const { data: productsData, isLoading } = useQuery({
    queryKey: ['admin-products', search, categoryFilter, page],
    queryFn: async () => {
      let query = supabase
        .from('products')
        .select('id, name, name_bn, slug, price_text, is_active, is_featured, category_id, sort_order', { count: 'exact' });

      if (search) {
        query = query.or(`name.ilike.%${search}%,name_bn.ilike.%${search}%`);
      }

      if (categoryFilter && categoryFilter !== 'all') {
        const parentCat = categories?.find(c => c.id === categoryFilter);
        if (parentCat && !parentCat.parent_category_id) {
          const subIds = categories?.filter(c => c.parent_category_id === categoryFilter).map(c => c.id) || [];
          query = query.in('category_id', [categoryFilter, ...subIds]);
        } else {
          query = query.eq('category_id', categoryFilter);
        }
      }

      const { data, count } = await query
        .order('sort_order', { ascending: true, nullsFirst: false })
        .order('created_at', { ascending: false })
        .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);

      return { products: data || [], total: count || 0 };
    },
    enabled: !!categories,
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, field, value }: { id: string; field: string; value: boolean }) => {
      const { error } = await supabase.from('products').update({ [field]: value }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    },
    onError: () => toast.error('আপডেট ব্যর্থ হয়েছে'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from('product_images').delete().eq('product_id', id);
      await supabase.from('product_features').delete().eq('product_id', id);
      await supabase.from('product_specifications').delete().eq('product_id', id);
      await supabase.from('product_options').delete().eq('product_id', id);
      await supabase.from('product_sections').delete().eq('product_id', id);
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      toast.success('প্রোডাক্ট ডিলিট হয়েছে');
    },
    onError: () => toast.error('ডিলিট ব্যর্থ হয়েছে'),
  });

  const moveProduct = async (product: any, direction: 'up' | 'down', list: any[]) => {
    const currentIndex = list.findIndex(p => p.id === product.id);
    const swapIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (swapIndex < 0 || swapIndex >= list.length) return;
    const swapProduct = list[swapIndex];
    let sortA = product.sort_order ?? 0;
    let sortB = swapProduct.sort_order ?? 0;
    if (sortA === sortB) {
      sortB = direction === 'up' ? sortA - 1 : sortA + 1;
    }
    const [u1, u2] = await Promise.all([
      supabase.from('products').update({ sort_order: sortB }).eq('id', product.id),
      supabase.from('products').update({ sort_order: sortA }).eq('id', swapProduct.id)
    ]);
    if (!u1.error && !u2.error) {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    }
  };

  const getCategoryName = (categoryId: string | null) => {
    if (!categoryId || !categories) return '-';
    const cat = categories.find(c => c.id === categoryId);
    return cat ? cat.name_bn : '-';
  };

  const parentCategories = categories?.filter(c => !c.parent_category_id) || [];
  const totalPages = Math.ceil((productsData?.total || 0) / PAGE_SIZE);

  return (
    <>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">প্রোডাক্ট ম্যানেজমেন্ট</h1>
            <p className="text-muted-foreground">মোট {productsData?.total || 0}টি প্রোডাক্ট</p>
          </div>
          <Button onClick={() => navigate('/badmin/products/new')}>
            <Plus className="h-4 w-4 mr-2" /> নতুন প্রোডাক্ট
          </Button>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="নাম দিয়ে খুঁজুন..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              className="pl-10"
            />
          </div>
          <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setPage(0); }}>
            <SelectTrigger className="w-full sm:w-[220px]">
              <SelectValue placeholder="ক্যাটাগরি ফিল্টার" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">সব ক্যাটাগরি</SelectItem>
              {parentCategories.map(cat => (
                <SelectItem key={cat.id} value={cat.id}>{cat.name_bn}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px]">#</TableHead>
                <TableHead className="w-[60px]">সর্ট</TableHead>
                <TableHead>নাম</TableHead>
                <TableHead className="hidden md:table-cell">ক্যাটাগরি</TableHead>
                <TableHead className="hidden sm:table-cell">দাম</TableHead>
                <TableHead className="text-center">Active</TableHead>
                <TableHead className="text-center">Featured</TableHead>
                <TableHead className="text-right">অ্যাকশন</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">লোড হচ্ছে...</TableCell>
                </TableRow>
              ) : productsData?.products.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">কোনো প্রোডাক্ট পাওয়া যায়নি</TableCell>
                </TableRow>
              ) : (
                productsData?.products.map((product, idx) => (
                  <TableRow key={product.id}>
                    <TableCell className="text-muted-foreground font-mono text-xs">#{page * PAGE_SIZE + idx + 1}</TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-0.5">
                        <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => moveProduct(product, 'up', productsData.products)} disabled={idx === 0}>
                          <ArrowUp className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => moveProduct(product, 'down', productsData.products)} disabled={idx === productsData.products.length - 1}>
                          <ArrowDown className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium text-foreground">{product.name_bn}</p>
                        <p className="text-xs text-muted-foreground">{product.name}</p>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Badge variant="secondary" className="text-xs">{getCategoryName(product.category_id)}</Badge>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell text-sm">{product.price_text || '-'}</TableCell>
                    <TableCell className="text-center">
                      <Switch
                        checked={product.is_active ?? false}
                        onCheckedChange={(v) => toggleMutation.mutate({ id: product.id, field: 'is_active', value: v })}
                      />
                    </TableCell>
                    <TableCell className="text-center">
                      <Switch
                        checked={product.is_featured ?? false}
                        onCheckedChange={(v) => toggleMutation.mutate({ id: product.id, field: 'is_featured', value: v })}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => navigate(`/badmin/products/${product.id}/edit`)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>প্রোডাক্ট ডিলিট করবেন?</AlertDialogTitle>
                              <AlertDialogDescription>
                                "{product.name_bn}" এবং এর সাথে সম্পর্কিত সব ডাটা মুছে যাবে। এই কাজটি ফিরিয়ে আনা যাবে না।
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>বাতিল</AlertDialogCancel>
                              <AlertDialogAction onClick={() => deleteMutation.mutate(product.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                ডিলিট করুন
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              পেজ {page + 1} / {totalPages}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(p => p - 1)}>
                <ChevronLeft className="h-4 w-4 mr-1" /> আগে
              </Button>
              <Button variant="outline" size="sm" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}>
                পরে <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
