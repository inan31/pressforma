import { Navigate, Outlet, useLocation, Link } from "react-router-dom";
import { Loader2, Lock } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { accountEnabled } from '@/lib/adminRules';

// Held/expired members keep read-only pages (saved work, notes, bin, account); calculators show a lock page.
const READ_ONLY_OK = ['/', '/account', '/contact', '/about', '/terms-privacy', '/refund-policy', '/quotes', '/notes', '/recycle-bin', '/books', '/memory-usage'];
const okPath = (p: string) => READ_ONLY_OK.some(a => p === a || (a !== '/' && p.startsWith(a + '/')));

export default function ProtectedRoute() {
  const { user, loading, accessLoading, access, isAdmin } = useAuth();
  const location = useLocation();

  if (loading || accessLoading) {
    return (
      <div className="grid place-items-center py-24 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }
  if (!user) return <Navigate to="/auth" replace state={{ from: location.pathname + location.search + location.hash }} />;
  if (!accountEnabled(access?.status, isAdmin, access?.subscription_end) && !okPath(location.pathname)) {
    return (
      <div className="mx-auto my-16 max-w-md space-y-4 rounded-2xl border-2 border-destructive/50 bg-card p-6 text-center">
        <Lock className="mx-auto h-10 w-10 text-destructive" />
        <h1 className="text-xl font-bold">সেবা স্থগিত — নবায়নের জন্য যোগাযোগ করুন</h1>
        <p className="text-sm text-muted-foreground">এই অংশটি এখন বন্ধ। আপনার পুরোনো সেভ করা কাজ ও নোট দেখা এবং ডাউনলোড করা যাবে।</p>
        <a href="https://wa.me/8801850880083" target="_blank" rel="noreferrer" className="block rounded-lg bg-success px-4 py-3 font-bold text-primary-foreground">WhatsApp: +8801850880083</a>
        <div className="grid grid-cols-2 gap-2 text-sm font-semibold">
          <Link to="/quotes" className="rounded-lg border-2 border-border px-3 py-2">আগের সেভ করা কাজ</Link>
          <Link to="/notes" className="rounded-lg border-2 border-border px-3 py-2">নোট</Link>
        </div>
      </div>
    );
  }
  return <Outlet />;
}
