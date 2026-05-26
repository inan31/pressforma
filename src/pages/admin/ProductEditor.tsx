import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Save, Loader2, Plus, Trash2, Star, ArrowUp, ArrowDown } from 'lucide-react';
import { toast } from 'sonner';
import ArticleImageUploader from '@/components/admin/ArticleImageUploader';
import type { ContentBlock } from '@/types/contentBlocks';

// Block editor types & helpers (reused from ArticleEditor pattern)
const BLOCK_TYPES = [
  { value: 'text', label: 'টেক্সট' },
  { value: 'heading', label: 'হেডিং' },
  { value: 'list', label: 'তালিকা' },
  { value: 'table', label: 'টেবিল' },
  { value: 'callout', label: 'কলআউট' },
  { value: 'divider', label: 'ডিভাইডার' },
  { value: 'image', label: 'ইমেজ' },
  { value: 'specs', label: 'স্পেসিফিকেশন' },
];

const createEmptyBlock = (type: string): ContentBlock => {
  switch (type) {
    case 'text': return { type: 'text', content: '' };
    case 'heading': return { type: 'heading', level: 2, text: '' };
    case 'list': return { type: 'list', style: 'bullet', items: [''] };
    case 'table': return { type: 'table', headers: ['', ''], rows: [['', '']] };
    case 'callout': return { type: 'callout', variant: 'info', content: '', title: '' };
    case 'divider': return { type: 'divider', style: 'solid' };
    case 'image': return { type: 'image', url: '', caption: '' };
    case 'specs': return { type: 'specs' as any, items: [{ name: '', value: '' }] };
    default: return { type: 'text', content: '' };
  }
};

