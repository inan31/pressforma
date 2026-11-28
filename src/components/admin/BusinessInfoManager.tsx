import { useEffect, useState } from "react";
import { Save, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { BUSINESS_DEFAULT, loadBusiness, normalizeBusiness, MULTI, type BusinessInfo } from "@/lib/businessInfo";

export default function BusinessInfoManager() {
  const [d, setD] = useState<BusinessInfo>(BUSINESS_DEFAULT);
  const [busy, setBusy] = useState(false);
  useEffect(() => { supabase.from("site_pages").select("data").eq("slug", "business-info").maybeSingle().then(({ data }) => { if (data) setD(normalizeBusiness(data.data)); }); }, []);
  const set = (k: keyof BusinessInfo) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setD((x) => ({ ...x, [k]: e.target.value }));
  async function save() {
    setBusy(true);
    const clean = normalizeBusiness(d);
    const { error } = await supabase.from("site_pages").upsert({ slug: "business-info", data: clean as never, updated_at: new Date().toISOString() });
    setBusy(false);
    if (error) toast.error("Save failed"); else { toast.success("Saved — updated across all pages"); void loadBusiness(true); }
  }
  const F = (label: string, k: keyof BusinessInfo, area?: boolean) => (
    <label className="block text-sm font-semibold"><span className="mb-1 block">{label}</span>{area ? <Textarea rows={3} value={d[k] as string} onChange={set(k)} data-no-tx /> : <Input value={d[k] as string} onChange={set(k)} data-no-tx />}</label>
  );
  const M = (label: string, many: keyof BusinessInfo) => {
    const list = (d[many] as string[] | undefined) ?? [d[MULTI.find(m => m[1] === many)![0]] as string];
    const put = (l: string[]) => setD((x) => { const one = MULTI.find(m => m[1] === many)![0]; return { ...x, [many]: l, [one]: l[0] ?? "" }; });
    return <div className="space-y-2 rounded-xl border-2 border-border p-3 text-sm font-semibold"><span className="block">{label}</span>
      {list.map((v, i) => <div key={i} className="flex gap-2"><Input data-no-tx value={v} onChange={e => put(list.map((x, j) => j === i ? e.target.value : x))} />
        {list.length > 1 && <Button type="button" size="icon" variant="ghost" className="text-destructive" aria-label="Delete" onClick={() => put(list.filter((_, j) => j !== i))}><Trash2 /></Button>}</div>)}
      <Button type="button" size="sm" variant="outline" onClick={() => put([...list, ""])}><Plus />Add More</Button></div>;
  };
  return (
    <div className="space-y-3 rounded-2xl border-2 border-border bg-surface p-4">
      <div><h2 className="text-lg font-bold">Business Contact Info</h2><p className="text-sm text-muted-foreground">The first number/email is used as primary in messages. Updating here updates Home, Footer, Menu, Checkout, Account, reminders, and locked screens together.</p></div>
      <div className="grid gap-3 md:grid-cols-2">
        {M("Phone Numbers", "phones")}{M("WhatsApp Numbers", "whatsapps")}{M("Email Addresses", "emails")}{M("Addresses", "addresses")}
      </div>
      <p className="text-sm text-muted-foreground">Reminder message templates are edited in the "Notice Board" tab.</p>
      <Button onClick={save} disabled={busy}><Save />Save</Button>
    </div>
  );
}
