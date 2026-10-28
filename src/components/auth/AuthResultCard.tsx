import { Link } from 'react-router-dom';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** Branded result screen for email verification / password change. intl → English only. */
export function AuthResultCard({ ok, intl, bn, en, action }: { ok: boolean; intl?: boolean; bn: { title: string; text: string }; en: { title: string; text: string }; action: { bn: string; en: string; to: string } }) {
  const Icon = ok ? CheckCircle2 : AlertTriangle;
  return <main className="min-h-[80vh] grid place-items-center bg-gradient-to-b from-primary/10 to-background px-4 py-12" data-no-tx>
    <div className="w-full max-w-md rounded-3xl border-2 bg-card shadow-xl overflow-hidden text-center">
      <div className="bg-primary py-8 relative">
        <img src="/android-chrome-192x192.png" alt="PressForma" className="mx-auto h-16 w-16 rounded-full bg-background p-1" />
        <p className="mt-2 text-lg font-bold text-primary-foreground">PressForma</p>
      </div>
      <div className="p-6 space-y-4">
        <div className={`relative z-10 mx-auto -mt-14 grid h-20 w-20 place-items-center rounded-full border-4 border-card ${ok ? 'bg-success text-success-foreground' : 'bg-warning text-warning-foreground'}`}><Icon className="h-11 w-11" /></div>
        {!intl && <div><h1 className="text-xl font-bold">{bn.title}</h1><p className="mt-1 text-muted-foreground">{bn.text}</p></div>}
        {!intl && <hr />}
        <div><h2 className={intl ? 'text-xl font-bold' : 'text-lg font-semibold'}>{en.title}</h2><p className="mt-1 text-muted-foreground">{en.text}</p></div>
        <Button asChild size="lg" className="w-full"><Link to={action.to}>{intl ? action.en : `${action.bn} / ${action.en}`}</Link></Button>
      </div>
    </div>
  </main>;
}
