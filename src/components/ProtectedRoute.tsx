import { useBusinessInfo, waDigits, withContact } from '@/lib/businessInfo';
import { GmailIcon, WhatsAppIcon } from "@/components/BrandIcons";
import { Navigate, Outlet, useLocation, Link } from "react-router-dom";
import { Loader2, Lock } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { readOnlyAllowed, readOnlyGuarded } from '@/lib/readOnlyRules';
import { accessKind, accessText } from '@/lib/accessMessage';
import ReadOnlyZone, { ReadOnlyBanner } from '@/components/ReadOnlyZone';

// Held/expired members keep view-only pages (saved work, cash memos, notes, order/staff books); calculators show a lock page.

export default function ProtectedRoute({ requireAuth = true }: { requireAuth?: boolean }) {
  const { user, loading, accessLoading, readOnly, access } = useAuth();
  const location = useLocation();
  const biz = useBusinessInfo();

  if (!requireAuth && !user) {
    return <Outlet />;
  }
  if (loading || accessLoading) {
    return (
      <div className="grid place-items-center py-24 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }
  if (!user) return <Navigate to="/signin" replace state={{ from: location.pathname + location.search + location.hash }} />;
  if (readOnly && !readOnlyAllowed(location.pathname, location.search)) {
    return (
      <div className="mx-auto my-16 max-w-md space-y-4 rounded-2xl border-2 border-destructive/50 bg-card p-6 text-center">
        <Lock className="mx-auto h-10 w-10 text-destructive" />
        {(() => { const k = accessKind(access); const m = k !== 'hold' && k !== 'ok' ? accessText(k, true) : null; return m ? <><h1 className="text-xl font-bold">{m.title}</h1><p className="text-sm text-muted-foreground">{withContact(m.body, biz)}</p><Link to="/plans" className="block rounded-lg bg-primary px-4 py-3 font-bold text-primary-foreground">প্ল্যান ও দাম দেখুন</Link></> : <><h1 className="text-xl font-bold">সেবা স্থগিত — নবায়নের জন্য যোগাযোগ করুন</h1><p className="text-sm text-muted-foreground">এই অংশটি এখন বন্ধ। আপনার পুরোনো সেভ করা কাজ ও নোট দেখা এবং ডাউনলোড করা যাবে।</p></>; })()}
        <a href={`https://wa.me/${waDigits(biz.whatsapp)}`} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-lg bg-success px-4 py-3 font-bold text-primary-foreground"><WhatsAppIcon className="h-5 w-5" />WhatsApp: {biz.whatsapp}</a>
        {biz.email && <a href={`mailto:${biz.email}`} className="flex items-center justify-center gap-2 break-all rounded-lg border-2 border-border bg-card px-4 py-3 font-bold text-foreground"><GmailIcon className="h-5 w-5 shrink-0" />Gmail: {biz.email}</a>}
        <div className="grid grid-cols-2 gap-2 text-sm font-semibold">
          <Link to="/quotes" className="rounded-lg border-2 border-border px-3 py-2">আগের সেভ করা কাজ</Link>
          <Link to="/notes" className="rounded-lg border-2 border-border px-3 py-2">নোট</Link>
          <Link to="/orders" className="rounded-lg border-2 border-border px-3 py-2">অর্ডারের খাতা</Link>
          <Link to="/parties" className="rounded-lg border-2 border-border px-3 py-2">কর্মচারী ও অন্যান্য খাতা</Link>
        </div>
      </div>
    );
  }
  if (readOnly) return <><ReadOnlyBanner />{readOnlyGuarded(location.pathname) ? <ReadOnlyZone><Outlet /></ReadOnlyZone> : <Outlet />}</>;
  return <Outlet />;
}
