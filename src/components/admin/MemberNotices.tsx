import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

type N = { id: string; title_bn: string; body_bn: string; level: string; created_at: string; audience: string; target_ids: string[]; enabled: boolean };
const AUD: Record<string, string> = { all: "সবার জন্য", members: "সদস্যদের জন্য", trial: "ট্রায়ালের জন্য", expired: "মেয়াদ শেষদের জন্য", users: "নির্দিষ্ট সদস্য" };

/** Notices this member can receive: everyone-notices plus ones targeted at them; 5 at first, then "see more". */
export default function MemberNotices({ id }: { id: string }) {
  const [rows, setRows] = useState<N[] | null>(null), [more, setMore] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    void (supabase as any).from("notices").select("id,title_bn,body_bn,level,created_at,audience,target_ids,enabled").order("created_at", { ascending: false }).limit(100)
      .then(({ data }: { data: N[] | null }) => setRows((data ?? []).filter(n => !n.target_ids?.length || n.target_ids.includes(id))));
  }, [id]);
  if (!rows) return <p className="text-muted-foreground">তথ্য আসছে…</p>;
  if (!rows.length) return <p className="text-muted-foreground">এই সদস্যের জন্য কোনো নোটিশ নেই</p>;
  const shown = more ? rows : rows.slice(0, 5);
  return <div className="space-y-2">
    {shown.map(n => <div key={n.id} className="rounded-lg border-2 border-border bg-card p-3">
      <div className="flex flex-wrap items-center gap-2 text-xs"><span className="font-semibold text-muted-foreground">{new Date(n.created_at).toLocaleDateString("en-GB")}</span><span className="rounded-full bg-muted px-2 py-0.5">{n.target_ids?.length ? "শুধু এই সদস্য" : AUD[n.audience] ?? n.audience}</span>{!n.enabled && <span className="rounded-full bg-warning/20 px-2 py-0.5 text-warning">বন্ধ</span>}</div>
      <b className="mt-1 block break-words">{n.title_bn}</b>{n.body_bn && <p className="whitespace-pre-line break-words text-sm text-muted-foreground">{n.body_bn}</p>}
    </div>)}
    {rows.length > 5 && <Button type="button" variant="outline" size="sm" onClick={() => setMore(!more)}>{more ? "কম দেখুন" : `আরও দেখুন (${rows.length - 5})`}</Button>}
  </div>;
}
