import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { loadSeo } from '@/components/SeoHead';
import { PUBLIC_PAGES, SITE_KEY, SITE_URL, seoWarnings, type SeoRow } from '@/lib/seo';

const empty = (route: string, title = '', description = ''): SeoRow => ({ route, title, description, keywords: '', og_image: '', noindex: false, extra: {} });

function Card({ label, row, set, site }: { label: string; row: SeoRow; set: (r: SeoRow) => void; site?: boolean }) {
  const [busy, setBusy] = useState(false);
  const warn = site ? [] : seoWarnings(row.title, row.description);
  const ex = row.extra as Record<string, string>;
  const setEx = (k: string, v: string) => set({ ...row, extra: { ...row.extra, [k]: v } });
  async function save() {
    if (row.og_image && !/^https:\/\//.test(row.og_image)) return toast.error('ছবির লিংক https:// দিয়ে শুরু হতে হবে');
    setBusy(true);
    const { error } = await supabase.from('seo_settings').upsert(row as never);
    setBusy(false);
    if (error) toast.error('সেভ হয়নি: ' + error.message); else { toast.success('সেভ হয়েছে'); loadSeo(true); }
  }
  return <section className="rounded-xl border-2 border-border bg-card p-4 space-y-3">
    <h2 className="text-lg font-bold">{label}</h2>
    <label className="block text-sm">{site ? 'সাইটের নাম' : 'শিরোনাম (Title)'} <span className="text-muted-foreground">· {row.title.length}</span><Input value={row.title} onChange={e => set({ ...row, title: e.target.value })} /></label>
    <label className="block text-sm">{site ? 'প্রতিষ্ঠানের মূল বিবরণ' : 'বিবরণ (Description)'} <span className="text-muted-foreground">· {row.description.length}</span><Textarea rows={3} value={row.description} onChange={e => set({ ...row, description: e.target.value })} /></label>
    <label className="block text-sm">কীওয়ার্ড (কমা দিয়ে)<Input value={row.keywords} onChange={e => set({ ...row, keywords: e.target.value })} /></label>
    <label className="block text-sm">শেয়ার ছবির লিংক (https://…, 1200×630)<Input value={row.og_image} onChange={e => set({ ...row, og_image: e.target.value })} /></label>
    {site ? <div className="grid sm:grid-cols-2 gap-3">
      {[['phone', 'ফোন'], ['address', 'ঠিকানা'], ['facebook', 'Facebook লিংক'], ['youtube', 'YouTube লিংক'], ['google_verify', 'Google যাচাই কোড']].map(([k, l]) => <label key={k} className="block text-sm">{l}<Input value={ex[k] || ''} onChange={e => setEx(k, e.target.value)} /></label>)}
    </div> : <label className="flex items-center gap-3 text-sm"><Switch checked={!row.noindex} onCheckedChange={v => set({ ...row, noindex: !v })} />{row.noindex ? 'Google-এ দেখাবে না' : 'Google-এ দেখাবে'}</label>}
    {!site && <div className="rounded-lg border border-border bg-background p-3">
      <p className="text-xs text-muted-foreground">Google-এ যেমন দেখাবে</p>
      <p className="text-xs text-muted-foreground break-all">{SITE_URL}{row.route === '/' ? '' : row.route}</p>
      <p className="text-primary font-semibold">{row.title || '—'}</p>
      <p className="text-sm text-muted-foreground">{row.description || '—'}</p>
    </div>}
    {warn.length > 0 && <ul className="text-sm text-destructive list-disc pl-5">{warn.map(w => <li key={w}>{w}</li>)}</ul>}
    <Button onClick={save} disabled={busy}>সেভ করুন</Button>
  </section>;
}

export default function SeoManager() {
  const [rows, setRows] = useState<Record<string, SeoRow>>({});
  useEffect(() => { loadSeo(true).then(list => {
    const m: Record<string, SeoRow> = { [SITE_KEY]: empty(SITE_KEY, 'PressForma') };
    PUBLIC_PAGES.forEach(p => { m[p.route] = empty(p.route, p.title, p.description); });
    list.forEach(r => { m[r.route] = { ...m[r.route], ...r }; });
    setRows(m);
  }); }, []);
  if (!rows[SITE_KEY]) return <p>লোড হচ্ছে…</p>;
  const set = (r: SeoRow) => setRows(s => ({ ...s, [r.route]: r }));
  return <div className="space-y-5">
    <p className="text-sm text-muted-foreground">লগইন লাগে এমন পাতা (হিসাব, অর্ডার, নোট, অ্যাডমিন) সবসময় Google থেকে লুকানো থাকে। পরিবর্তন আসল সাইটে যাবে Publish করার পরে।</p>
    <Card label="সাইটের সাধারণ তথ্য" row={rows[SITE_KEY]} set={set} site />
    {PUBLIC_PAGES.map(p => <Card key={p.route} label={p.label} row={rows[p.route]} set={set} />)}
  </div>;
}
