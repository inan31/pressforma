import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { BD_SIGNUP_DEFAULT, normalizeBdSignup, type BdSignup } from "@/lib/sitePages/bdSignup";

export default function BdSignupManager() {
  const [d, setD] = useState<BdSignup>(BD_SIGNUP_DEFAULT);
  const [busy, setBusy] = useState(false);
  useEffect(() => { supabase.from("site_pages").select("data").eq("slug", "bd-signup").maybeSingle().then(({ data }) => { if (data) setD(normalizeBdSignup(data.data)); }); }, []);
  const set = (k: keyof BdSignup) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setD((x) => ({ ...x, [k]: e.target.value }));
  async function save() {
    setBusy(true);
    const { error } = await supabase.from("site_pages").upsert({ slug: "bd-signup", data: d as never, updated_at: new Date().toISOString() });
    setBusy(false);
    if (error) toast.error("সেভ হয়নি"); else toast.success("সেভ হয়েছে");
  }
  const F = ({ label, k, area }: { label: string; k: keyof BdSignup; area?: boolean }) => (
    <label className="block text-sm font-semibold"><span className="mb-1 block">{label}</span>{area ? <Textarea rows={3} value={d[k]} onChange={set(k)} /> : <Input value={d[k]} onChange={set(k)} data-no-tx />}</label>
  );
  return (
    <div className="space-y-3 rounded-2xl border-2 border-border bg-surface p-4">
      <div><h2 className="text-lg font-bold">বাংলাদেশ থেকে অ্যাকাউন্ট খোলা</h2><p className="text-sm text-muted-foreground">সাইন-ইন পাতার "বাংলাদেশ থেকে" জানালায় এই লেখা ও যোগাযোগ দেখাবে।</p></div>
      <div className="grid gap-3 md:grid-cols-2">
        {F({ label: "শিরোনাম (বাংলা)", k: "title_bn" })}{F({ label: "Title (English)", k: "title_en" })}
        {F({ label: "বিবরণ (বাংলা)", k: "body_bn", area: true })}{F({ label: "Description (English)", k: "body_en", area: true })}
        {F({ label: "WhatsApp নম্বর", k: "whatsapp" })}{F({ label: "ইমেইল", k: "email" })}{F({ label: "ফোন", k: "phone" })}
      </div>
      <Button onClick={save} disabled={busy}><Save />সেভ করুন</Button>
    </div>
  );
}
