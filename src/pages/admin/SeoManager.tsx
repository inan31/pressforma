import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Globe, Pencil, Plus, Search, Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { loadSeo } from '@/components/SeoHead';
import { SEO_PAGES, SITE_KEY, SITE_URL, seoWarnings, seoWithinLimits, isPublicRoute, type SeoRow } from '@/lib/seo';

const empty = (route: string, title = '', description = ''): SeoRow => ({ route, title, description, keywords: '', og_image: '', noindex: false, extra: {} });
const ROUTE_LABELS_EN: Record<string, string> = {
  '/': 'Home', '/about': 'About Us', '/our-customers': 'Our Customers', '/contact': 'Contact',
  '/manual': 'Layout Manual', '/terms-privacy': 'Terms & Privacy', '/refund-policy': 'Refund Policy',
  '/printing-cost-calculator': 'Single Job (Printing Cost)', '/gang-printing-calculator': 'Many on One Sheet',
  '/auto-gang-sheet-layout': 'Auto Gang Layout', '/book-magazine-printing-calculator': 'Magazine / Book',
  '/diary-notebook-printing-cost': 'Diary / Notebook', '/box-carton-costing': 'Box / Carton',
  '/paper-cutting-calculator': 'Paper Cutting', '/book-spine-calculator': 'Book Spine',
  '/digital-banner-print-calculator': 'Digital Banner / Sticker', '/color-laser-photocopy-calculator': 'Colour Laser / Photocopy',
  '/printing-quotation-maker': 'Quotation / Cash Memo',
};

