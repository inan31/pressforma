import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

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
  if (!user) return <Navigate to="/auth" replace state={{ from: location.pathname }} />;
  const allowed = ['/account','/contact','/about','/terms-privacy','/refund-policy'];
  if (!isAdmin && access?.status !== 'active' && !allowed.includes(location.pathname)) return <Navigate to="/account" replace />;
  return <Outlet />;
}
