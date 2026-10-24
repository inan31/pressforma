import { useEffect, useState } from 'react';
import { AlertTriangle, CalendarClock, KeyRound, Wallet, Users, UserPlus, Wifi, Banknote, MessageCircle } from 'lucide-react';
import { adminCall, type Customer, type Summary } from '@/lib/admin';

const ACTIONS: Record<string, string> = {
  subscription_extended: 'মেয়াদ বাড়ানো হয়েছে', profile_updated: 'তথ্য বদলানো হয়েছে', admin_granted: 'প্রশাসক বানানো হয়েছে', admin_revoked: 'প্রশাসক ক্ষমতা সরানো হয়েছে',
  force_signout: 'জোর করে বের করা হয়েছে', password_changed: 'পাসওয়ার্ড বদলেছেন', password_link_copied: 'পাসওয়ার্ড লিংক কপি', market_published: 'বাজারদর প্রকাশ',
  'support-resolve': 'আবেদন সমাধান', status: 'অবস্থা বদলানো', create: 'নতুন সদস্য খোলা', member_created: 'নতুন সদস্য খোলা',
};
const daysLeft = (end?: string | null) => { if (!end) return null; const d = new Date(); const t = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); return Math.round((Date.parse(end + 'T00:00:00Z') - t) / 86400000); };

