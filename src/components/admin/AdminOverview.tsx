import { useEffect, useState } from 'react';
import { AlertTriangle, CalendarClock, Users, UserPlus, Wifi, MessageCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { adminCall, type Customer, type Summary } from '@/lib/admin';

const ACTIONS: Record<string, string> = {
  subscription_extended: 'Subscription extended', profile_updated: 'Profile updated', admin_granted: 'Admin access granted', admin_revoked: 'Admin access revoked',
  force_signout: 'Forced sign-out', password_changed: 'Password changed', password_link_copied: 'Reset link copied', market_published: 'Market rates published',
  'support-resolve': 'Support request resolved', subscription_cancel_requested: 'Cancellation requested', subscription_cancel_resolved: 'Cancellation reviewed', plan_changed: 'Plan changed', status: 'Status updated', create: 'New member created', member_created: 'New member created',
};
const daysLeft = (end?: string | null) => { if (!end) return null; const d = new Date(); const t = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); return Math.round((Date.parse(end + 'T00:00:00Z') - t) / 86400000); };

export default function AdminOverview({ summary, go }: { summary: Summary; go: (patch: Record<string, string | null>) => void }) {
  const [soon, setSoon] = useState<Customer[]>([]);
  const [recent, setRecent] = useState<Record<string, unknown>[]>([]);
  useEffect(() => {
    let alive = true;
    adminCall<{ rows: Customer[] }>('list', { page: 1, search: '', filter: 'soon', sort: 'ending' }).then(r => alive && setSoon(r.rows.slice(0, 5))).catch(() => {});
    adminCall<{ rows: Record<string, unknown>[] }>('audit', { page: 1 }).then(r => alive && setRecent(r.rows.slice(0, 6))).catch(() => {});
    return () => { alive = false; };
  }, []);
  const app = (region: string, filter = 'all') => ({ tab: 'applications', region, filter, page: '1' });
  const alerts = [
    { k: 'bd', l: 'New BD Applications', n: summary.app_bd ?? 0, icon: UserPlus, tone: 'border-warning bg-warning/10 text-warning', to: app('bd') },
    { k: 'intl', l: 'New Intl Applications', n: summary.app_intl ?? 0, icon: UserPlus, tone: 'border-warning bg-warning/10 text-warning', to: app('intl') },
    { k: 'trial', l: 'Active Trials', n: summary.app_trial ?? 0, icon: Users, tone: 'border-primary bg-primary/10 text-primary', to: app('bd', 'trial') },
    { k: 'trial_over', l: 'Trial Ended · Unpaid', n: summary.app_trial_over ?? 0, icon: AlertTriangle, tone: 'border-destructive bg-destructive/10 text-destructive', to: app('bd', 'trial_over') },
    { k: 'soon', l: 'Expiring in 3 Days', n: summary.soon, icon: CalendarClock, tone: 'border-warning bg-warning/10 text-warning', to: { tab: 'users', filter: 'soon', page: '1' } },
    { k: 'expired', l: 'Expired', n: summary.expired, icon: AlertTriangle, tone: 'border-destructive bg-destructive/10 text-destructive', to: { tab: 'users', filter: 'expired', page: '1' } },
  ];
  const stats = [
    { l: 'Total Users', v: summary.total, icon: Users }, { l: 'Active Members', v: summary.active, icon: Users },
    { l: 'New This Month', v: summary.new_month, icon: UserPlus }, { l: 'Online Now', v: summary.online ?? 0, icon: Wifi },
    { l: 'On Hold', v: summary.hold, icon: Users }, { l: 'Email Unverified', v: summary.unverified ?? 0, icon: Users },
  ];
  return <section className="space-y-6">
    <CancelRequests go={go} />
    <div><h2 className="mb-3 text-lg font-bold">Needs Attention</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{alerts.map(a => <button key={a.k} type="button" onClick={() => go(a.to)} className={`flex items-center gap-3 rounded-xl border-2 p-4 text-left transition hover:scale-[1.02] ${a.n ? a.tone : 'border-border bg-card text-muted-foreground'}`}>
        <a.icon className="h-7 w-7 shrink-0" /><span><strong className="block text-3xl leading-none tabular-nums">{a.n}</strong><span className="text-sm font-semibold text-foreground">{a.l}</span></span></button>)}</div>
      {alerts.every(a => !a.n) && <p className="mt-2 text-sm text-success">All clear — nothing urgent today.</p>}
    </div>
    <div><h2 className="mb-3 text-lg font-bold">Member Summary</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{stats.map(s => <div key={s.l} className="rounded-xl border-2 border-border bg-card p-4"><s.icon className="mb-1 h-5 w-5 text-primary" /><strong className="block text-2xl tabular-nums">{s.v}</strong><span className="text-sm text-muted-foreground">{s.l}</span></div>)}</div>
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-xl border-2 border-border bg-card p-4"><h3 className="mb-2 font-bold">Expiring Soon</h3>
        {soon.length ? <ul className="divide-y divide-border">{soon.map(m => { const d = daysLeft(m.access.subscription_end); const ph = (m.phones?.[0]?.number || m.phone || '').replace(/\D/g, ''); return <li key={m.id} className="flex items-center justify-between gap-2 py-2">
          <button type="button" className="min-w-0 text-left" onClick={() => go({ tab: 'users', user: m.id })}><b className="block truncate">{m.full_name || m.email}</b><span className="text-xs text-warning">{d} day(s) left</span></button>
          {ph && <a className="flex shrink-0 items-center gap-1 rounded-lg border-2 border-success px-2 py-1 text-xs font-semibold text-success" target="_blank" rel="noreferrer" href={`https://wa.me/${ph.startsWith('0') ? '88' + ph : ph}?text=${encodeURIComponent(`Hello, your PressForma subscription expires in ${d} day(s). Please contact us to renew.`)}`}><MessageCircle className="h-4 w-4" />Remind</a>}
        </li>; })}</ul> : <p className="text-sm text-muted-foreground">No subscriptions expiring within 3 days.</p>}
      </div>
      <div className="rounded-xl border-2 border-border bg-card p-4"><h3 className="mb-2 font-bold">Recent Activity</h3>
        {recent.length ? <ul className="divide-y divide-border">{recent.map(r => <li key={String(r.id)} className="flex justify-between gap-2 py-2 text-sm"><span>{ACTIONS[String(r.action)] || String(r.action)}</span><span className="shrink-0 text-xs text-muted-foreground">{new Date(String(r.created_at)).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span></li>)}</ul> : <p className="text-sm text-muted-foreground">No recent activity.</p>}
        <button type="button" className="mt-2 text-sm font-semibold text-primary" onClick={() => go({ tab: 'audit' })}>View full history →</button>
      </div>
    </div>
  </section>;
}

function CancelRequests({ go }: { go: (patch: Record<string, string | null>) => void }) {
  const [rows, setRows] = useState<{ id: string; user_id: string; created_at: string; name: string }[]>([]);
  const load = async () => {
    const { data } = await supabase.from('subscription_cancel_requests').select('id,user_id,created_at').eq('status', 'pending').order('created_at');
    const ids = (data ?? []).map(r => r.user_id);
    const { data: ps } = ids.length ? await supabase.from('profiles').select('id,full_name,email').in('id', ids) : { data: [] };
    setRows((data ?? []).map(r => { const p = ps?.find(x => x.id === r.user_id); return { ...r, name: p?.full_name || p?.email || 'Member' }; }));
  };
  useEffect(() => { void load(); }, []);
  if (!rows.length) return null;
  const done = async (id: string) => { const { error } = await supabase.rpc('resolve_cancel_request', { p_id: id }); if (error) toast.error('Action failed'); else { toast.success('Marked as reviewed'); void load(); } };
  return <div className="rounded-xl border-2 border-destructive bg-destructive/10 p-4"><h2 className="flex items-center gap-2 font-bold text-destructive"><AlertTriangle className="h-5 w-5" />Subscription Cancellation Requests ({rows.length})</h2>
    <ul className="mt-2 space-y-2">{rows.map(r => <li key={r.id} className="flex flex-wrap items-center gap-2 text-sm"><button type="button" className="font-bold underline" onClick={() => go({ tab: 'users', user: r.user_id })}>{r.name}</button><span className="text-muted-foreground">{new Date(r.created_at).toLocaleString('en-GB')}</span><button type="button" className="rounded-md border-2 border-border bg-card px-2 py-0.5 font-semibold" onClick={() => void done(r.id)}>Mark reviewed</button></li>)}</ul></div>;
}
