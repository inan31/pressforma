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
    if (error) { setSw(prev); toast.error("Save failed"); } else toast.success("Saved");
  }
  const Row = ({ k, label }: { k: keyof SignupSwitch; label: string }) => (
    <label className="flex items-center justify-between gap-3 rounded-xl border-2 border-border p-3 font-semibold"><span>{label} — {sw[k] ? "ON" : "OFF"}</span><Switch checked={sw[k]} onCheckedChange={(v) => change({ ...sw, [k]: v })} /></label>
  );
  return (
    <div className="space-y-3 rounded-2xl border-2 border-border bg-surface p-4">
      <div><h2 className="text-lg font-bold">Self-Registration Switches</h2><p className="text-sm text-muted-foreground">When turned off, visitors from that region cannot self-register. Admins can still create accounts manually.</p></div>
      <Row k="bd" label="Bangladesh Self-Registration" />
      <Row k="intl" label="International Self-Registration" />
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
    if (error) toast.error("Save failed"); else toast.success("Saved");
  }
  const F = (label: string, k: keyof HomeHero) => (
    <label className="block text-sm font-semibold"><span className="mb-1 block">{label}</span><Textarea rows={2} value={d[k]} onChange={(e) => setD((x) => ({ ...x, [k]: e.target.value }))} data-no-tx /></label>
  );
  return (
    <div className="space-y-3 rounded-2xl border-2 border-border bg-surface p-4">
      <div><h2 className="text-lg font-bold">Homepage Main Headline</h2><p className="text-sm text-muted-foreground">Leave a field empty to keep the default text.</p></div>
      <div className="grid gap-3 md:grid-cols-2">
        {F("Headline (Bangla)", "title_bn")}{F("Headline (English)", "title_en")}
        {F("Subheadline (Bangla)", "sub_bn")}{F("Subheadline (English)", "sub_en")}
      </div>
      <Button onClick={save} disabled={busy}><Save />Save</Button>
    </div>
  );
}
