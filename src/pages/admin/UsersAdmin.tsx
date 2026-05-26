import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Users, Info, ExternalLink } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function UsersAdmin() {
  const { data: roles = [], isLoading } = useQuery({
    queryKey: ["admin-user-roles"],
    queryFn: async () => {
      const { data } = await supabase.from("user_roles").select("user_id, role, created_at").order("created_at", { ascending: false });
      return data || [];
    },
  });

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Users className="h-6 w-6" /> ইউজার ম্যানেজমেন্ট
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          নতুন user যোগ করুন backend থেকে — এখান থেকে শুধু role view করতে পারবেন।
        </p>
      </div>

      <Card className="border-amber-500/40 bg-amber-50/50 dark:bg-amber-950/20">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Info className="h-4 w-4 text-amber-600" /> নতুন user কীভাবে যোগ করবেন
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-3">
          <ol className="list-decimal pl-5 space-y-2 text-muted-foreground">
            <li>
              Lovable Cloud → <strong>Users</strong> tab-এ যান এবং নতুন user create করুন (email + password)।
            </li>
            <li>
              তারপর Lovable Cloud → <strong>Database</strong> → <code className="bg-muted px-1 rounded text-xs">user_roles</code> table-এ যান।
            </li>
            <li>
              নতুন row insert করুন: <code className="bg-muted px-1 rounded text-xs">user_id</code> = সদ্য তৈরি user-এর ID,
              <code className="bg-muted px-1 rounded text-xs ml-1">role</code> = <code className="bg-muted px-1 rounded text-xs">admin</code> অথবা <code className="bg-muted px-1 rounded text-xs">staff</code>।
            </li>
            <li>User এবার login করতে পারবে।</li>
          </ol>
          <div className="text-xs text-muted-foreground pt-2 border-t">
            <strong className="text-foreground">Role পার্থক্য:</strong> Admin সব edit/delete করতে পারে। Staff শুধু view + download করতে পারে।
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">বর্তমান roles ({roles.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
          ) : roles.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">কোনো role assigned নেই।</p>
          ) : (
            <div className="space-y-2">
              {roles.map((r: any) => (
                <div key={`${r.user_id}-${r.role}`} className="flex items-center justify-between px-3 py-2 border border-border rounded-lg bg-card">
                  <code className="text-xs text-muted-foreground truncate flex-1">{r.user_id}</code>
                  <Badge variant={r.role === "admin" ? "default" : "secondary"}>{r.role}</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