function slugify(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

type ProductForm = {
  name: string;
  name_bn: string;
  slug: string;
  category_id: string;
  moq_bn: string;
  is_active: boolean;
  is_featured: boolean;
  is_featured_slide: boolean;
  sort_order: number;
  price_text: string;
  original_price_text: string;
  price_unit_text: string;
  discount_percentage: number | null;
  sku: string;
  meta_title: string;
  meta_description: string;
  meta_keywords: string;
  og_image: string;
};

const defaultForm: ProductForm = {
  name: '', name_bn: '', slug: '', category_id: '',
  moq_bn: '',
  is_active: true, is_featured: false, is_featured_slide: false, sort_order: 0,
  price_text: '', original_price_text: '', price_unit_text: '',
  discount_percentage: null,
  sku: '',
  meta_title: '', meta_description: '', meta_keywords: '', og_image: '',
};

type ImageItem = { id?: string; image_url: string; alt_text: string; is_primary: boolean; sort_order: number };
type OptionGroup = { group_name: string; values: string[] };

export default function ProductEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const isEditing = !!id;

  const [form, setForm] = useState<ProductForm>(defaultForm);
  const [slugManual, setSlugManual] = useState(false);
  const [images, setImages] = useState<ImageItem[]>([]);
  const [optionGroups, setOptionGroups] = useState<OptionGroup[]>([]);
  const [contentBlocks, setContentBlocks] = useState<ContentBlock[]>([]);
  const [saving, setSaving] = useState(false);
  const [featuresText, setFeaturesText] = useState('');

  const { data: categories } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: async () => {
      const { data } = await supabase.from('product_categories').select('id, name, name_bn, parent_category_id').order('sort_order');
      return data || [];
    },
  });

  const { data: existingProduct, isLoading } = useQuery({
    queryKey: ['admin-product', id],
    queryFn: async () => {
      if (!id) return null;
      const { data } = await supabase.from('products').select('*').eq('id', id).single();
      return data;
    },
    enabled: isEditing,
  });

  const { data: existingImages } = useQuery({
    queryKey: ['admin-product-images', id],
    queryFn: async () => {
      const { data } = await supabase.from('product_images').select('*').eq('product_id', id!).order('sort_order');
      return data || [];
    },
    enabled: isEditing,
  });

  const { data: existingOptions } = useQuery({
    queryKey: ['admin-product-options', id],
    queryFn: async () => {
      const { data } = await supabase.from('product_options').select('*').eq('product_id', id!).order('sort_order');
      return data || [];
    },
    enabled: isEditing,
  });

  useEffect(() => {
    if (existingProduct) {
      setForm({
        name: existingProduct.name || '',
        name_bn: existingProduct.name_bn || '',
        slug: existingProduct.slug || '',
        category_id: existingProduct.category_id || '',
        moq_bn: existingProduct.moq_bn || '',
        is_active: existingProduct.is_active ?? true,
        is_featured: existingProduct.is_featured ?? false,
        is_featured_slide: (existingProduct as any).is_featured_slide ?? false,
        sort_order: existingProduct.sort_order ?? 0,
        price_text: existingProduct.price_text || '',
        original_price_text: existingProduct.original_price_text || '',
        price_unit_text: existingProduct.price_unit_text || '',
        discount_percentage: existingProduct.discount_percentage,
        sku: existingProduct.sku || '',
        meta_title: existingProduct.meta_title || '',
        meta_description: existingProduct.meta_description || '',
        meta_keywords: existingProduct.meta_keywords || '',
        og_image: existingProduct.og_image || '',
      });
      setSlugManual(true);

      // Parse description_bn as JSON blocks or fallback
      if (existingProduct.description_bn) {
        try {
          const parsed = JSON.parse(existingProduct.description_bn);
          const blocks = Array.isArray(parsed) ? parsed : parsed?.content_blocks;
          if (Array.isArray(blocks)) {
            setContentBlocks(blocks);
          } else {
            // Plain text fallback — wrap in a single text block
            setContentBlocks([{ type: 'text', content: existingProduct.description_bn }]);
          }
        } catch {
          // Not JSON — old plain text data
          setContentBlocks([{ type: 'text', content: existingProduct.description_bn }]);
        }
      }
    }
  }, [existingProduct]);

  useEffect(() => {
    if (existingImages) setImages(existingImages.map(i => ({ id: i.id, image_url: i.image_url, alt_text: i.alt_text || '', is_primary: i.is_primary ?? false, sort_order: i.sort_order ?? 0 })));
  }, [existingImages]);

  // Pre-select category from query param (for new products)
  useEffect(() => {
    if (!isEditing && searchParams.get('category')) {
      updateField('category_id', searchParams.get('category')!);
    }
  }, [isEditing, searchParams]);

  // Load existing features
  const { data: existingFeatures } = useQuery({
    queryKey: ['admin-product-features', id],
    queryFn: async () => {
      const { data } = await supabase.from('product_features').select('*').eq('product_id', id!).order('sort_order');
      return data || [];
    },
    enabled: isEditing,
  });

  useEffect(() => {
    if (existingFeatures && existingFeatures.length > 0) {
      setFeaturesText(existingFeatures.map(f => f.feature_text_bn || f.feature_text).join('\n'));
    }
  }, [existingFeatures]);

  useEffect(() => {
    if (existingOptions && existingOptions.length > 0) {
      // Convert flat options to grouped format
      const groups: Record<string, string[]> = {};
      existingOptions.forEach(o => {
        if (!groups[o.option_group]) groups[o.option_group] = [];
        groups[o.option_group].push(o.option_value);
      });
      setOptionGroups(Object.entries(groups).map(([group_name, values]) => ({ group_name, values })));
    }
  }, [existingOptions]);

  const updateField = (field: keyof ProductForm, value: any) => {
    setForm(prev => {
      const next = { ...prev, [field]: value };
      if (field === 'name' && !slugManual) {
        next.slug = slugify(value);
      }
      return next;
    });
  };

  // Block operations
  const addBlock = (type: string) => setContentBlocks(prev => [...prev, createEmptyBlock(type)]);
  const removeBlock = (index: number) => setContentBlocks(prev => prev.filter((_, i) => i !== index));
  const moveBlock = (index: number, direction: 'up' | 'down') => {
    setContentBlocks(prev => {
      const arr = [...prev];
      const swap = direction === 'up' ? index - 1 : index + 1;
      if (swap < 0 || swap >= arr.length) return prev;
      [arr[index], arr[swap]] = [arr[swap], arr[index]];
      return arr;
    });
  };
  const updateBlock = (index: number, updates: Partial<ContentBlock>) => {
    setContentBlocks(prev => prev.map((b, i) => i === index ? { ...b, ...updates } as ContentBlock : b));
  };

  const handleSave = async () => {
    if (!form.name || !form.name_bn) {
      toast.error('ইংরেজি ও বাংলা নাম দিতে হবে');
      return;
    }
    setSaving(true);
    try {
      const productData = {
        name: form.name,
        name_bn: form.name_bn,
        slug: form.slug || slugify(form.name),
        category_id: form.category_id || null,
        description_bn: contentBlocks.length > 0 ? JSON.stringify(contentBlocks) : null,
        moq_bn: form.moq_bn || null,
        is_active: form.is_active,
        is_featured: form.is_featured,
        is_featured_slide: form.is_featured_slide,
        sort_order: form.sort_order,
        price_text: form.price_text || null,
        original_price_text: form.original_price_text || null,
        price_unit_text: form.price_unit_text || null,
        discount_percentage: form.discount_percentage,
        sku: form.sku || null,
        meta_title: form.meta_title || null,
        meta_description: form.meta_description || null,
        meta_keywords: form.meta_keywords || null,
        og_image: form.og_image || (() => {
          const primary = images.find(i => i.is_primary);
          return primary?.image_url || images[0]?.image_url || null;
        })(),
      };

      let productId = id;

      if (isEditing) {
        const { error } = await supabase.from('products').update(productData).eq('id', id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from('products').insert(productData).select('id').single();
        if (error) throw error;
        productId = data.id;
      }

      // Save images
      if (isEditing) {
        await supabase.from('product_images').delete().eq('product_id', productId!);
      }
      if (images.length > 0) {
        await supabase.from('product_images').insert(
          images.map((img, idx) => ({
            product_id: productId!,
            image_url: img.image_url,
            alt_text: img.alt_text || null,
            is_primary: img.is_primary,
            sort_order: idx,
          }))
        );
      }

      // Cleanup stale related data on edit
      if (isEditing) {
        await supabase.from('product_specifications').delete().eq('product_id', productId!);
        await supabase.from('product_features').delete().eq('product_id', productId!);
        await supabase.from('product_sections').delete().eq('product_id', productId!);
      }

      // Save options (flatten groups)
      if (isEditing) {
        await supabase.from('product_options').delete().eq('product_id', productId!);
      }
      const flatOptions = optionGroups.flatMap((g, gi) =>
        g.values.map((v, vi) => ({
          product_id: productId!,
          option_group: g.group_name,
          option_value: v,
          sort_order: gi * 100 + vi,
        }))
      );
      if (flatOptions.length > 0) {
        await supabase.from('product_options').insert(flatOptions);
      }

      // Save features from textarea
      const featureLines = featuresText.split('\n').map(l => l.trim()).filter(Boolean);
      if (featureLines.length > 0) {
        await supabase.from('product_features').insert(
          featureLines.map((text, i) => ({
            product_id: productId!,
            feature_text: text,
            feature_text_bn: text,
            sort_order: i,
          }))
        );
      }

      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['admin-all-products-for-tree'] });
      toast.success(isEditing ? 'প্রোডাক্ট আপডেট হয়েছে' : 'নতুন প্রোডাক্ট তৈরি হয়েছে');
      navigate('/badmin/categories');
    } catch (err: any) {
      toast.error(err.message || 'সেভ ব্যর্থ হয়েছে');
    } finally {
      setSaving(false);
    }
  };

  const parentCategories = categories?.filter(c => !c.parent_category_id) || [];
  const getSubCategories = (parentId: string) => categories?.filter(c => c.parent_category_id === parentId) || [];

  if (isEditing && isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6 max-w-5xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate('/badmin/categories')}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-2xl font-bold text-foreground">
              {isEditing ? 'প্রোডাক্ট এডিট' : 'নতুন প্রোডাক্ট'}
            </h1>
          </div>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            সেভ করুন
          </Button>
        </div>

        <Tabs defaultValue="general" className="space-y-4">
          <TabsList className="flex flex-wrap h-auto gap-1">
            <TabsTrigger value="general">মূল তথ্য</TabsTrigger>
            <TabsTrigger value="pricing">মূল্য</TabsTrigger>
            <TabsTrigger value="images">ইমেজ ({images.length})</TabsTrigger>
            <TabsTrigger value="options">অপশন ({optionGroups.reduce((s, g) => s + g.values.length, 0)})</TabsTrigger>
            <TabsTrigger value="extra">অতিরিক্ত</TabsTrigger>
            <TabsTrigger value="seo">SEO</TabsTrigger>
          </TabsList>

          {/* Tab 1: General */}
          <TabsContent value="general">
            <Card>
              <CardHeader><CardTitle>মূল তথ্য</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>নাম (ইংরেজি) *</Label>
                  <Input value={form.name} onChange={e => updateField('name', e.target.value)} placeholder="English Name" />
                </div>
                <div className="space-y-2">
                  <Label>নাম (বাংলা) *</Label>
                  <Input value={form.name_bn} onChange={e => updateField('name_bn', e.target.value)} placeholder="বাংলা নাম" />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Slug (URL)</Label>
                    <label className="flex items-center gap-2 text-xs text-muted-foreground">
                      <input type="checkbox" checked={slugManual} onChange={e => setSlugManual(e.target.checked)} />
                      ম্যানুয়াল এডিট
                    </label>
                  </div>
                  <Input value={form.slug} onChange={e => updateField('slug', e.target.value)} disabled={!slugManual} placeholder="auto-generated-slug" />
                </div>
                <div className="space-y-2">
                  <Label>ক্যাটাগরি</Label>
                  <Select value={form.category_id} onValueChange={v => updateField('category_id', v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="ক্যাটাগরি সিলেক্ট করুন" />
                    </SelectTrigger>
                    <SelectContent>
                      {parentCategories.map(parent => {
                        const subs = getSubCategories(parent.id);
                        return [
                          <SelectItem key={parent.id} value={parent.id} className="font-semibold">
                            {parent.name_bn}
                          </SelectItem>,
                          ...subs.map(sub => (
                            <SelectItem key={sub.id} value={sub.id} className="pl-6">
                              ↳ {sub.name_bn}
                            </SelectItem>
                          )),
                        ];
                      })}
                    </SelectContent>
                  </Select>
                </div>

                {/* Block-based Description Editor */}
                <div className="space-y-2">
                  <Label>বিবরণ (ব্লক এডিটর)</Label>
                  <p className="text-xs text-muted-foreground">হেডিং, প্যারাগ্রাফ, টেবিল, ডিভাইডার, বোল্ড (**text**), রেড ([red]text[/red]) সবই ব্যবহার করুন</p>
                  <div className="space-y-3 border border-border rounded-lg p-3 bg-muted/20">
                    {contentBlocks.map((block, index) => (
                      <div key={index} className="border border-border rounded-lg p-3 space-y-2 bg-background">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-mono bg-muted px-2 py-0.5 rounded">{block.type}</span>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => moveBlock(index, 'up')} disabled={index === 0}>
                              <ArrowUp className="h-3 w-3" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => moveBlock(index, 'down')} disabled={index === contentBlocks.length - 1}>
                              <ArrowDown className="h-3 w-3" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => removeBlock(index)}>
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                        {renderProductBlockEditor(block, index, updateBlock)}
                      </div>
                    ))}
                    <Select onValueChange={addBlock}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="+ ব্লক যোগ করুন" />
                      </SelectTrigger>
                      <SelectContent>
                        {BLOCK_TYPES.map(bt => (
                          <SelectItem key={bt.value} value={bt.value}>{bt.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>নোটিশ / কলআউট</Label>
                  <p className="text-xs text-muted-foreground">MOQ, ডেলিভারি নোট, গুরুত্বপূর্ণ তথ্য — যা ইচ্ছা</p>
                  <Textarea value={form.moq_bn} onChange={e => updateField('moq_bn', e.target.value)} rows={3} placeholder="যা লিখবেন ঠিক তাই দেখাবে..." />
                </div>
                <div className="flex flex-wrap gap-6">
                  <div className="flex items-center gap-2">
                    <Switch checked={form.is_active} onCheckedChange={v => updateField('is_active', v)} />
                    <Label>Active</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch checked={form.is_featured} onCheckedChange={v => updateField('is_featured', v)} />
                    <Label>Featured (সার্চে আগে)</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch checked={form.is_featured_slide} onCheckedChange={v => updateField('is_featured_slide', v)} />
                    <Label>Featured Slide (হোমপেজ)</Label>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Sort Order</Label>
                  <Input type="number" value={form.sort_order} onChange={e => updateField('sort_order', parseInt(e.target.value) || 0)} className="w-32" />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab 2: Pricing */}
          <TabsContent value="pricing">
            <Card>
              <CardHeader><CardTitle>মূল্য তথ্য</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>দাম টেক্সট</Label>
                  <p className="text-xs text-muted-foreground">যা ইচ্ছা তাই লিখুন — ৳৮০০, ৳৫০০-৮০০, কল করুন ইত্যাদি</p>
                  <Input value={form.price_text} onChange={e => { const v = e.target.value; if (!v.trim()) { updateField('price_text', ''); } else { updateField('price_text', v.startsWith('৳') ? v : '৳' + v); } }} placeholder="৳৫০০-৮০০" />
                </div>
                <div className="space-y-2">
                  <Label>পুরানো দাম (কাটা দামে দেখাবে)</Label>
                  <Input value={form.original_price_text} onChange={e => { const v = e.target.value; if (!v.trim()) { updateField('original_price_text', ''); } else { updateField('original_price_text', v.startsWith('৳') ? v : '৳' + v); } }} placeholder="৳১০০০" />
                </div>
                <div className="space-y-2">
                  <Label>ইউনিট টেক্সট</Label>
                  <Input value={form.price_unit_text} onChange={e => updateField('price_unit_text', e.target.value)} placeholder="/৬০০ পিস, প্রতি স্কয়ার ফুট ইত্যাদি" />
                </div>
                {/* ── ডিসকাউন্ট সেকশন ── */}
                {(() => {
                  const extractNum = (t: string) => { const m = t.replace(/,/g, '').match(/\d+/); return m ? parseInt(m[0], 10) : null; };
                  const cur = form.price_text ? extractNum(form.price_text) : null;
                  const orig = form.original_price_text ? extractNum(form.original_price_text) : null;
                  const auto = cur && orig && orig > cur ? Math.round(((orig - cur) / orig) * 100) : null;
                  const isManual = form.discount_percentage != null && form.discount_percentage > 0;
                  const final_ = isManual ? form.discount_percentage : auto;
                  return (
                    <div className="space-y-3 border border-border rounded-lg p-4 bg-muted/20">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm font-semibold">ডিসকাউন্ট সেটিংস</Label>
                        {final_ != null && final_ > 0 && (
                          <span className="bg-red-500 text-white text-xs font-bold px-2.5 py-1 rounded-full">
                            {final_}% ছাড়
                          </span>
                        )}
                      </div>

                      {/* অটো প্রিভিউ */}
                      <div className="text-xs">
                        {auto != null ? (
                          <span className="inline-flex items-center gap-1.5 bg-green-500/15 text-green-700 dark:text-green-400 px-2.5 py-1 rounded-full font-medium">
                            ✓ অটো ক্যালকুলেশন: {auto}% ছাড় ({orig} → {cur})
                          </span>
                        ) : (
                          <span className="text-muted-foreground">অটো ডিসকাউন্ট: দাম ও পুরানো দাম দিলে অটো হিসাব হবে</span>
                        )}
                      </div>

                      {/* ম্যানুয়াল সুইচ */}
                      <div className="flex items-center gap-3">
                        <Switch
                          checked={isManual}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              updateField('discount_percentage', auto || 10);
                            } else {
                              updateField('discount_percentage', null);
                            }
                          }}
                        />
                        <Label className="text-sm">ম্যানুয়াল ওভাররাইড</Label>
                      </div>

                      {isManual && (
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            value={form.discount_percentage ?? ''}
                            onChange={e => updateField('discount_percentage', e.target.value ? Number(e.target.value) : null)}
                            className="w-28"
                            placeholder="যেমন: 20"
                            min={0}
                            max={100}
                          />
                          <span className="text-sm text-muted-foreground">%</span>
                        </div>
                      )}
                    </div>
                  );
                })()}
                <div className="space-y-2 mt-4">
                  <Label>ফিচার্স / বিশেষ তথ্য (প্রতি লাইনে একটি)</Label>
                  <p className="text-xs text-muted-foreground">প্রতি লাইনে একটি করে ফিচার লিখুন — যা ইচ্ছা তাই</p>
                  <Textarea value={featuresText} onChange={e => setFeaturesText(e.target.value)} rows={5} placeholder="উচ্চ মানের কাগজ&#10;ফুল কালার প্রিন্ট&#10;দ্রুত ডেলিভারি" />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab 3: Images — Upload based */}
          <TabsContent value="images">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>ইমেজ</CardTitle>
                  <Button size="sm" onClick={() => setImages(prev => [...prev, { image_url: '', alt_text: '', is_primary: prev.length === 0, sort_order: prev.length }])}>
                    <Plus className="h-4 w-4 mr-1" /> ইমেজ যোগ
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {images.length === 0 && <p className="text-muted-foreground text-sm">কোনো ইমেজ নেই। উপরে "ইমেজ যোগ" বাটনে ক্লিক করুন।</p>}
                {images.map((img, idx) => (
                  <div key={idx} className="p-3 border rounded-lg space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-muted-foreground">ইমেজ {idx + 1}</span>
                      <div className="flex gap-1">
                        <Button variant={img.is_primary ? 'default' : 'ghost'} size="icon" className="h-8 w-8" onClick={() => {
                          setImages(prev => prev.map((im, i) => ({ ...im, is_primary: i === idx })));
                        }} title="Primary">
                          <Star className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setImages(prev => prev.filter((_, i) => i !== idx))}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <ArticleImageUploader
                      value={img.image_url}
                      onChange={(url) => {
                        const next = [...images];
                        next[idx].image_url = url;
                        setImages(next);
                      }}
                      folder="products"
                      placeholder="প্রোডাক্ট ইমেজ আপলোড করুন"
                      aspectRatio="square"
                      maxSizeMB={5}
                    />
                    <Input value={img.alt_text} onChange={e => {
                      const next = [...images]; next[idx].alt_text = e.target.value; setImages(next);
                    }} placeholder="Alt text (SEO এর জন্য)" className="text-xs" />
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab 4: Options — Group-based */}
          <TabsContent value="options">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>অপশন</CardTitle>
                  <Button size="sm" onClick={() => setOptionGroups(prev => [...prev, { group_name: '', values: [''] }])}>
                    <Plus className="h-4 w-4 mr-1" /> গ্রুপ যোগ
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {optionGroups.length === 0 && <p className="text-muted-foreground text-sm">কোনো অপশন গ্রুপ নেই।</p>}
                {optionGroups.map((group, gi) => (
                  <div key={gi} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="flex-1 space-y-2">
                        <Label className="text-xs font-bold">গ্রুপ নাম</Label>
                        <Input
                          value={group.group_name}
                          onChange={e => {
                            const next = [...optionGroups];
                            next[gi].group_name = e.target.value;
                            setOptionGroups(next);
                          }}
                          placeholder="যেমন: সাইজ, কালার, পেপার টাইপ"
                        />
                      </div>
                      <Button variant="ghost" size="icon" className="text-destructive mt-6" onClick={() => setOptionGroups(prev => prev.filter((_, i) => i !== gi))}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="space-y-2 pl-3 border-l-2 border-primary/20">
                      <Label className="text-xs text-muted-foreground">ভ্যালু সমূহ</Label>
                      {group.values.map((val, vi) => (
                        <div key={vi} className="flex gap-2">
                          <Input
                            value={val}
                            onChange={e => {
                              const next = [...optionGroups];
                              next[gi].values[vi] = e.target.value;
                              setOptionGroups(next);
                            }}
                            placeholder={`ভ্যালু ${vi + 1}`}
                          />
                          <Button variant="ghost" size="icon" className="h-10 w-10 text-destructive shrink-0" onClick={() => {
                            const next = [...optionGroups];
                            next[gi].values = next[gi].values.filter((_, i) => i !== vi);
                            setOptionGroups(next);
                          }}>
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                      <Button variant="outline" size="sm" onClick={() => {
                        const next = [...optionGroups];
                        next[gi].values.push('');
                        setOptionGroups(next);
                      }}>
                        <Plus className="h-3 w-3 mr-1" /> ভ্যালু যোগ
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab 5: Extra */}
          <TabsContent value="extra">
            <Card>
              <CardHeader><CardTitle>অতিরিক্ত তথ্য</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>SKU (কোড)</Label>
                  <Input value={form.sku} onChange={e => updateField('sku', e.target.value)} placeholder="প্রোডাক্ট কোড" />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab 6: SEO */}
          <TabsContent value="seo">
            <Card>
              <CardHeader><CardTitle>SEO তথ্য</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Meta Title</Label>
                  <Input value={form.meta_title} onChange={e => updateField('meta_title', e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Meta Description</Label>
                  <Textarea value={form.meta_description} onChange={e => updateField('meta_description', e.target.value)} rows={3} />
                </div>
                <div className="space-y-2">
                  <Label>Meta Keywords</Label>
                  <Input value={form.meta_keywords} onChange={e => updateField('meta_keywords', e.target.value)} placeholder="comma separated" />
                </div>
                <div className="space-y-2">
                  <Label>OG Image</Label>
                  <p className="text-xs text-muted-foreground">
                    ★ Primary ইমেজ অটোমেটিক OG Image হিসেবে ব্যবহৃত হবে। আলাদা আপলোড করলে সেটি অগ্রাধিকার পাবে।
                  </p>
                  <ArticleImageUploader
                    value={form.og_image}
                    onChange={(url) => updateField('og_image', url)}
                    folder="og"
                    placeholder="OG ইমেজ আপলোড করুন (ঐচ্ছিক)"
                    aspectRatio="video"
                    maxSizeMB={2}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}

// Block editor for product description
function renderProductBlockEditor(block: ContentBlock, index: number, updateBlock: (i: number, u: Partial<ContentBlock>) => void) {
  switch (block.type) {
    case 'text':
      return <Textarea value={block.content} onChange={e => updateBlock(index, { content: e.target.value })} placeholder="টেক্সট লিখুন... (**বোল্ড**, [red]লাল[/red])" rows={4} />;
    case 'heading':
      return (
        <div className="space-y-2">
          <Select value={String(block.level)} onValueChange={v => updateBlock(index, { level: Number(v) as 2 | 3 })}>
            <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="2">H2</SelectItem>
              <SelectItem value="3">H3</SelectItem>
            </SelectContent>
          </Select>
          <Input value={block.text} onChange={e => updateBlock(index, { text: e.target.value })} placeholder="হেডিং টেক্সট" />
        </div>
      );
    case 'list':
      return (
        <div className="space-y-2">
          <Select value={block.style} onValueChange={v => updateBlock(index, { style: v as 'bullet' | 'numbered' })}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="bullet">বুলেট</SelectItem>
              <SelectItem value="numbered">নম্বর</SelectItem>
            </SelectContent>
          </Select>
          {block.items.map((item, i) => (
            <div key={i} className="flex gap-2">
              <Input value={item} onChange={e => {
                const newItems = [...block.items]; newItems[i] = e.target.value;
                updateBlock(index, { items: newItems });
              }} placeholder={`আইটেম ${i + 1}`} />
              <Button variant="ghost" size="icon" className="h-10 w-10 text-destructive" onClick={() => {
                updateBlock(index, { items: block.items.filter((_, j) => j !== i) });
              }}><Trash2 className="h-3 w-3" /></Button>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => updateBlock(index, { items: [...block.items, ''] })}>
            <Plus className="h-3 w-3 mr-1" />আইটেম যোগ
          </Button>
        </div>
      );
    case 'table':
      return (
        <div className="space-y-2 overflow-x-auto">
          <div className="flex gap-2">
            {block.headers.map((h, i) => (
              <Input key={i} value={h} onChange={e => {
                const nh = [...block.headers]; nh[i] = e.target.value;
                updateBlock(index, { headers: nh });
              }} placeholder={`হেডার ${i + 1}`} className="min-w-[120px]" />
            ))}
            <Button variant="outline" size="sm" onClick={() => {
              updateBlock(index, { headers: [...block.headers, ''], rows: block.rows.map(r => [...r, '']) });
            }}><Plus className="h-3 w-3" /></Button>
          </div>
          {block.rows.map((row, ri) => (
            <div key={ri} className="flex gap-2">
              {row.map((cell, ci) => (
                <Input key={ci} value={cell} onChange={e => {
                  const nr = block.rows.map((r, i) => i === ri ? r.map((c, j) => j === ci ? e.target.value : c) : r);
                  updateBlock(index, { rows: nr });
                }} className="min-w-[120px]" />
              ))}
              <Button variant="ghost" size="icon" className="text-destructive" onClick={() => {
                updateBlock(index, { rows: block.rows.filter((_, i) => i !== ri) });
              }}><Trash2 className="h-3 w-3" /></Button>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => {
            updateBlock(index, { rows: [...block.rows, block.headers.map(() => '')] });
          }}><Plus className="h-3 w-3 mr-1" />সারি যোগ</Button>
        </div>
      );
    case 'callout':
      return (
        <div className="space-y-2">
          <Select value={block.variant} onValueChange={v => updateBlock(index, { variant: v as 'info' | 'warning' | 'tip' })}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="info">তথ্য</SelectItem>
              <SelectItem value="warning">সতর্কতা</SelectItem>
              <SelectItem value="tip">টিপ</SelectItem>
            </SelectContent>
          </Select>
          <Input value={block.title || ''} onChange={e => updateBlock(index, { title: e.target.value })} placeholder="শিরোনাম (ঐচ্ছিক)" />
          <Textarea value={block.content} onChange={e => updateBlock(index, { content: e.target.value })} placeholder="কন্টেন্ট" rows={3} />
        </div>
      );
    case 'divider':
      return (
        <Select value={block.style || 'solid'} onValueChange={v => updateBlock(index, { style: v as 'solid' | 'dashed' | 'dotted' })}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="solid">সলিড</SelectItem>
            <SelectItem value="dashed">ড্যাশড</SelectItem>
            <SelectItem value="dotted">ডটেড</SelectItem>
          </SelectContent>
        </Select>
      );
    case 'image':
      return (
        <div className="space-y-2">
          <ArticleImageUploader value={block.url} onChange={url => updateBlock(index, { url })} folder="product-content" placeholder="ইমেজ আপলোড" />
          <Input value={block.caption || ''} onChange={e => updateBlock(index, { caption: e.target.value })} placeholder="ক্যাপশন" />
        </div>
      );
    case 'specs': {
      const specsBlock = block as any;
      const items: Array<{ name: string; value: string }> = specsBlock.items || [{ name: '', value: '' }];
      return (
        <div className="space-y-2">
          <Input value={specsBlock.title || ''} onChange={e => updateBlock(index, { title: e.target.value } as any)} placeholder="শিরোনাম (ঐচ্ছিক, যেমন: স্পেসিফিকেশন)" />
          {items.map((item: { name: string; value: string }, i: number) => (
            <div key={i} className="flex gap-2">
              <Input value={item.name} onChange={e => {
                const newItems = [...items]; newItems[i] = { ...newItems[i], name: e.target.value };
                updateBlock(index, { items: newItems } as any);
              }} placeholder="নাম (যেমন: সাইজ)" className="flex-1" />
              <Input value={item.value} onChange={e => {
                const newItems = [...items]; newItems[i] = { ...newItems[i], value: e.target.value };
                updateBlock(index, { items: newItems } as any);
              }} placeholder="মান (যেমন: ৩.৫ x ২ ইঞ্চি)" className="flex-1" />
              <Button variant="ghost" size="icon" className="h-10 w-10 text-destructive shrink-0" onClick={() => {
                updateBlock(index, { items: items.filter((_: any, j: number) => j !== i) } as any);
              }}><Trash2 className="h-3 w-3" /></Button>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => updateBlock(index, { items: [...items, { name: '', value: '' }] } as any)}>
            <Plus className="h-3 w-3 mr-1" />সারি যোগ
          </Button>
        </div>
      );
    }
    default:
      return <p className="text-sm text-muted-foreground">Unknown block type</p>;
  }
}
