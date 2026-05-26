import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Edit, Trash2, Search, Eye, EyeOff, ChevronLeft, ChevronRight, ArrowUp, ArrowDown } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface Article {
  id: string;
  title: string;
  title_bn: string;
  slug: string;
  category: string | null;
  hub_id: string | null;
  hub_ids: string[] | null;
  is_published: boolean | null;
  is_featured: boolean | null;
  show_in_recent: boolean | null;
  is_popular: boolean | null;
  created_at: string | null;
  sort_order: number | null;
}

const ITEMS_PER_PAGE = 20;

const ArticlesManagement = () => {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteArticle, setDeleteArticle] = useState<Article | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => { fetchArticles(); }, []);

  const fetchArticles = async () => {
    try {
      const { data, error } = await supabase
        .from('blog_posts')
        .select('id, title, title_bn, slug, category, hub_id, hub_ids, is_published, is_featured, show_in_recent, is_popular, created_at, sort_order')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false });
      if (error) throw error;
      setArticles((data as Article[]) || []);
    } catch (error) {
      console.error('Error fetching articles:', error);
      toast.error('আর্টিকেল লোড করতে সমস্যা হয়েছে');
    } finally { setLoading(false); }
  };


  const handleDelete = async () => {
    if (!deleteArticle) return;
    try {
      const { error } = await supabase.from('blog_posts').delete().eq('id', deleteArticle.id);
      if (error) throw error;
      setArticles(articles.filter(a => a.id !== deleteArticle.id));
      toast.success('আর্টিকেল ডিলিট হয়েছে');
    } catch {
      toast.error('আর্টিকেল ডিলিট করতে সমস্যা হয়েছে');
    } finally { setDeleteArticle(null); }
  };

  const toggleField = async (article: Article, field: 'is_published' | 'is_featured' | 'show_in_recent' | 'is_popular') => {
    const newValue = !article[field];
    const updates: Record<string, any> = { [field]: newValue };
    if (field === 'is_published' && newValue) updates.published_at = new Date().toISOString();

    const { error } = await supabase.from('blog_posts').update(updates).eq('id', article.id);
    if (!error) {
      setArticles(articles.map(a => a.id === article.id ? { ...a, ...updates } : a));
      if (field === 'is_published') toast.success(newValue ? 'পাবলিশ হয়েছে' : 'আনপাবলিশ হয়েছে');
    }
  };

  const moveArticle = async (article: Article, direction: 'up' | 'down', sortedList: Article[]) => {
    const { data: freshData } = await supabase
      .from('blog_posts')
      .select('id, sort_order')
      .order('sort_order', { ascending: true });
    if (!freshData) return;
    const freshIndex = freshData.findIndex(a => a.id === article.id);
    const swapIndex = direction === 'up' ? freshIndex - 1 : freshIndex + 1;
    if (swapIndex < 0 || swapIndex >= freshData.length) return;
    const current = freshData[freshIndex];
    const target = freshData[swapIndex];
    let sortA = current.sort_order ?? 0;
    let sortB = target.sort_order ?? 0;
    if (sortA === sortB) {
      sortB = direction === 'up' ? sortA - 1 : sortA + 1;
    }
    await Promise.all([
      supabase.from('blog_posts').update({ sort_order: sortB }).eq('id', current.id),
      supabase.from('blog_posts').update({ sort_order: sortA }).eq('id', target.id)
    ]);
    fetchArticles();
  };

  const statusCounts = {
    all: articles.length,
    published: articles.filter(a => a.is_published).length,
    draft: articles.filter(a => !a.is_published).length,
    recent: articles.filter(a => a.show_in_recent).length,
    popular: articles.filter(a => a.is_popular).length,
  };

  const filteredArticles = articles
    .filter(article => {
      const matchesSearch = (article.title_bn || article.title || '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = filterStatus === 'all' ||
        (filterStatus === 'published' && article.is_published) ||
        (filterStatus === 'draft' && !article.is_published) ||
        (filterStatus === 'recent' && article.show_in_recent) ||
        (filterStatus === 'popular' && article.is_popular);
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

  useEffect(() => { setCurrentPage(1); }, [searchQuery, filterStatus]);

  const totalPages = Math.ceil(filteredArticles.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedArticles = filteredArticles.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">আর্টিকেল ম্যানেজমেন্ট</h1>
          <p className="text-sm text-muted-foreground">মোট {articles.length}টি আর্টিকেল</p>
        </div>
        <Button asChild>
          <Link to="/badmin/articles/new"><Plus className="h-4 w-4 mr-2" />নতুন আর্টিকেল</Link>
        </Button>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="আর্টিকেল খুঁজুন..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-10" />
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-[200px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">সব ({statusCounts.all})</SelectItem>
                <SelectItem value="published">প্রকাশিত ({statusCounts.published})</SelectItem>
                <SelectItem value="draft">ড্রাফট ({statusCounts.draft})</SelectItem>
                <SelectItem value="recent">🕐 সাম্প্রতিক ({statusCounts.recent})</SelectItem>
                <SelectItem value="popular">🔥 জনপ্রিয় ({statusCounts.popular})</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="space-y-3">
          {[1,2,3,4,5].map(i => (
            <div key={i} className="h-20 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
      ) : filteredArticles.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-muted-foreground mb-4">কোনো আর্টিকেল নেই</p>
            <Button asChild><Link to="/badmin/articles/new">নতুন আর্টিকেল তৈরি করুন</Link></Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {paginatedArticles.map((article, index) => {
            const serialNumber = startIndex + index + 1;
            return (
              <Card key={article.id}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono text-muted-foreground w-8">#{serialNumber}</span>
                    <div className="flex flex-col gap-0.5">
                      <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => moveArticle(article, 'up', filteredArticles)} disabled={filteredArticles.findIndex(a => a.id === article.id) === 0}>
                        <ArrowUp className="h-3 w-3" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => moveArticle(article, 'down', filteredArticles)} disabled={filteredArticles.findIndex(a => a.id === article.id) === filteredArticles.length - 1}>
                        <ArrowDown className="h-3 w-3" />
                      </Button>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-medium text-foreground truncate">{article.title_bn || article.title}</h3>
                        {article.is_featured && <span className="text-xs bg-yellow-100 text-yellow-800 px-1.5 py-0.5 rounded">⭐ ফিচার্ড</span>}
                        {article.show_in_recent && <span className="text-xs bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded">🕐 সাম্প্রতিক</span>}
                        {article.is_popular && <span className="text-xs bg-red-100 text-red-800 px-1.5 py-0.5 rounded">🔥 জনপ্রিয়</span>}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        {article.category && <span className="text-xs text-muted-foreground">{article.category}</span>}
                        <span className="text-xs text-muted-foreground">{article.created_at ? new Date(article.created_at).toLocaleDateString('bn-BD') : ''}</span>
                      </div>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full ${article.is_published ? 'bg-green-100 text-green-800' : 'bg-muted text-muted-foreground'}`}>
                      {article.is_published ? 'প্রকাশিত' : 'ড্রাফট'}
                    </span>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => toggleField(article, 'is_featured')} title="ফিচার্ড">
                        <span className={article.is_featured ? '' : 'opacity-30'}>⭐</span>
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => toggleField(article, 'show_in_recent')} title="সাম্প্রতিক">
                        <span className={article.show_in_recent ? '' : 'opacity-30'}>🕐</span>
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => toggleField(article, 'is_popular')} title="জনপ্রিয়">
                        <span className={article.is_popular ? '' : 'opacity-30'}>🔥</span>
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => toggleField(article, 'is_published')}>
                        {article.is_published ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                        <Link to={`/badmin/articles/${article.id}/edit`}><Edit className="h-4 w-4" /></Link>
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteArticle(article)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-4">
              <p className="text-sm text-muted-foreground">মোট {filteredArticles.length}টি আর্টিকেলের মধ্যে {startIndex + 1}-{Math.min(startIndex + ITEMS_PER_PAGE, filteredArticles.length)} দেখাচ্ছে</p>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.max(p - 1, 1))} disabled={currentPage === 1}>
                  <ChevronLeft className="h-4 w-4" />আগের
                </Button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <Button key={page} variant={currentPage === page ? 'default' : 'outline'} size="sm" onClick={() => setCurrentPage(page)} className="w-8 h-8 p-0">{page}</Button>
                ))}
                <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))} disabled={currentPage === totalPages}>
                  পরের<ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      <AlertDialog open={!!deleteArticle} onOpenChange={() => setDeleteArticle(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>আর্টিকেল ডিলিট করবেন?</AlertDialogTitle>
            <AlertDialogDescription>"{deleteArticle?.title_bn || deleteArticle?.title}" আর্টিকেলটি ডিলিট হয়ে যাবে।</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>বাতিল</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">ডিলিট করুন</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ArticlesManagement;