function Card({ label, row, set, site }: { label: string; row: SeoRow; set: (r: SeoRow) => void; site?: boolean }) {
  const [busy, setBusy] = useState(false);
  const warn = site ? [] : seoWarnings(row.title, row.description);
  const ex = row.extra as Record<string, string>;
  const setEx = (k: string, v: string) => set({ ...row, extra: { ...row.extra, [k]: v } });
  async function save() {
    if (row.og_image && !/^https:\/\//.test(row.og_image)) return toast.error('Image URL must start with https://');
    if (row.route !== SITE_KEY && !seoWithinLimits(row.title, row.description)) return toast.error('Keep title within 60 and description within 160 characters');
    setBusy(true);
    const { error } = await supabase.from('seo_settings').upsert({ ...row, noindex: row.route === SITE_KEY ? row.noindex : !isPublicRoute(row.route) || row.noindex } as never);
    setBusy(false);
    if (error) toast.error('Save failed: ' + error.message); else { toast.success('Saved'); loadSeo(true); }
  }
  return <section className="rounded-xl border-2 border-border bg-card p-4 space-y-3">
    <h2 className="text-lg font-bold">{label}</h2>
    <label className="block text-sm">{site ? 'Site Name' : 'Title'} <span className="text-muted-foreground">· {row.title.length}</span><Input value={row.title} onChange={e => set({ ...row, title: e.target.value })} /></label>
    <label className="block text-sm">{site ? 'Site Description' : 'Description'} <span className="text-muted-foreground">· {row.description.length}</span><Textarea rows={3} value={row.description} onChange={e => set({ ...row, description: e.target.value })} /></label>
    <label className="block text-sm">Keywords (comma-separated)<Input value={row.keywords} onChange={e => set({ ...row, keywords: e.target.value })} /></label>
    <label className="block text-sm">Share Image URL (https://…, 1200×630)<Input value={row.og_image} onChange={e => set({ ...row, og_image: e.target.value })} /></label>
    {site ? <div className="grid sm:grid-cols-2 gap-3">
      {[['phone', 'Phone'], ['address', 'Address'], ['facebook', 'Facebook Link'], ['youtube', 'YouTube Link'], ['google_verify', 'Google Verification Code']].map(([k, l]) => <label key={k} className="block text-sm">{l}<Input value={ex[k] || ''} onChange={e => setEx(k, e.target.value)} /></label>)}
    </div> : <label className="flex items-center gap-3 text-sm"><Switch disabled={!isPublicRoute(row.route)} checked={isPublicRoute(row.route) && !row.noindex} onCheckedChange={v => set({ ...row, noindex: !v })} />{!isPublicRoute(row.route) ? 'Login required — hidden from Google' : row.noindex ? 'Hidden from Google (noindex)' : 'Visible on Google (index)'}</label>}
    {!site && <div className="rounded-lg border border-border bg-background p-3">
      <p className="text-xs text-muted-foreground">Google Search Preview</p>
      <p className="text-xs text-muted-foreground break-all">{SITE_URL}{row.route === '/' ? '' : row.route}</p>
      <p data-no-tx className="text-primary font-semibold">{row.title || '—'}</p>
      <p data-no-tx className="text-sm text-muted-foreground">{row.description || '—'}</p>
    </div>}
    {warn.length > 0 && <ul className="text-sm text-destructive list-disc pl-5">{warn.map(w => <li key={w}>{w}</li>)}</ul>}
    <Button onClick={save} disabled={busy}>Save</Button>
  </section>;
}

function Count({ n, max, warn }: { n: number; max: number; warn: number }) {
  return <p className={n > warn ? 'text-xs text-warning' : 'text-xs text-muted-foreground'}>{n}/{max} chars{n > warn ? ` (⚠ over ${warn})` : ''}</p>;
}

function EditDialog({ label, row, onClose, onSaved }: { label: string; row: SeoRow; onClose: () => void; onSaved: (r: SeoRow) => void }) {
  const [r, setR] = useState(row);
  const [busy, setBusy] = useState(false);
  const ex = (r.extra || {}) as Record<string, string>;
  const setEx = (k: string, v: string) => setR({ ...r, extra: { ...r.extra, [k]: v } });
  async function upload(file: File) {
    setBusy(true);
    const path = `og/${Date.now()}-${file.name.replace(/[^\w.]+/g, '-')}`;
    const { error } = await supabase.storage.from('seo-images').upload(path, file, { contentType: file.type });
    setBusy(false);
    if (error) return toast.error('Image upload failed: ' + error.message);
    setR({ ...r, og_image: supabase.storage.from('seo-images').getPublicUrl(path).data.publicUrl });
  }
  async function save() {
    if (r.og_image && !/^https:\/\//.test(r.og_image)) return toast.error('Image URL must start with https://');
    if (!seoWithinLimits(r.route === SITE_KEY ? '' : r.title, r.description)) return toast.error('Keep title within 60 and description within 160 characters');
    setBusy(true);
    const { error } = await supabase.from('seo_settings').upsert({ ...r, noindex: r.route === SITE_KEY ? r.noindex : !isPublicRoute(r.route) || r.noindex } as never);
    setBusy(false);
    if (error) return toast.error('Save failed: ' + error.message);
    toast.success('Saved'); loadSeo(true); onSaved(r);
  }
  const L = 'block text-sm font-semibold space-y-1';
  return <Dialog open onOpenChange={o => !o && onClose()}>
    <DialogContent data-no-tx className="max-w-2xl max-h-[90vh] overflow-y-auto">
      <DialogHeader><DialogTitle>Edit SEO: {label}</DialogTitle></DialogHeader>
      <div className="space-y-4">
        <label className={L}><span>Meta Title</span><Input value={r.title} onChange={e => setR({ ...r, title: e.target.value })} /><Count n={r.title.length} max={60} warn={60} /></label>
        <label className={L}><span>Meta Description</span><Textarea rows={3} value={r.description} onChange={e => setR({ ...r, description: e.target.value })} /><Count n={r.description.length} max={160} warn={160} /></label>
        <label className={L}><span>Meta Keywords</span><Input value={r.keywords} onChange={e => setR({ ...r, keywords: e.target.value })} placeholder="Comma-separated" /></label>
        <hr className="border-border" />
        <h3 className="font-bold">Open Graph (Social Media)</h3>
        <label className={L}><span>OG Title</span><Input value={ex.og_title || ''} onChange={e => setEx('og_title', e.target.value)} placeholder={r.title} /></label>
        <label className={L}><span>OG Description</span><Textarea rows={3} value={ex.og_description || ''} onChange={e => setEx('og_description', e.target.value)} placeholder={r.description} /></label>
        <div className={L}><span>OG Image</span>
          {r.og_image ? <div className="relative overflow-hidden rounded-xl border border-border"><img src={r.og_image} alt={ex.og_alt || r.title} className="w-full" /><button type="button" onClick={() => setR({ ...r, og_image: '' })} className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-destructive text-destructive-foreground" aria-label="Remove image"><X className="h-4 w-4" /></button></div>
            : <label className="grid h-36 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-border text-muted-foreground hover:border-primary"><span className="flex items-center gap-2"><Upload className="h-5 w-5" />Choose Image</span><input type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && upload(e.target.files[0])} /></label>}
          <p className="text-xs font-normal text-muted-foreground">Displayed when shared on social media (1200×630 px recommended)</p>
        </div>
        <label className={L}><span>OG Image Alt Text</span><Input value={ex.og_alt || ''} onChange={e => setEx('og_alt', e.target.value)} /></label>
        <label className={L}><span>Canonical URL</span><Input value={ex.canonical || ''} onChange={e => setEx('canonical', e.target.value)} placeholder={SITE_URL + (r.route === '/' ? '/' : r.route)} /></label>
        {r.route !== SITE_KEY && <label className="flex items-center gap-3 text-sm"><Switch disabled={!isPublicRoute(r.route)} checked={isPublicRoute(r.route) && !r.noindex} onCheckedChange={v => setR({ ...r, noindex: !v })} />{!isPublicRoute(r.route) ? 'Login required — hidden from Google' : r.noindex ? 'Hidden from Google (noindex)' : 'Visible on Google (index)'}</label>}
        <div className="rounded-lg border border-border bg-background p-3">
          <p className="text-xs text-muted-foreground">Google Search Preview</p>
          <p className="text-xs text-muted-foreground break-all">{ex.canonical || SITE_URL + (r.route === '/' ? '' : r.route)}</p>
          <p data-no-tx className="text-primary font-semibold">{r.title || '—'}</p>
          <p data-no-tx className="text-sm text-muted-foreground">{r.description || '—'}</p>
        </div>
        <div className="flex justify-end gap-3 border-t border-border pt-4"><Button variant="outline" onClick={onClose}>Cancel</Button><Button onClick={save} disabled={busy}>Save</Button></div>
      </div>
    </DialogContent>
  </Dialog>;
}

export default function SeoManager() {
  const [rows, setRows] = useState<Record<string, SeoRow>>({});
  const [edit, setEdit] = useState<string | null>(null);
  const [extra, setExtra] = useState<string[]>([]);
  useEffect(() => { loadSeo(true).then(list => {
    const m: Record<string, SeoRow> = { [SITE_KEY]: empty(SITE_KEY, 'PressForma') };
    SEO_PAGES.forEach(p => { m[p.route] = { ...empty(p.route, p.title, p.description), keywords: p.keywords, noindex: !isPublicRoute(p.route) }; });
    list.forEach(r => { m[r.route] = { ...(m[r.route] || empty(r.route)), ...r }; });
    setRows(m);
  }); }, []);
  if (!rows[SITE_KEY]) return <p>Loading…</p>;
  const set = (r: SeoRow) => setRows(s => ({ ...s, [r.route]: r }));
  const labelOf = (route: string) => ROUTE_LABELS_EN[route] || route;
  const pageRoutes = [...SEO_PAGES.map(p => p.route), ...Object.keys(rows).filter(k => k !== SITE_KEY && !SEO_PAGES.some(p => p.route === k)), ...extra.filter(k => !rows[k])];
  const addPage = () => {
    let route = (window.prompt('Enter the new page path (e.g. /pricing)') || '').trim();
    if (!route) return;
    if (!route.startsWith('/')) route = '/' + route;
    if (!rows[route]) set(empty(route));
    setExtra(x => [...x, route]); setEdit(route);
  };
  return <div className="space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="text-2xl font-bold">Page SEO Settings</h2><p className="text-sm text-muted-foreground">Manage SEO settings for public pages. Login-protected pages are always hidden from Google. Changes go live after publishing.</p></div>
      <Button onClick={addPage}><Plus />Add Page SEO</Button>
    </div>
    <section className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <h3 className="flex items-center gap-2 text-lg font-bold"><Search className="h-5 w-5" />SEO Configuration</h3>
      <p className="text-sm text-muted-foreground">Configure meta tags for each page</p>
      <div className="mt-4 hidden md:grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1.6fr)_7rem] gap-4 border-b border-border px-2 pb-3 text-sm text-muted-foreground"><span>Page</span><span>Meta Title</span><span>Meta Description</span><span className="text-right">Action</span></div>
      <div className="divide-y divide-border">{pageRoutes.map(route => { const r = rows[route] || empty(route); return <div key={route} className="grid gap-2 px-2 py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1.6fr)_7rem] md:items-center md:gap-4">
        <div className="flex items-center gap-3"><Globe className="h-5 w-5 shrink-0 text-muted-foreground" /><div className="min-w-0"><p className="font-semibold truncate">{labelOf(route)}</p><p className="text-xs text-muted-foreground">{route} · {isPublicRoute(route) ? 'Public page' : 'Login required'}</p></div></div>
        <p data-no-tx className="truncate text-sm">{r.title || '—'}</p>
        <p data-no-tx className="truncate text-sm text-muted-foreground">{r.description || '—'}</p>
        <div className="md:text-right"><Button size="sm" variant="ghost" onClick={() => setEdit(route)}><Pencil />Edit</Button></div>
      </div>; })}</div>
    </section>
    {edit && <EditDialog label={labelOf(edit)} row={rows[edit] || empty(edit)} onClose={() => setEdit(null)} onSaved={r => { set(r); setEdit(null); }} />}
  </div>;
}
