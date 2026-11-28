import { useEffect, useState } from "react";
import { Save, Plus, Trash2, ArrowUp, ArrowDown, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { DISCLAIMER_DEFAULT, normalizeDisclaimer, type DisclaimerContent, type DisclaimerSide } from "@/lib/disclaimerContent";

export default function DisclaimerManager() {
  const [d, setD] = useState<DisclaimerContent>(DISCLAIMER_DEFAULT);
  const [busy, setBusy] = useState(false);
  useEffect(() => { supabase.from("site_pages").select("data").eq("slug", "disclaimer").maybeSingle().then(({ data }) => { if (data) setD(normalizeDisclaimer(data.data)); }); }, []);

  async function save() {
    setBusy(true);
    const clean = normalizeDisclaimer(d);
    const { error } = await supabase.from("site_pages").upsert({ slug: "disclaimer", data: clean as never, updated_at: new Date().toISOString() });
    setBusy(false);
    if (error) toast.error("Save failed"); else { setD(clean); toast.success("Saved — popup text updated"); }
  }

  const put = (lang: "bn" | "en", patch: Partial<DisclaimerSide>) => setD(x => ({ ...x, [lang]: { ...x[lang], ...patch } }));

  const SideEditor = (lang: "bn" | "en", label: string) => {
    const s = d[lang];
    const items = (l: [string, string][]) => put(lang, { items: l });
    const move = (i: number, by: number) => { const l = [...s.items]; const j = i + by; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; items(l); };
    return (
      <div className="space-y-3 rounded-xl border-2 border-border p-3">
        <h3 className="font-bold">{label}</h3>
        <label className="block text-sm font-semibold"><span className="mb-1 block">Title</span><Input data-no-tx value={s.title} onChange={e => put(lang, { title: e.target.value })} /></label>
        <label className="block text-sm font-semibold"><span className="mb-1 block">Intro Text</span><Textarea data-no-tx rows={3} value={s.intro} onChange={e => put(lang, { intro: e.target.value })} /></label>
        <label className="block text-sm font-semibold"><span className="mb-1 block">Points Lead-in Line</span><Input data-no-tx value={s.lead} onChange={e => put(lang, { lead: e.target.value })} /></label>
        <div className="space-y-2">
          <span className="block text-sm font-semibold">Bullet Points</span>
          {s.items.map(([t, b], i) => (
            <div key={i} className="space-y-2 rounded-lg border border-border p-2">
              <div className="flex gap-1">
                <Input data-no-tx placeholder="Point heading" value={t} onChange={e => items(s.items.map((x, j) => j === i ? [e.target.value, x[1]] : x))} />
                <Button type="button" size="icon" variant="ghost" aria-label="Move up" onClick={() => move(i, -1)}><ArrowUp /></Button>
                <Button type="button" size="icon" variant="ghost" aria-label="Move down" onClick={() => move(i, 1)}><ArrowDown /></Button>
                <Button type="button" size="icon" variant="ghost" className="text-destructive" aria-label="Delete" onClick={() => items(s.items.filter((_, j) => j !== i))}><Trash2 /></Button>
              </div>
              <Textarea data-no-tx rows={2} placeholder="Point details" value={b} onChange={e => items(s.items.map((x, j) => j === i ? [x[0], e.target.value] : x))} />
            </div>
          ))}
          <Button type="button" size="sm" variant="outline" onClick={() => items([...s.items, ["", ""]])}><Plus />Add Point</Button>
        </div>
        <label className="block text-sm font-semibold"><span className="mb-1 block">Closing Agreement Line</span><Textarea data-no-tx rows={2} value={s.agreement} onChange={e => put(lang, { agreement: e.target.value })} /></label>
      </div>
    );
  };

  return (
    <div className="space-y-3 rounded-2xl border-2 border-border bg-surface p-4">
      <div>
        <h2 className="text-lg font-bold">Opening Disclaimer Popup</h2>
        <p className="text-sm text-muted-foreground">Text shown in the welcome popup when opening the site. Blank fields fall back to default copy.</p>
      </div>
      <label className="flex items-center gap-3 text-sm font-semibold"><Switch checked={d.enabled} onCheckedChange={v => setD(x => ({ ...x, enabled: v }))} />{d.enabled ? "Popup Enabled" : "Popup Disabled"}</label>
      <label className="block text-sm font-semibold"><span className="mb-1 block">Button Label</span><Input data-no-tx value={d.button} onChange={e => setD(x => ({ ...x, button: e.target.value }))} /></label>
      <div className="grid gap-3 md:grid-cols-2">{SideEditor("bn", "Bangla Section")}{SideEditor("en", "English Section")}</div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={save} disabled={busy}><Save />Save</Button>
        <Button type="button" variant="outline" onClick={() => setD(DISCLAIMER_DEFAULT)}><RotateCcw />Reset to Defaults (click Save to apply)</Button>
      </div>
    </div>
  );
}
