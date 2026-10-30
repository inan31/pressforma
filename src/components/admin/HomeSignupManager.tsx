import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { HOME_HERO_DEFAULT, normalizeHomeHero, normalizeSignupSwitch, type HomeHero, type SignupSwitch } from "@/lib/sitePages/homeSignup";

export function SignupSwitchManager() {
  const [sw, setSw] = useState<SignupSwitch>({ bd: true, intl: true });
  useEffect(() => { supabase.from("site_pages").select("data").eq("slug", "signup-switch").maybeSingle().then(({ data }) => { if (data) setSw(normalizeSignupSwitch(data.data)); }); }, []);
  async function change(next: SignupSwitch) {
    const prev = sw; setSw(next);
    const { error } = await supabase.from("site_pages").upsert({ slug: "signup-switch", data: next as never, updated_at: new Date().toISOString() });
    if (error) { setSw(prev); toast.error("সেভ হয়নি"); } else toast.success("সেভ হয়েছে");
  }
  const Row = ({ k, label }: { k: keyof SignupSwitch; label: string }) => (
    <label className="flex items-center justify-between gap-3 rounded-xl border-2 border-border p-3 font-semibold"><span>{label} — {sw[k] ? "চালু" : "বন্ধ"}</span><Switch checked={sw[k]} onCheckedChange={(v) => change({ ...sw, [k]: v })} /></label>
  );
  return (
    <div className="space-y-3 rounded-2xl border-2 border-border bg-surface p-4">
      <div><h2 className="text-lg font-bold">নতুন আবেদন চালু / বন্ধ</h2><p className="text-sm text-muted-foreground">বন্ধ থাকলে ওই দেশের কেউ নিজে অ্যাকাউন্ট খোলার আবেদন করতে পারবে না। আপনি Admin থেকে অ্যাকাউন্ট খুলতে পারবেন।</p></div>
      <Row k="bd" label="বাংলাদেশ থেকে নতুন আবেদন" />
      <Row k="intl" label="বিদেশ থেকে নতুন আবেদন" />
    </div>
  );
}

export function HomeHeroManager() {
  const [d, setD] = useState<HomeHero>(HOME_HERO_DEFAULT);
  const [busy, setBusy] = useState(false);
  useEffect(() => { supabase.from("site_pages").select("data").eq("slug", "home-hero").maybeSingle().then(({ data }) => { if (data) setD(normalizeHomeHero(data.data)); }); }, []);
  async function save() {
    setBusy(true);
    const { error } = await supabase.from("site_pages").upsert({ slug: "home-hero", data: d as never, updated_at: new Date().toISOString() });
    setBusy(false);
    if (error) toast.error("সেভ হয়নি"); else toast.success("সেভ হয়েছে");
  }
  const F = (label: string, k: keyof HomeHero) => (
    <label className="block text-sm font-semibold"><span className="mb-1 block">{label}</span><Textarea rows={2} value={d[k]} onChange={(e) => setD((x) => ({ ...x, [k]: e.target.value }))} data-no-tx /></label>
  );
  return (
    <div className="space-y-3 rounded-2xl border-2 border-border bg-surface p-4">
      <div><h2 className="text-lg font-bold">হোমপেজের বড় শিরোনাম</h2><p className="text-sm text-muted-foreground">ঘর খালি রাখলে আগের লেখাই দেখাবে।</p></div>
      <div className="grid gap-3 md:grid-cols-2">
        {F("শিরোনাম (বাংলা)", "title_bn")}{F("Headline (English)", "title_en")}
        {F("নিচের লাইন (বাংলা)", "sub_bn")}{F("Sub line (English)", "sub_en")}
      </div>
      <Button onClick={save} disabled={busy}><Save />সেভ করুন</Button>
    </div>
  );
}
