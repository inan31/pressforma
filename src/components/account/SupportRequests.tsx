import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { Link } from 'react-router-dom';
import { Check, KeyRound, RefreshCw, UserRound } from 'lucide-react';

type Request = { id: string; user_id: string; status: string; created_at: string; resolved_at: string | null };
export default function SupportRequests({ admin = false }: { admin?: boolean }) {
  const { user } = useAuth();
  const [rows, setRows] = useState<Request[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    if (!user) return;
    let alive = true;
    setLoading(true); setFailed(false);
    async function load() {
      let q = supabase.from('account_support_requests').select('id,user_id,status,created_at,resolved_at').order('created_at', { ascending: false });
      q = admin ? q.eq('status', 'pending') : q.eq('user_id', user?.id ?? '');
      const { data, error } = await q.limit(100);
      if (!alive) return;
      if (error) { setFailed(true); setLoading(false); return; }
      setRows(data ?? []);
      if (admin && data?.length) {
        const profiles = await supabase.from('profiles').select('id,full_name,email').in('id', data.map(r => r.user_id));
        if (alive) setNames(Object.fromEntries((profiles.data ?? []).map(p => [p.id, p.full_name || p.email])));
      }
      if (alive) setLoading(false);
    }
    void load();
    return () => { alive = false; };
  }, [user?.id, admin, refresh]);
  async function send() {
    if (!user) return;
    setBusy(true);
    const { error } = await supabase.from('account_support_requests').insert({ user_id: user.id });
    setBusy(false);
    if (error && error.code !== '23505') { toast.error('আবেদন জমা হয়নি; আবার চেষ্টা করুন'); return; }
    toast.success(error ? 'আগের আবেদন অপেক্ষায় আছে' : 'আবেদন জমা হয়েছে'); setRefresh(n => n + 1);
  }
  async function resolve(id: string) {
    if (!window.confirm('এই আবেদনের কাজ শেষ হয়েছে?')) return;
    setBusy(true);
    const { error } = await supabase.rpc('resolve_account_support', { p_id: id });
    setBusy(false);
    if (error) toast.error('নিষ্পত্তি করা যায়নি');
    else { toast.success('আবেদন নিষ্পত্তি হয়েছে'); setRefresh(n => n + 1); }
  }
  const pending = rows.some(r => r.status === 'pending');
  return <section className="space-y-4 border-t-2 border-border pt-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className={admin && !loading && !rows.length ? 'text-base font-semibold' : 'text-xl font-bold'}>{admin ? `অপেক্ষমাণ আবেদন${loading ? '' : ` (${rows.length}${rows.length === 100 ? '+' : ''})`}` : 'পাসওয়ার্ডের সহায়তা'}</h2><Button variant="outline" size="icon" aria-label="আবার দেখুন" onClick={() => setRefresh(n => n + 1)}><RefreshCw className="h-4 w-4"/></Button></div>
    {loading ? <p>তথ্য আসছে…</p> : failed ? <p className="text-destructive">আবেদন দেখা যায়নি; আবার চেষ্টা করুন।</p> : <>
      {!admin && <Button onClick={send} disabled={busy || pending}><KeyRound/>{pending ? 'আবেদন অপেক্ষায় আছে' : 'পাসওয়ার্ড বদলানোর আবেদন'}</Button>}
      {admin && !rows.length && <p className="text-sm text-muted-foreground">এখন কোনো আবেদন নেই। কোনো সদস্য পাসওয়ার্ড বদলানোর আবেদন করলে এখানে আসবে।</p>}
      <div className="divide-y divide-border">{rows.map(r => <article key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="min-w-0"><strong className="block break-words">{admin ? names[r.user_id] || 'সদস্য' : 'পাসওয়ার্ড বদলানোর আবেদন'}</strong><p className="text-sm text-muted-foreground">{new Date(r.created_at).toLocaleString('en-GB')} · {r.status === 'pending' ? 'অপেক্ষায়' : 'নিষ্পত্তি হয়েছে'}</p></div>{admin && <div className="flex flex-wrap gap-2"><Button asChild variant="outline"><Link to={`/badmin?tab=requests&user=${r.user_id}`}><UserRound/>সদস্য খুলুন</Link></Button><Button disabled={busy} onClick={() => resolve(r.id)}><Check/>নিষ্পত্তি করুন</Button></div>}</article>)}</div>
    </>}
  </section>;
}