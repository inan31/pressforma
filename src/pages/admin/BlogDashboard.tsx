import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, Eye, EyeOff, Loader2, Package, Layers, ShoppingBag } from 'lucide-react';

const BlogDashboard = () => {
  const [stats, setStats] = useState({ total: 0, published: 0, draft: 0 });
  const [productStats, setProductStats] = useState({ total: 0, active: 0, inactive: 0 });
  const [categoryCount, setCategoryCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      const [articles, products, categories] = await Promise.all([
        supabase.from('blog_posts').select('is_published'),
        supabase.from('products').select('is_active'),
        supabase.from('product_categories').select('id', { count: 'exact', head: true }),
      ]);

      const allArticles = articles.data || [];
      setStats({
        total: allArticles.length,
        published: allArticles.filter(a => a.is_published).length,
        draft: allArticles.filter(a => !a.is_published).length,
      });

      const allProducts = products.data || [];
      setProductStats({
        total: allProducts.length,
        active: allProducts.filter(p => p.is_active).length,
        inactive: allProducts.filter(p => !p.is_active).length,
      });

      setCategoryCount(categories.count || 0);
      setLoading(false);
    };
    fetchStats();
  }, []);

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  const statCards = [
    { label: 'মোট আর্টিকেল', value: stats.total, icon: FileText, color: 'text-blue-600', bg: 'bg-blue-100' },
    { label: 'প্রকাশিত', value: stats.published, icon: Eye, color: 'text-green-600', bg: 'bg-green-100' },
    { label: 'ড্রাফট', value: stats.draft, icon: EyeOff, color: 'text-yellow-600', bg: 'bg-yellow-100' },
    { label: 'মোট প্রোডাক্ট', value: productStats.total, icon: Package, color: 'text-purple-600', bg: 'bg-purple-100' },
    { label: 'সক্রিয় প্রোডাক্ট', value: productStats.active, icon: ShoppingBag, color: 'text-emerald-600', bg: 'bg-emerald-100' },
    { label: 'মোট ক্যাটাগরি', value: categoryCount, icon: Layers, color: 'text-orange-600', bg: 'bg-orange-100' },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-foreground">ড্যাশবোর্ড</h1>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {statCards.map(card => (
          <Card key={card.label}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg ${card.bg} flex items-center justify-center`}>
                <card.icon className={`h-5 w-5 ${card.color}`} />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{card.value}</p>
                <p className="text-xs text-muted-foreground">{card.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle>দ্রুত লিংক</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <Link to="/badmin/articles/new" className="block p-3 rounded-lg bg-secondary hover:bg-secondary/80 transition-colors">
              <span className="font-medium">নতুন আর্টিকেল লিখুন</span>
            </Link>
            <Link to="/badmin/articles" className="block p-3 rounded-lg bg-secondary hover:bg-secondary/80 transition-colors">
              <span className="font-medium">সব আর্টিকেল দেখুন</span>
            </Link>
            <Link to="/badmin/categories" className="block p-3 rounded-lg bg-secondary hover:bg-secondary/80 transition-colors">
              <span className="font-medium">ক্যাটাগরি ও প্রোডাক্ট</span>
            </Link>
            <Link to="/badmin/page-seo" className="block p-3 rounded-lg bg-secondary hover:bg-secondary/80 transition-colors">
              <span className="font-medium">SEO সেটিংস</span>
            </Link>
            <Link to="/badmin/settings" className="block p-3 rounded-lg bg-secondary hover:bg-secondary/80 transition-colors">
              <span className="font-medium">সেটিংস</span>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default BlogDashboard;
