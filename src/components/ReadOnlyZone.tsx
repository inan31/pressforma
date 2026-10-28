import type { ReactNode, SyntheticEvent } from 'react';
import { Lock } from 'lucide-react';
import { toast } from 'sonner';
import { GmailIcon, WhatsAppIcon } from '@/components/BrandIcons';
import { Link } from 'react-router-dom';
import { useI18n } from '@/lib/i18n';
import { useAuth } from '@/hooks/useAuth';
import { accessKind, accessText } from '@/lib/accessMessage';
import { useBusinessInfo } from '@/lib/businessInfo';

export const CONTACT_PHONE = '+8801850880083';
export const CONTACT_EMAIL = 'pressforma.online@gmail.com';

export function ReadOnlyBanner() {
  const { lang } = useI18n(); const bn = lang === 'bn'; const { access } = useAuth();
  const kind = accessKind(access); const biz = useBusinessInfo(); const CONTACT_PHONE = biz.whatsapp || biz.phone; const CONTACT_EMAIL = biz.email;
  if (kind === 'trial_over' || kind === 'expired' || kind === 'pending') { const m = accessText(kind, bn)!;
    return <div className="border-b-2 border-warning/60 bg-warning/15"><div className="container flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2 text-sm"><Lock className="h-4 w-4 shrink-0 text-warning" /><span className="font-semibold">{m.title} — {m.body}</span><Link to="/plans" data-ro-ok className="rounded-md bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground">{bn ? 'প্ল্যান ও দাম' : 'Plans & pricing'}</Link></div></div>; }
  return (
    <div className="border-b-2 border-warning/60 bg-warning/15">
      <div className="container flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2 text-sm">
        <Lock className="h-4 w-4 shrink-0 text-warning" />
        <span className="font-semibold">{bn ? 'আপনার সেবা স্থগিত — শুধু দেখা ও ডাউনলোড করা যাবে। নবায়নের জন্য যোগাযোগ করুন:' : 'Your service is paused — you can only view and download. Contact us to renew:'}</span>
        <a href={`https://wa.me/${CONTACT_PHONE.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" data-ro-ok className="inline-flex items-center gap-1.5 rounded-md bg-success px-2.5 py-1 text-xs font-bold text-success-foreground"><WhatsAppIcon className="h-4 w-4" />WhatsApp {CONTACT_PHONE}</a>
        {CONTACT_EMAIL && <a href={`mailto:${CONTACT_EMAIL}`} data-ro-ok className="inline-flex items-center gap-1.5 rounded-md border-2 border-border bg-card px-2.5 py-1 text-xs font-bold text-foreground"><GmailIcon className="h-4 w-4" />{CONTACT_EMAIL}</a>}
      </div>
    </div>
  );
}

const EDIT_INPUT = 'input:not([type=search]):not([data-ro-ok]), textarea, select, [contenteditable=true]';
/** Lets members look, open, play, share and download; any add/change/delete tap is stopped with a short message. */
export default function ReadOnlyZone({ children }: { children: ReactNode }) {
  const { lang } = useI18n(); const bn = lang === 'bn';
  const say = () => toast.info(bn ? 'সেবা স্থগিত — এখন শুধু দেখা যাবে, কিছু বদলানো যাবে না।' : 'Service paused — view only, nothing can be changed.', { id: 'ro' });
  const isSearch = (el: Element) => el instanceof HTMLInputElement && (el.type === 'search' || /খুঁজুন|search/i.test(el.placeholder));
  const click = (e: SyntheticEvent) => {
    const t = e.target as Element;
    if (t.closest('[data-ro-ok]') || t.closest('a[href]') || t.closest('audio,video')) return;
    const hit = t.closest('button,[role=button],[role=checkbox],[role=switch],[role=menuitem],label,input[type=file],input[type=checkbox],input[type=radio]');
    if (hit) { e.preventDefault(); e.stopPropagation(); say(); }
  };
  const typing = (e: SyntheticEvent) => {
    const t = e.target as Element;
    if (!t.matches?.(EDIT_INPUT) || isSearch(t) || t.closest('[data-ro-ok]')) return;
    e.preventDefault(); e.stopPropagation(); say();
  };
  const key = (e: React.KeyboardEvent) => {
    const t = e.target as Element;
    if (!t.matches?.(EDIT_INPUT) || isSearch(t) || t.closest('[data-ro-ok]')) return;
    if (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Delete' || e.key === 'Enter') { e.preventDefault(); say(); }
  };
  return (
    <div className="ro-zone" onClickCapture={click} onPointerDownCapture={(e) => { const t = e.target as Element; if (t.closest('[role=combobox],[data-radix-select-trigger]') && !t.closest('[data-ro-ok]')) { e.preventDefault(); e.stopPropagation(); say(); } }}
      onBeforeInputCapture={typing} onPasteCapture={typing} onDropCapture={typing} onKeyDownCapture={key}>
      {children}
    </div>
  );
}
