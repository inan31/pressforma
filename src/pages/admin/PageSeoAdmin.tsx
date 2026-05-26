import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import ImageUploader from '@/components/admin/ImageUploader';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Loader2, Pencil, Globe, Search, Plus } from 'lucide-react';

interface PageSeo {
  id: string;
  page_key: string;
  page_name: string;
  meta_title: string | null;
  meta_description: string | null;
  meta_keywords: string | null;
  og_title: string | null;
  og_description: string | null;
  og_image: string | null;
  og_image_alt: string | null;
  canonical_url: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export default function PageSeoAdmin() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editingPage, setEditingPage] = useState<PageSeo | null>(null);
  const [formData, setFormData] = useState<Partial<PageSeo>>({});
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newPageKey, setNewPageKey] = useState('');
  const [newPageName, setNewPageName] = useState('');

  // Fetch all page SEO entries
  const { data: pages, isLoading } = useQuery({
    queryKey: ['admin-page-seo'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('page_seo')
        .select('*')
        .order('page_name');
      if (error) throw error;
      return data as PageSeo[];
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async (data: Partial<PageSeo>) => {
      if (!editingPage) return;
      const { error } = await supabase
        .from('page_seo')
        .update(data)
        .eq('id', editingPage.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-page-seo'] });
      queryClient.invalidateQueries({ queryKey: ['page-seo'] });
      toast({ title: 'সফল!', description: 'SEO সেটিংস আপডেট হয়েছে' });
      setEditingPage(null);
      setFormData({});
    },
    onError: (error) => {
      console.error('Update error:', error);
      toast({ title: 'ত্রুটি', description: 'আপডেট ব্যর্থ হয়েছে', variant: 'destructive' });
    },
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('page_seo')
        .insert({ page_key: newPageKey.trim(), page_name: newPageName.trim() });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-page-seo'] });
      toast({ title: 'সফল!', description: 'নতুন পেজ SEO যোগ হয়েছে' });
      setShowCreateDialog(false);
      setNewPageKey('');
      setNewPageName('');
    },
    onError: (error) => {
      console.error('Create error:', error);
      toast({ title: 'ত্রুটি', description: 'যোগ করা ব্যর্থ হয়েছে', variant: 'destructive' });
    },
  });

  const handleEdit = (page: PageSeo) => {
    setEditingPage(page);
    setFormData({
      meta_title: page.meta_title || '',
      meta_description: page.meta_description || '',
      meta_keywords: page.meta_keywords || '',
      og_title: page.og_title || '',
      og_description: page.og_description || '',
      og_image: page.og_image || '',
      og_image_alt: page.og_image_alt || '',
      canonical_url: page.canonical_url || '',
    });
  };

  const handleSave = () => {
    updateMutation.mutate(formData);
  };

  const updateField = (field: keyof PageSeo, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const getPagePath = (pageKey: string) => {
    const paths: Record<string, string> = {
      'home': '/',
      'menu': '/menu',
      'contact': '/contact',
      'about': '/about',
      'terms-privacy': '/terms-privacy',
      'refund-policy': '/refund-policy',
      'blog': '/printing-service-blog',
      'search': '/printing-products-service-bd',
      'job-categories': '/job-categories',
      'institutes': '/training-institutes-bd',
      'free-courses': '/free-training-courses-bd',
      'rpl-centers': '/rpl-assessment-centers-bd',
    };
    return paths[pageKey] || `/${pageKey}`;
  };

  return (
    <div className="space-y-6">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">পেজ SEO সেটিংস</h1>
            <p className="text-muted-foreground">
              মূল লিস্টিং পেজগুলোর SEO সেটিংস পরিচালনা করুন
            </p>
          </div>
          <Button onClick={() => setShowCreateDialog(true)}>
            <Plus className="h-4 w-4 mr-1" />
            নতুন পেজ SEO যোগ করুন
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" />
              SEO কনফিগারেশন
            </CardTitle>
            <CardDescription>
              প্রতিটি পেজের জন্য আলাদা SEO মেটা ট্যাগ সেট করুন
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>পেজ</TableHead>
                    <TableHead>মেটা টাইটেল</TableHead>
                    <TableHead>মেটা ডেসক্রিপশন</TableHead>
                    <TableHead className="text-right">অ্যাকশন</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pages?.map((page) => (
                    <TableRow key={page.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Globe className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <div className="font-medium">{page.page_name}</div>
                            <div className="text-xs text-muted-foreground">
                              {getPagePath(page.page_key)}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-[200px]">
                        <span className="line-clamp-1 text-sm">
                          {page.meta_title || <span className="text-muted-foreground italic">সেট করা হয়নি</span>}
                        </span>
                      </TableCell>
                      <TableCell className="max-w-[300px]">
                        <span className="line-clamp-1 text-sm">
                          {page.meta_description || <span className="text-muted-foreground italic">সেট করা হয়নি</span>}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(page)}
                        >
                          <Pencil className="h-4 w-4 mr-1" />
                          সম্পাদনা
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Edit Dialog */}
        <Dialog open={!!editingPage} onOpenChange={(open) => !open && setEditingPage(null)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                SEO সম্পাদনা: {editingPage?.page_name}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="meta_title">মেটা টাইটেল</Label>
                <Input
                  id="meta_title"
                  value={formData.meta_title || ''}
                  onChange={(e) => updateField('meta_title', e.target.value)}
                  placeholder="পেজের টাইটেল (60 অক্ষর রেকমেন্ডেড)"
                  maxLength={100}
                />
                <p className={`text-xs ${(formData.meta_title || '').length > 60 ? 'text-amber-500' : 'text-muted-foreground'}`}>
                  {(formData.meta_title || '').length}/100 অক্ষর
                  {(formData.meta_title || '').length > 60 && ' (⚠️ 60+ অক্ষর)'}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="meta_description">মেটা ডেসক্রিপশন</Label>
                <Textarea
                  id="meta_description"
                  value={formData.meta_description || ''}
                  onChange={(e) => updateField('meta_description', e.target.value)}
                  placeholder="পেজের বিবরণ (160 অক্ষর রেকমেন্ডেড)"
                  maxLength={300}
                  rows={3}
                />
                <p className={`text-xs ${(formData.meta_description || '').length > 160 ? 'text-amber-500' : 'text-muted-foreground'}`}>
                  {(formData.meta_description || '').length}/300 অক্ষর
                  {(formData.meta_description || '').length > 160 && ' (⚠️ 160+ অক্ষর)'}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="meta_keywords">মেটা কীওয়ার্ড</Label>
                <Input
                  id="meta_keywords"
                  value={formData.meta_keywords || ''}
                  onChange={(e) => updateField('meta_keywords', e.target.value)}
                  placeholder="কমা দিয়ে আলাদা করুন: keyword1, keyword2"
                />
              </div>

              <div className="border-t pt-4 mt-4">
                <h4 className="font-medium mb-3">Open Graph (সোশ্যাল মিডিয়া)</h4>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="og_title">OG টাইটেল</Label>
                    <Input
                      id="og_title"
                      value={formData.og_title || ''}
                      onChange={(e) => updateField('og_title', e.target.value)}
                      placeholder="সোশ্যাল মিডিয়ায় দেখানো টাইটেল"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="og_description">OG ডেসক্রিপশন</Label>
                    <Textarea
                      id="og_description"
                      value={formData.og_description || ''}
                      onChange={(e) => updateField('og_description', e.target.value)}
                      placeholder="সোশ্যাল মিডিয়ায় দেখানো বিবরণ"
                      rows={2}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>OG ইমেজ</Label>
                    <ImageUploader
                      value={formData.og_image || ''}
                      onChange={(url) => updateField('og_image', url)}
                      bucket="seo-images"
                      folder="og-images"
                      label="OG ইমেজ আপলোড করুন"
                      aspectRatio="cover"
                    />
                    <p className="text-xs text-muted-foreground">
                      সোশ্যাল মিডিয়ায় শেয়ার করলে এই ছবি দেখাবে (1200x630 px recommended)
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="og_image_alt">OG ইমেজ Alt Text</Label>
                    <Input
                      id="og_image_alt"
                      value={formData.og_image_alt || ''}
                      onChange={(e) => updateField('og_image_alt', e.target.value)}
                      placeholder="ইমেজের বিবরণ"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="canonical_url">Canonical URL</Label>
                <Input
                  id="canonical_url"
                  value={formData.canonical_url || ''}
                  onChange={(e) => updateField('canonical_url', e.target.value)}
                  placeholder="https://example.com/path"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button variant="outline" onClick={() => setEditingPage(null)}>
                বাতিল
              </Button>
              <Button onClick={handleSave} disabled={updateMutation.isPending}>
                {updateMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                সংরক্ষণ করুন
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Create New Page SEO Dialog */}
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>নতুন পেজ SEO যোগ করুন</DialogTitle>
              <DialogDescription>নতুন পেজের জন্য SEO এন্ট্রি তৈরি করুন</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="new_page_key">পেজ কী (ইংরেজি, lowercase)</Label>
                <Input
                  id="new_page_key"
                  value={newPageKey}
                  onChange={(e) => setNewPageKey(e.target.value)}
                  placeholder="যেমন: faq"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new_page_name">পেজের নাম</Label>
                <Input
                  id="new_page_name"
                  value={newPageName}
                  onChange={(e) => setNewPageName(e.target.value)}
                  placeholder="যেমন: প্রায়শই জিজ্ঞাসিত প্রশ্ন"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowCreateDialog(false)}>বাতিল</Button>
              <Button
                onClick={() => createMutation.mutate()}
                disabled={!newPageKey.trim() || !newPageName.trim() || createMutation.isPending}
              >
                {createMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                যোগ করুন
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
