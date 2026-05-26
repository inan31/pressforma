import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Save, Plus, Trash2, ArrowUp, ArrowDown, Sparkles, X, Loader2, Globe, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import ArticleImageUploader from '@/components/admin/ArticleImageUploader';
import AIFormatterModal from '@/components/admin/AIFormatterModal';
import type { ContentBlock, BlogContentData } from '@/types/contentBlocks';

const BLOCK_TYPES = [
  { value: 'text', label: 'টেক্সট' },
  { value: 'heading', label: 'হেডিং' },
  { value: 'list', label: 'তালিকা' },
  { value: 'steps', label: 'ধাপসমূহ' },
  { value: 'callout', label: 'কলআউট' },
  { value: 'table', label: 'টেবিল' },
  { value: 'quote', label: 'উদ্ধৃতি' },
  { value: 'link', label: 'লিংক' },
  { value: 'divider', label: 'ডিভাইডার' },
  { value: 'mcq', label: 'MCQ' },
  { value: 'image', label: 'ইমেজ' },
  { value: 'video', label: 'ভিডিও (YouTube)' },
  { value: 'external_video', label: 'এক্সটার্নাল ভিডিও' },
];

const createEmptyBlock = (type: string): ContentBlock => {
  switch (type) {
    case 'text': return { type: 'text', content: '' };
    case 'heading': return { type: 'heading', level: 2, text: '' };
    case 'list': return { type: 'list', style: 'bullet', items: [''] };
    case 'steps': return { type: 'steps', steps: [{ title: '', description: '' }] };
    case 'callout': return { type: 'callout', variant: 'info', content: '', title: '' };
    case 'table': return { type: 'table', headers: ['', ''], rows: [['', '']] };
    case 'quote': return { type: 'quote', content: '', author: '' };
    case 'link': return { type: 'link', url: '', text: '' };
    case 'divider': return { type: 'divider', style: 'solid' };
    case 'mcq': return { type: 'mcq', question: '', options: ['', '', '', ''], correctIndex: 0 };
    case 'image': return { type: 'image', url: '', caption: '' };
    case 'video': return { type: 'video', url: '', caption: '' };
    case 'external_video': return { type: 'external_video', url: '', platform: 'mp4', caption: '' };
    default: return { type: 'text', content: '' };
  }
};

interface Source {
  title: string;
  description?: string;
  url: string;
}

interface Hub {
  id: string;
  title_bn: string;
}

