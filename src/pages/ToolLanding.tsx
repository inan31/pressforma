import { Helmet } from 'react-helmet-async';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { CheckCircle2, LogIn } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { toolBySlug, SEO_TOOLS } from '@/lib/seoTools';
import { SITE_URL } from '@/lib/seo';
import { Button } from '@/components/ui/button';
import NotFound from './NotFound';

export default function ToolLanding() {
  const { pathname } = useLocation();
  const { user, loading } = useAuth();
  const t = toolBySlug(pathname);
  if (!t) return <NotFound />;
  if (!loading && user) return <Navigate to={t.target} replace />;
  const ld = [
    { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: t.h1, applicationCategory: 'BusinessApplication', operatingSystem: 'Web', url: SITE_URL + t.slug, description: t.description, publisher: { '@type': 'Organization', name: 'PressForma' } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: t.faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ];
  return (
    <div className="container max-w-4xl py-10">
      <Helmet><script type="application/ld+json">{JSON.stringify(ld)}</script></Helmet>
      <h1 className="font-display text-3xl font-bold">{t.h1}</h1>
      <p className="mt-1 font-bn text-xl font-semibold text-primary">{t.h1bn}</p>
      <p className="mt-4 text-muted-foreground">{t.intro}</p>
      <p className="mt-1 font-bn text-muted-foreground">{t.introBn}</p>
      <Button asChild size="lg" className="mt-6"><Link to="/signin" state={{ from: t.target }}><LogIn /> Start now — শুরু করুন</Link></Button>
      <ul className="mt-8 grid gap-3 sm:grid-cols-2">
        {t.features.map(([en, bn]) => (
          <li key={en} className="flex gap-3 rounded-xl border-2 border-border bg-card p-4">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <span><b className="block">{en}</b><span className="font-bn text-sm text-muted-foreground">{bn}</span></span>
          </li>
        ))}
      </ul>
      <h2 className="mt-10 font-display text-xl font-bold">FAQ</h2>
      <div className="mt-3 space-y-3">
        {t.faqs.map(([q, a]) => <div key={q} className="rounded-xl border border-border p-4"><h3 className="font-semibold">{q}</h3><p className="mt-1 text-sm text-muted-foreground">{a}</p></div>)}
      </div>
      <h2 className="mt-10 font-display text-xl font-bold">More printing calculators</h2>
      <nav className="mt-3 flex flex-wrap gap-2">
        {SEO_TOOLS.filter(x => x.slug !== t.slug).map(x => <Link key={x.slug} to={x.slug} className="rounded-lg border-2 border-border px-3 py-1.5 text-sm hover:border-primary">{x.h1}</Link>)}
      </nav>
    </div>
  );
}
