import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { SEO_PAGES, SITE_KEY, SITE_URL, isPublicRoute, type SeoRow } from '@/lib/seo';

let cache: Promise<SeoRow[]> | null = null;
export function loadSeo(force = false) {
  if (!cache || force) cache = (async () => { const { data } = await supabase.from('seo_settings').select('*'); return (data || []) as SeoRow[]; })().catch(() => []);
  return cache;
}

export default function SeoHead() {
  const { pathname } = useLocation();
  const [rows, setRows] = useState<SeoRow[]>([]);
  useEffect(() => { loadSeo().then(setRows); }, []);
  const site = rows.find(r => r.route === SITE_KEY);
  const siteName = site?.title || 'PressForma';
  const def = SEO_PAGES.find(p => p.route === pathname);
  if (!isPublicRoute(pathname) || !def) return <Helmet><title>{def?.title || siteName}</title><meta name="description" content={def?.description || 'PressForma — সদস্যদের ব্যক্তিগত কাজ। Sign in to access your work.'} /><meta name="robots" content="noindex, nofollow" /></Helmet>;
  const row = rows.find(r => r.route === pathname);
  const title = row?.title || def.title, description = row?.description || def.description;
  const ex = (row?.extra || {}) as Record<string, string>;
  const url = ex.canonical || SITE_URL + (pathname === '/' ? '/' : pathname);
  const ogTitle = ex.og_title || title, ogDesc = ex.og_description || description;
  const image = row?.og_image || site?.og_image || '';
  return <Helmet>
    <title>{title}</title>
    <meta name="description" content={description} />
    {(row?.keywords || def.keywords || site?.keywords) && <meta name="keywords" content={row?.keywords || def.keywords || site?.keywords} />}
    <link rel="alternate" hrefLang="en" href={url} />
    <link rel="alternate" hrefLang="bn" href={url} />
    <link rel="alternate" hrefLang="x-default" href={url} />
    <meta name="robots" content={row?.noindex ? 'noindex, nofollow' : 'index, follow'} />
    <link rel="canonical" href={url} />
    <meta property="og:title" content={ogTitle} />
    <meta property="og:description" content={ogDesc} />
    <meta property="og:url" content={url} />
    <meta property="og:site_name" content={siteName} />
    {image && <meta property="og:image" content={image} />}
    {image && <meta name="twitter:image" content={image} />}
    {image && ex.og_alt && <meta property="og:image:alt" content={ex.og_alt} />}
    <meta name="twitter:title" content={ogTitle} />
    <meta name="twitter:description" content={ogDesc} />
  </Helmet>;
}
