import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, ExternalLink, Loader2, Plus, RotateCcw, Save, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { normalizePage, SITE_DEFAULTS, SITE_SLUGS, type SitePageData, type SiteSlug } from "@/lib/sitePages";
import { sectionIcon } from "@/components/info/InfoPageShell";
import { cn } from "@/lib/utils";

const ICONS = ["BookOpen", "Factory", "Target", "Eye", "HeartHandshake", "Calculator", "ShieldCheck", "FileCheck2", "Scale", "CreditCard", "Database", "LockKeyhole", "CalendarClock", "History", "Mail", "Phone", "MapPin", "CircleHelp", "ClipboardCheck", "WalletCards", "MessageCircle", "Users", "Award", "Sparkles", "Printer", "Globe2", "Clock", "FileText"];

export default function SitePagesManager() {
  const [slug, setSlug] = useState<SiteSlug>("about");
  const [page, setPage] = useState<SitePageData>(SITE_DEFAULTS.about);
  const [busy, setBusy] = useState(false);
  const [ai, setAi] = useState("");
  const [aiBusy, setAiBusy] = useState(false);

  useEffect(() => {
    setPage(SITE_DEFAULTS[slug]);
    supabase.from("site_pages").select("data").eq("slug", slug).maybeSingle().then(({ data }) => { if (data) setPage(normalizePage(slug, data.data)); });
  }, [slug]);

  const setSec = (i: number, patch: Partial<SitePageData["sections"][number]>) => setPage(p => ({ ...p, sections: p.sections.map((s, j) => j === i ? { ...s, ...patch } : s) }));
  const move = (i: number, d: number) => setPage(p => { const j = i + d; if (j < 0 || j >= p.sections.length) return p; const n = [...p.sections]; [n[i], n[j]] = [n[j], n[i]]; return { ...p, sections: n }; });

  async function save() {
    setBusy(true);
    const { error } = await supabase.from("site_pages").upsert({ slug, data: JSON.parse(JSON.stringify(page)), updated_at: new Date().toISOString() });
    setBusy(false);
    if (error) toast.error("Save failed"); else toast.success("Published");
  }
  async function runAi() {
    if (!ai.trim()) return toast.error("Enter your draft text first");
    setAiBusy(true);
    const { data, error } = await supabase.functions.invoke("site-page-ai", { body: { page: slug === "terms" ? "terms, privacy and refund policy — one combined page; keep refund sections too" : slug, text: ai } });
    setAiBusy(false);
    if (error || !data?.page) return toast.error("AI formatting failed — please try again later");
    setPage(normalizePage(slug, data.page));
    toast.success("AI draft ready — review and click 'Publish'");
  }

  const path = SITE_SLUGS.find(s => s.slug === slug)!.path;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">{SITE_SLUGS.map(s => <button key={s.slug} onClick={() => setSlug(s.slug)} className={cn("rounded-full border-2 px-4 py-2 text-sm font-bold", slug === s.slug ? "border-primary bg-primary text-primary-foreground" : "border-border")}>{s.labelEn}</button>)}</div>

      <section className="rounded-2xl border-2 border-primary/30 bg-primary/5 p-4">
        <h3 className="flex items-center gap-2 font-bold"><Sparkles className="h-5 w-5 text-primary" />Format with AI</h3>
        <p className="mt-1 text-sm text-muted-foreground">Paste rough notes in English or Bangla. AI will organize them into bilingual sections below for you to review before publishing.</p>
        <Textarea value={ai} onChange={e => setAi(e.target.value)} rows={4} className="mt-3 bg-surface" placeholder="e.g. We have been building print press costing tools since 2025..." />
        <Button className="mt-3" onClick={runAi} disabled={aiBusy}>{aiBusy ? <Loader2 className="animate-spin" /> : <Sparkles />}Format with AI</Button>
      </section>

      <section className="grid gap-3 rounded-2xl border-2 border-border p-4 md:grid-cols-2">
        <label className="text-sm font-semibold">Title (Bangla)<Input value={page.title_bn} onChange={e => setPage({ ...page, title_bn: e.target.value })} /></label>
        <label className="text-sm font-semibold">Title (English)<Input value={page.title_en} onChange={e => setPage({ ...page, title_en: e.target.value })} /></label>
        <label className="text-sm font-semibold">Subtitle (Bangla)<Textarea rows={2} value={page.sub_bn} onChange={e => setPage({ ...page, sub_bn: e.target.value })} /></label>
        <label className="text-sm font-semibold">Subtitle (English)<Textarea rows={2} value={page.sub_en} onChange={e => setPage({ ...page, sub_en: e.target.value })} /></label>
      </section>

      {page.sections.map((s, i) => { const Icon = sectionIcon(s.icon); return (
        <section key={i} className="space-y-3 rounded-2xl border-2 border-border p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-accent text-accent-foreground"><Icon className="h-5 w-5" /></span>
            <strong>Section {i + 1}</strong>
            <select value={s.icon} onChange={e => setSec(i, { icon: e.target.value })} className="h-9 rounded-md border border-input bg-background px-2 text-sm">{ICONS.map(n => <option key={n}>{n}</option>)}</select>
            <span className="ml-auto flex gap-1">
              <Button size="icon" variant="outline" onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp /></Button>
              <Button size="icon" variant="outline" onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown /></Button>
              <Button size="icon" variant="outline" className="text-destructive" onClick={() => confirm("Delete this section?") && setPage(p => ({ ...p, sections: p.sections.filter((_, j) => j !== i) }))} aria-label="Delete"><Trash2 /></Button>
            </span>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <Input value={s.title_bn} onChange={e => setSec(i, { title_bn: e.target.value })} placeholder="Title (Bangla)" />
            <Input value={s.title_en} onChange={e => setSec(i, { title_en: e.target.value })} placeholder="Title (English)" />
            <Textarea rows={4} value={s.body_bn} onChange={e => setSec(i, { body_bn: e.target.value })} placeholder="Bangla text — one point per line" />
            <Textarea rows={4} value={s.body_en} onChange={e => setSec(i, { body_en: e.target.value })} placeholder="English text — one point per line" />
          </div>
          {slug === "contact" && <p className="text-xs text-muted-foreground">Enter multiple phone numbers or emails on separate lines so each one is clickable on the page.</p>}
        </section>
      ); })}

      <div className="sticky bottom-20 flex flex-wrap gap-2 rounded-2xl border-2 border-border bg-surface p-3 shadow-lg">
        <Button variant="outline" onClick={() => setPage(p => ({ ...p, sections: [...p.sections, { icon: "FileText", title_bn: "", title_en: "", body_bn: "", body_en: "" }] }))}><Plus />Add Section</Button>
        <Button variant="outline" onClick={() => confirm("Reset to original default copy? (Changes won't go live until you click Publish)") && setPage(SITE_DEFAULTS[slug])}><RotateCcw />Reset Defaults</Button>
        <Button variant="outline" asChild><a href={path} target="_blank" rel="noreferrer"><ExternalLink />View Page</a></Button>
        <Button className="ml-auto" onClick={save} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Save />}Publish</Button>
      </div>
    </div>
  );
}