export default function AdminOverview({ summary, pending, go }: { summary: Summary; pending: number; go: (patch: Record<string, string | null>) => void }) {
  const [soon, setSoon] = useState<Customer[]>([]);
  const [recent, setRecent] = useState<Record<string, unknown>[]>([]);
  useEffect(() => {
    let alive = true;
    adminCall<{ rows: Customer[] }>('list', { page: 1, search: '', filter: 'soon', sort: 'ending' }).then(r => alive && setSoon(r.rows.slice(0, 5))).catch(() => {});
    adminCall<{ rows: Record<string, unknown>[] }>('audit', { page: 1 }).then(r => alive && setRecent(r.rows.slice(0, 6))).catch(() => {});
    return () => { alive = false; };
  }, []);
  const alerts = [
    { k: 'new', l: 'নতুন আবেদন · টাকা বাকি', n: summary.new ?? 0, icon: UserPlus, tone: 'border-warning bg-warning/10 text-warning', to: { tab: 'users', filter: 'new', page: '1' } },
    { k: 'trial_over', l: 'ট্রায়াল শেষ · টাকা বাকি', n: summary.trial_over ?? 0, icon: AlertTriangle, tone: 'border-destructive bg-destructive/10 text-destructive', to: { tab: 'users', filter: 'trial_over', page: '1' } },
    { k: 'soon', l: '৭ দিনে মেয়াদ শেষ', n: summary.soon, icon: CalendarClock, tone: 'border-warning bg-warning/10 text-warning', to: { tab: 'users', filter: 'soon', page: '1' } },
    { k: 'expired', l: 'মেয়াদ শেষ', n: summary.expired, icon: AlertTriangle, tone: 'border-destructive bg-destructive/10 text-destructive', to: { tab: 'users', filter: 'expired', page: '1' } },
    { k: 'arrears', l: 'টাকা বাকি', n: summary.arrears, icon: Wallet, tone: 'border-destructive bg-destructive/10 text-destructive', to: { tab: 'users', filter: 'arrears', page: '1' } },
    { k: 'req', l: 'পাসওয়ার্ডের আবেদন', n: pending, icon: KeyRound, tone: 'border-primary bg-primary/10 text-primary', to: { tab: 'requests' } },
  ];
  const stats = [
    { l: 'মোট সদস্য', v: summary.total, icon: Users }, { l: 'চালু সদস্য', v: summary.active, icon: Users },
    { l: 'এই মাসে নতুন', v: summary.new_month, icon: UserPlus }, { l: 'এখন অনলাইন', v: summary.online ?? 0, icon: Wifi },
    { l: 'এই মাসে পেয়েছেন', v: '৳' + summary.paid_month.toLocaleString('en-US'), icon: Banknote }, { l: 'হোল্ডে', v: summary.hold, icon: Users }, { l: 'ট্রায়াল চলছে', v: summary.trial ?? 0, icon: Users }, { l: 'ইমেইল যাচাই বাকি', v: summary.unverified ?? 0, icon: Users },
  ];
  return <section className="space-y-6">
    <div><h2 className="mb-3 text-lg font-bold">আজকের নজর</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{alerts.map(a => <button key={a.k} type="button" onClick={() => go(a.to)} className={`flex items-center gap-3 rounded-xl border-2 p-4 text-left transition hover:scale-[1.02] ${a.n ? a.tone : 'border-border bg-card text-muted-foreground'}`}>
        <a.icon className="h-7 w-7 shrink-0" /><span><strong className="block text-3xl leading-none tabular-nums">{a.n}</strong><span className="text-sm font-semibold text-foreground">{a.l}</span></span></button>)}</div>
      {alerts.every(a => !a.n) && <p className="mt-2 text-sm text-success">সব ঠিক আছে — আজ জরুরি কিছু নেই।</p>}
    </div>
    <div><h2 className="mb-3 text-lg font-bold">ব্যবসার হিসাব</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{stats.map(s => <div key={s.l} className="rounded-xl border-2 border-border bg-card p-4"><s.icon className="mb-1 h-5 w-5 text-primary" /><strong className="block text-2xl tabular-nums">{s.v}</strong><span className="text-sm text-muted-foreground">{s.l}</span></div>)}</div>
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-xl border-2 border-border bg-card p-4"><h3 className="mb-2 font-bold">শীঘ্রই মেয়াদ শেষ</h3>
        {soon.length ? <ul className="divide-y divide-border">{soon.map(m => { const d = daysLeft(m.access.subscription_end); const ph = (m.phones?.[0]?.number || m.phone || '').replace(/\D/g, ''); return <li key={m.id} className="flex items-center justify-between gap-2 py-2">
          <button type="button" className="min-w-0 text-left" onClick={() => go({ tab: 'users', user: m.id })}><b className="block truncate">{m.full_name || m.email}</b><span className="text-xs text-warning">আর {d} দিন বাকি</span></button>
          {ph && <a className="flex shrink-0 items-center gap-1 rounded-lg border-2 border-success px-2 py-1 text-xs font-semibold text-success" target="_blank" rel="noreferrer" href={`https://wa.me/${ph.startsWith('0') ? '88' + ph : ph}?text=${encodeURIComponent(`আসসালামু আলাইকুম, আপনার PressForma মেয়াদ আর ${d} দিনে শেষ হবে। নবায়ন করতে যোগাযোগ করুন।`)}`}><MessageCircle className="h-4 w-4" />মনে করান</a>}
        </li>; })}</ul> : <p className="text-sm text-muted-foreground">৭ দিনের মধ্যে কারো মেয়াদ শেষ হচ্ছে না।</p>}
      </div>
      <div className="rounded-xl border-2 border-border bg-card p-4"><h3 className="mb-2 font-bold">সাম্প্রতিক ঘটনা</h3>
        {recent.length ? <ul className="divide-y divide-border">{recent.map(r => <li key={String(r.id)} className="flex justify-between gap-2 py-2 text-sm"><span>{ACTIONS[String(r.action)] || String(r.action)}</span><span className="shrink-0 text-xs text-muted-foreground">{new Date(String(r.created_at)).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span></li>)}</ul> : <p className="text-sm text-muted-foreground">এখনো কিছু নেই।</p>}
        <button type="button" className="mt-2 text-sm font-semibold text-primary" onClick={() => go({ tab: 'audit' })}>সব ইতিহাস দেখুন →</button>
      </div>
    </div>
  </section>;
}