const ArticleEditor = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = !!id;

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  // Basic fields
  const [title, setTitle] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [slug, setSlug] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [_category, setCategory] = useState(''); // kept for backward compat on load
  const [excerptBn, setExcerptBn] = useState('');
  // Content blocks
  const [contentBlocks, setContentBlocks] = useState<ContentBlock[]>([]);
  // Filter tags
  const [filterTags, setFilterTags] = useState<string[]>([]);
  const [newTagInput, setNewTagInput] = useState('');
  const [allExistingTags, setAllExistingTags] = useState<string[]>([]);

  // Sources
  const [sources, setSources] = useState<Source[]>([]);

  // Publish settings
  const [isPublished, setIsPublished] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [showInRecent, setShowInRecent] = useState(true);
  const [isPopular, setIsPopular] = useState(false);
  const [publishDate, setPublishDate] = useState('');

  // Featured image
  const [featuredImage, setFeaturedImage] = useState('');
  const [featuredImageCaption, setFeaturedImageCaption] = useState('');

  // Author
  const [authorName, setAuthorName] = useState('BekarJobs Desk');
  const [authorRole, setAuthorRole] = useState('কন্টেন্ট টিম');
  const [authorAvatar, setAuthorAvatar] = useState('');
  const [authorBio, setAuthorBio] = useState('');

  // SEO
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [metaKeywords, setMetaKeywords] = useState('');
  const [featuredImageAlt, setFeaturedImageAlt] = useState('');
  const [noindex, setNoindex] = useState(false);

  useEffect(() => {
    if (isEditing) fetchArticle();
    fetchExistingTags();
  }, [id]);

  const fetchExistingTags = async () => {
    try {
      const { data } = await supabase
        .from('site_settings')
        .select('value')
        .eq('key', 'blog_hub_filter_tags')
        .maybeSingle();
      if (data?.value) {
        const parsed = JSON.parse(data.value);
        if (Array.isArray(parsed)) setAllExistingTags(parsed);
      }
    } catch {}
  };

  const fetchArticle = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('blog_posts')
        .select('*')
        .eq('id', id!)
        .single();
      if (error) throw error;
      if (!data) throw new Error('Article not found');

      setTitle(data.title || '');
      setTitleBn(data.title_bn || '');
      setSlug(data.slug || '');
      setCategory(data.category || '');
      setExcerptBn(data.excerpt_bn || '');
      setIsPublished(data.is_published ?? false);
      setIsFeatured((data as any).is_featured ?? false);
      setShowInRecent((data as any).show_in_recent ?? true);
      setIsPopular((data as any).is_popular ?? false);
      setFeaturedImage(data.featured_image || '');
      setAuthorName(data.author_name || 'BekarJobs Desk');
      setMetaTitle(data.meta_title || '');
      setMetaDescription(data.meta_description || '');
      setMetaKeywords(data.meta_keywords || '');
      if (data.published_at) setPublishDate(data.published_at.split('T')[0]);
      if (data.published_at) setPublishDate(data.published_at.split('T')[0]);

      // Parse content_bn JSON
      if (data.content_bn) {
        try {
          const parsed: BlogContentData = JSON.parse(data.content_bn);
          setContentBlocks(parsed.content_blocks || []);
          setSubtitle(parsed.subtitle || '');
          setAuthorBio(parsed.author_bio || '');
          setFeaturedImageCaption(parsed.featured_image_caption || '');
          setSources(parsed.sources || []);
          setFilterTags(parsed.filter_tags || []);
        } catch {
          setContentBlocks([]);
        }
      }
    } catch (error: any) {
      toast.error('আর্টিকেল লোড করতে সমস্যা হয়েছে');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const generateSlug = (text: string) => {
    return text
      .toLowerCase()
      .replace(/[^\u0980-\u09FFa-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  };

  const handleTitleBnChange = (value: string) => {
    setTitleBn(value);
    if (!isEditing || !slug) {
      setSlug(generateSlug(value));
    }
  };

  const handleSave = async () => {
    if (!titleBn.trim()) { toast.error('শিরোনাম দিন'); return; }
    if (!slug.trim()) { toast.error('স্লাগ দিন'); return; }

    setSaving(true);
    try {
      const contentData: BlogContentData = {
        subtitle,
        filter_tags: filterTags,
        author_bio: authorBio,
        featured_image_caption: featuredImageCaption,
        sources,
        content_blocks: contentBlocks,
        table_of_contents: contentBlocks
          .filter(b => b.type === 'heading')
          .map((b, i) => ({
            id: `heading-${i}`,
            title: (b as any).text || ''
          })),
      };

      const articleData = {
        title: title || titleBn,
        title_bn: titleBn,
        slug,
        excerpt_bn: excerptBn,
        content_bn: JSON.stringify(contentData),
        is_published: isPublished,
        is_featured: isFeatured,
        show_in_recent: showInRecent,
        is_popular: isPopular,
        featured_image: featuredImage,
        author_name: authorName,
        meta_title: metaTitle,
        meta_description: metaDescription,
        meta_keywords: metaKeywords,
        updated_at: new Date().toISOString(),
        ...(publishDate ? { published_at: new Date(publishDate).toISOString() } : (isPublished && !isEditing ? { published_at: new Date().toISOString() } : {})),
      };

      let error;
      if (isEditing) {
        ({ error } = await supabase.from('blog_posts').update(articleData).eq('id', id!));
      } else {
        // Get max sort_order so new article goes to the end
        const { data: maxData } = await supabase
          .from('blog_posts')
          .select('sort_order')
          .order('sort_order', { ascending: false })
          .limit(1)
          .maybeSingle();
        const nextSortOrder = (maxData?.sort_order ?? -1) + 1;
        ({ error } = await supabase.from('blog_posts').insert({ ...articleData, sort_order: nextSortOrder }));
      }

      if (error) throw error;
      toast.success(isEditing ? 'আর্টিকেল আপডেট হয়েছে!' : 'আর্টিকেল তৈরি হয়েছে!');
      navigate('/badmin/articles');
    } catch (error: any) {
      console.error('Save error:', error);
      toast.error(error.message || 'সেভ করতে সমস্যা হয়েছে');
    } finally {
      setSaving(false);
    }
  };

  // Block operations
  const addBlock = (type: string) => {
    setContentBlocks([...contentBlocks, createEmptyBlock(type)]);
  };

  const removeBlock = (index: number) => {
    setContentBlocks(contentBlocks.filter((_, i) => i !== index));
  };

  const moveBlock = (index: number, direction: 'up' | 'down') => {
    const newBlocks = [...contentBlocks];
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= newBlocks.length) return;
    [newBlocks[index], newBlocks[swapIndex]] = [newBlocks[swapIndex], newBlocks[index]];
    setContentBlocks(newBlocks);
  };

  const updateBlock = (index: number, updates: Partial<ContentBlock>) => {
    setContentBlocks(contentBlocks.map((b, i) => i === index ? { ...b, ...updates } as ContentBlock : b));
  };

  // Source operations
  const addSource = () => {
    setSources([...sources, { title: '', url: '' }]);
  };

  const updateSource = (index: number, updates: Partial<Source>) => {
    setSources(sources.map((s, i) => i === index ? { ...s, ...updates } : s));
  };

  const removeSource = (index: number) => {
    setSources(sources.filter((_, i) => i !== index));
  };

  const handleAIFormat = (blocks: ContentBlock[]) => {
    setContentBlocks([...contentBlocks, ...blocks]);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate('/badmin/articles')}>
            <ArrowLeft className="h-4 w-4 mr-1" />ফিরে যান
          </Button>
          <h1 className="text-2xl font-bold text-foreground">
            {isEditing ? 'আর্টিকেল সম্পাদনা' : 'নতুন আর্টিকেল লিখুন'}
          </h1>
        </div>
        <Button onClick={handleSave} disabled={saving} className="bg-primary">
          {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
          সেভ করুন
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - 2/3 */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Info */}
          <Card>
            <CardHeader><CardTitle>বেসিক তথ্য</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>টাইটেল</Label>
                <Input value={titleBn} onChange={e => handleTitleBnChange(e.target.value)} placeholder="আর্টিকেলের শিরোনাম" />
              </div>
              <div className="space-y-2">
                <Label>Slug (URL)</Label>
                <Input value={slug} onChange={e => setSlug(e.target.value)} placeholder="article-slug" />
              </div>
              <div className="space-y-2">
                <Label>সাবটাইটেল</Label>
                <Input value={subtitle} onChange={e => setSubtitle(e.target.value)} placeholder="সাবটাইটেল (ঐচ্ছিক)" />
              </div>
            </CardContent>
          </Card>

          {/* Content Blocks */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>কন্টেন্ট</CardTitle>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setAiModalOpen(true)} className="text-purple-600 border-purple-300 hover:bg-purple-50">
                    <Sparkles className="h-4 w-4 mr-1" />AI দিয়ে ফরম্যাট
                  </Button>
                  <Select onValueChange={addBlock}>
                    <SelectTrigger className="w-[160px]">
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
            </CardHeader>
            <CardContent className="space-y-4">
              {contentBlocks.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p>কোনো কন্টেন্ট নেই</p>
                  <p className="text-sm">উপরের 'ব্লক যোগ করুন' থেকে কন্টেন্ট যোগ করুন</p>
                </div>
              ) : (
                contentBlocks.map((block, index) => (
                  <div key={index} className="border border-border rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono bg-muted px-2 py-1 rounded">{block.type}</span>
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
                    {renderBlockEditor(block, index, updateBlock)}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Sources */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>তথ্যসূত্র</CardTitle>
                <Button variant="outline" size="sm" onClick={addSource}><Plus className="h-4 w-4 mr-1" />যোগ করুন</Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {sources.length === 0 ? (
                <p className="text-center text-muted-foreground py-4">কোনো তথ্যসূত্র নেই</p>
              ) : (
                sources.map((source, index) => (
                  <div key={index} className="flex gap-2 items-start">
                    <div className="flex-1 space-y-2">
                      <Input value={source.title} onChange={e => updateSource(index, { title: e.target.value })} placeholder="শিরোনাম" />
                      <Input value={source.url} onChange={e => updateSource(index, { url: e.target.value })} placeholder="URL" />
                    </div>
                    <Button variant="ghost" size="icon" className="text-destructive mt-1" onClick={() => removeSource(index)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column - 1/3 */}
        <div className="space-y-6">
          {/* Publish Settings */}
          <Card>
            <CardHeader><CardTitle>পাবলিশ সেটিংস</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>পাবলিশ করুন</Label>
                  <p className="text-xs text-muted-foreground">লাইভ করুন</p>
                </div>
                <Switch checked={isPublished} onCheckedChange={setIsPublished} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>ফিচার্ড</Label>
                  <p className="text-xs text-muted-foreground">হাইলাইট করুন</p>
                </div>
                <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>সাম্প্রতিক</Label>
                  <p className="text-xs text-muted-foreground">Recent এ দেখান</p>
                </div>
                <Switch checked={showInRecent} onCheckedChange={setShowInRecent} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>জনপ্রিয়</Label>
                  <p className="text-xs text-muted-foreground">Popular এ দেখান</p>
                </div>
                <Switch checked={isPopular} onCheckedChange={setIsPopular} />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1">📅 পাবলিশ তারিখ</Label>
                <Input type="date" value={publishDate} onChange={e => setPublishDate(e.target.value)} />
                <p className="text-xs text-muted-foreground">খালি রাখলে পাবলিশের সময় আজকের তারিখ হবে</p>
              </div>
            </CardContent>
          </Card>

          {/* Filter Tags */}
          <Card>
            <CardHeader><CardTitle>ফিল্টার ট্যাগ</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Input
                  value={newTagInput}
                  onChange={e => setNewTagInput(e.target.value)}
                  placeholder="নতুন ট্যাগ লিখুন"
                  onKeyDown={e => {
                    if (e.key === 'Enter' && newTagInput.trim()) {
                      e.preventDefault();
                      if (!filterTags.includes(newTagInput.trim())) {
                        setFilterTags([...filterTags, newTagInput.trim()]);
                      }
                      setNewTagInput('');
                    }
                  }}
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (newTagInput.trim() && !filterTags.includes(newTagInput.trim())) {
                      setFilterTags([...filterTags, newTagInput.trim()]);
                    }
                    setNewTagInput('');
                  }}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {filterTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {filterTags.map((tag, i) => (
                    <span key={i} className="inline-flex items-center gap-1 bg-primary/10 text-primary text-xs font-medium px-2.5 py-1 rounded-full">
                      {tag}
                      <button onClick={() => setFilterTags(filterTags.filter((_, idx) => idx !== i))} className="hover:text-destructive">
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              {allExistingTags.filter(t => !filterTags.includes(t)).length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1.5">হাব ফিল্টার ট্যাগ থেকে বাছুন:</p>
                  <div className="flex flex-wrap gap-1">
                    {allExistingTags.filter(t => !filterTags.includes(t)).map(tag => (
                      <button
                        key={tag}
                        onClick={() => setFilterTags([...filterTags, tag])}
                        className="text-xs px-2 py-0.5 rounded-full border border-border hover:bg-muted transition-colors"
                      >
                        + {tag}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Featured Image */}
          <Card className={!featuredImage ? 'border-yellow-400' : ''}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>ফিচার্ড ইমেজ</CardTitle>
                {!featuredImage && (
                  <span className="text-xs text-yellow-600 flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3" />OG Image নেই
                  </span>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {!featuredImage && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm">
                  <p className="font-medium text-yellow-800 flex items-center gap-1">
                    <AlertTriangle className="h-4 w-4" />Featured Image ছাড়া:
                  </p>
                  <ul className="list-disc list-inside text-yellow-700 text-xs mt-1 space-y-0.5">
                    <li>Facebook/WhatsApp share এ Hub এর OG image দেখাবে</li>
                    <li>Article এর unique image থাকবে না</li>
                    <li>SEO ranking এ negative impact হতে পারে</li>
                  </ul>
                </div>
              )}
              <ArticleImageUploader 
                value={featuredImage} 
                onChange={setFeaturedImage} 
                folder="featured" 
                placeholder="ফিচার্ড ইমেজ আপলোড করুন (OG Image এর জন্য প্রুত্বপূর্ণ)" 
              />
              <Input value={featuredImageCaption} onChange={e => setFeaturedImageCaption(e.target.value)} placeholder="ইমেজ ক্যাপশন" />
            </CardContent>
          </Card>

          {/* Author */}
          <Card>
            <CardHeader><CardTitle>লেখক</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <Input value={authorName} onChange={e => setAuthorName(e.target.value)} placeholder="লেখকের নাম" />
              <Input value={authorRole} onChange={e => setAuthorRole(e.target.value)} placeholder="কন্টেন্ট টিম" />
              <div className="space-y-2">
                <Label>লেখকের ছবি</Label>
                <ArticleImageUploader 
                  value={authorAvatar} 
                  onChange={setAuthorAvatar} 
                  folder="authors" 
                  placeholder="লেখকের ছবি আপলোড করুন"
                  aspectRatio="square"
                />
              </div>
              <div className="space-y-2">
                <Label>বায়ো</Label>
                <Textarea value={authorBio} onChange={e => setAuthorBio(e.target.value)} placeholder="লেখকের সংক্ষিপ্ত পরিচয়" rows={3} />
              </div>
            </CardContent>
          </Card>

          {/* SEO */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5" />SEO সেটিংস
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <Label>Meta Title (ঐচ্ছিক)</Label>
                <Input value={metaTitle} onChange={e => setMetaTitle(e.target.value)} placeholder="খালি থাকলে আর্টিকেল টাইটেল ব্যবহার হবে" />
                <p className="text-xs text-muted-foreground">সর্বোচ্চ ৬০ অক্ষর</p>
              </div>
              <div className="space-y-2">
                <Label>Meta Description</Label>
                <Textarea value={metaDescription} onChange={e => setMetaDescription(e.target.value)} placeholder="সংক্ষিপ্ত বিবরণ (সার্চ রেজাল্টে দেখাবে)" rows={3} />
                <p className="text-xs text-muted-foreground">সর্বোচ্চ ১৬০ অক্ষর</p>
              </div>
              <div className="space-y-2">
                <Label>Focus Keyword</Label>
                <Input value={metaKeywords} onChange={e => setMetaKeywords(e.target.value)} placeholder="প্রধান কীওয়ার্ড" />
              </div>
              <div className="space-y-2">
                <Label>Featured Image Alt Text</Label>
                <Input value={featuredImageAlt} onChange={e => setFeaturedImageAlt(e.target.value)} placeholder="ইমেজের বিবরণ (SEO এর জন্য গুরুত্বপূর্ণ)" />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>Noindex</Label>
                  <p className="text-xs text-muted-foreground">সার্চ থেকে hide করুন</p>
                </div>
                <Switch checked={noindex} onCheckedChange={setNoindex} />
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-700">
                <p className="font-medium flex items-center gap-1">💡 OG Image সম্পর্কে</p>
                <p className="mt-1">Featured Image স্বয়ংক্রিয়ভাবে OG Image হিসাবে ব্যবহার হবে। Facebook/WhatsApp এ শেয়ার করলে এই ছবি দেখাবে।</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <AIFormatterModal open={aiModalOpen} onClose={() => setAiModalOpen(false)} onFormat={handleAIFormat} />
    </div>
  );
};

// Block editor renderer
function renderBlockEditor(block: ContentBlock, index: number, updateBlock: (i: number, u: Partial<ContentBlock>) => void) {
  switch (block.type) {
    case 'text':
      return <Textarea value={block.content} onChange={e => updateBlock(index, { content: e.target.value })} placeholder="টেক্সট লিখুন..." rows={4} />;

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
                const newItems = [...block.items];
                newItems[i] = e.target.value;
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

    case 'steps':
      return (
        <div className="space-y-3">
          {block.steps.map((step, i) => (
            <div key={i} className="border border-border rounded p-3 space-y-2">
              <div className="flex gap-2">
                <Input value={step.title} onChange={e => {
                  const newSteps = [...block.steps];
                  newSteps[i] = { ...newSteps[i], title: e.target.value };
                  updateBlock(index, { steps: newSteps });
                }} placeholder={`ধাপ ${i + 1} শিরোনাম`} className="flex-1" />
                <Button variant="ghost" size="icon" className="text-destructive" onClick={() => {
                  updateBlock(index, { steps: block.steps.filter((_, j) => j !== i) });
                }}><Trash2 className="h-3 w-3" /></Button>
              </div>
              <Textarea value={step.description || ''} onChange={e => {
                const newSteps = [...block.steps];
                newSteps[i] = { ...newSteps[i], description: e.target.value };
                updateBlock(index, { steps: newSteps });
              }} placeholder="বিবরণ (ঐচ্ছিক)" rows={2} />
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => updateBlock(index, { steps: [...block.steps, { title: '', description: '' }] })}>
            <Plus className="h-3 w-3 mr-1" />ধাপ যোগ
          </Button>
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

    case 'table':
      return (
        <div className="space-y-2 overflow-x-auto">
          <div className="flex gap-2">
            {block.headers.map((h, i) => (
              <Input key={i} value={h} onChange={e => {
                const newHeaders = [...block.headers];
                newHeaders[i] = e.target.value;
                updateBlock(index, { headers: newHeaders });
              }} placeholder={`হেডার ${i + 1}`} className="min-w-[120px]" />
            ))}
            <Button variant="outline" size="sm" onClick={() => {
              updateBlock(index, {
                headers: [...block.headers, ''],
                rows: block.rows.map(r => [...r, ''])
              });
            }}><Plus className="h-3 w-3" /></Button>
          </div>
          {block.rows.map((row, ri) => (
            <div key={ri} className="flex gap-2">
              {row.map((cell, ci) => (
                <Input key={ci} value={cell} onChange={e => {
                  const newRows = block.rows.map((r, i) => i === ri ? r.map((c, j) => j === ci ? e.target.value : c) : r);
                  updateBlock(index, { rows: newRows });
                }} placeholder="" className="min-w-[120px]" />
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

    case 'quote':
      return (
        <div className="space-y-2">
          <Textarea value={block.content} onChange={e => updateBlock(index, { content: e.target.value })} placeholder="উদ্ধৃতি" rows={3} />
          <Input value={block.author || ''} onChange={e => updateBlock(index, { author: e.target.value })} placeholder="লেখক (ঐচ্ছিক)" />
        </div>
      );

    case 'link':
      return (
        <div className="space-y-2">
          <Input value={block.url} onChange={e => updateBlock(index, { url: e.target.value })} placeholder="URL" />
          <Input value={block.text} onChange={e => updateBlock(index, { text: e.target.value })} placeholder="লিংক টেক্সট" />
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

    case 'mcq':
      return (
        <div className="space-y-2">
          <Input value={block.question} onChange={e => updateBlock(index, { question: e.target.value })} placeholder="প্রশ্ন" />
          {block.options.map((opt, i) => (
            <div key={i} className="flex gap-2 items-center">
              <input type="radio" name={`mcq-${index}`} checked={block.correctIndex === i}
                onChange={() => updateBlock(index, { correctIndex: i })} />
              <Input value={opt} onChange={e => {
                const newOpts = [...block.options];
                newOpts[i] = e.target.value;
                updateBlock(index, { options: newOpts });
              }} placeholder={`অপশন ${i + 1}`} className="flex-1" />
            </div>
          ))}
        </div>
      );

    case 'image':
      return (
        <div className="space-y-2">
          <ArticleImageUploader value={block.url} onChange={url => updateBlock(index, { url })} folder="content" />
          <Input value={block.caption || ''} onChange={e => updateBlock(index, { caption: e.target.value })} placeholder="ক্যাপশন" />
        </div>
      );

    case 'video':
      return (
        <div className="space-y-2">
          <Input value={block.url} onChange={e => updateBlock(index, { url: e.target.value })} placeholder="YouTube URL" />
          <Input value={block.caption || ''} onChange={e => updateBlock(index, { caption: e.target.value })} placeholder="ক্যাপশন" />
        </div>
      );

    case 'external_video':
      return (
        <div className="space-y-2">
          <Input value={block.url} onChange={e => updateBlock(index, { url: e.target.value })} placeholder="ভিডিও URL" />
          <Select value={block.platform} onValueChange={v => updateBlock(index, { platform: v as any })}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="mp4">MP4</SelectItem>
              <SelectItem value="facebook">Facebook</SelectItem>
              <SelectItem value="vimeo">Vimeo</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
          <Input value={block.caption || ''} onChange={e => updateBlock(index, { caption: e.target.value })} placeholder="ক্যাপশন" />
        </div>
      );

    default:
      return <p className="text-sm text-muted-foreground">Unknown block type</p>;
  }
}

export default ArticleEditor;
