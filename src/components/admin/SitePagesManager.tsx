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
    if (error) toast.error("সেভ হয়নি"); else toast.success("প্রকাশ হয়েছে");
  }
  async function runAi() {
    if (!ai.trim()) return toast.error("আগে নিজের লেখা দিন");
    setAiBusy(true);
    const { data, error } = await supabase.functions.invoke("site-page-ai", { body: { page: slug === "terms" ? "terms, privacy and refund policy — one combined page; keep refund sections too" : slug, text: ai } });
    setAiBusy(false);
    if (error || !data?.page) return toast.error("AI সাজাতে পারেনি, পরে আবার চেষ্টা করুন");
    setPage(normalizePage(slug, data.page));
    toast.success("AI সাজিয়ে দিয়েছে — দেখে নিয়ে 'প্রকাশ করুন' চাপুন");
  }

  const path = SITE_SLUGS.find(s => s.slug === slug)!.path;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">{SITE_SLUGS.map(s => <button key={s.slug} onClick={() => setSlug(s.slug)} className={cn("rounded-full border-2 px-4 py-2 text-sm font-bold", slug === s.slug ? "border-primary bg-primary text-primary-foreground" : "border-border")}>{s.label}</button>)}</div>

      <section className="rounded-2xl border-2 border-primary/30 bg-primary/5 p-4">
        <h3 className="flex items-center gap-2 font-bold"><Sparkles className="h-5 w-5 text-primary" />AI দিয়ে সাজান</h3>
        <p className="mt-1 text-sm text-muted-foreground">যা লিখতে চান এলোমেলোভাবে লিখুন (বাংলা বা ইংরেজি)। AI বাংলা ও ইংরেজিতে সুন্দর ভাগে সাজিয়ে নিচে বসিয়ে দেবে। দেখে নিয়ে প্রকাশ করবেন।</p>
        <Textarea value={ai} onChange={e => setAi(e.target.value)} rows={4} className="mt-3 bg-surface" placeholder="যেমন: আমরা ২০২৫ থেকে কাজ করছি, প্রেসের হিসাব সহজ করাই লক্ষ্য..." />
        <Button className="mt-3" onClick={runAi} disabled={aiBusy}>{aiBusy ? <Loader2 className="animate-spin" /> : <Sparkles />}AI দিয়ে সাজাও</Button>
      </section>

      <section className="grid gap-3 rounded-2xl border-2 border-border p-4 md:grid-cols-2">
        <label className="text-sm font-semibold">শিরোনাম (বাংলা)<Input value={page.title_bn} onChange={e => setPage({ ...page, title_bn: e.target.value })} /></label>
        <label className="text-sm font-semibold">Title (English)<Input value={page.title_en} onChange={e => setPage({ ...page, title_en: e.target.value })} /></label>
        <label className="text-sm font-semibold">ছোট বিবরণ (বাংলা)<Textarea rows={2} value={page.sub_bn} onChange={e => setPage({ ...page, sub_bn: e.target.value })} /></label>
        <label className="text-sm font-semibold">Subtitle (English)<Textarea rows={2} value={page.sub_en} onChange={e => setPage({ ...page, sub_en: e.target.value })} /></label>
      </section>

      {page.sections.map((s, i) => { const Icon = sectionIcon(s.icon); return (
        <section key={i} className="space-y-3 rounded-2xl border-2 border-border p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-accent text-accent-foreground"><Icon className="h-5 w-5" /></span>
            <strong>ভাগ {i + 1}</strong>
            <select value={s.icon} onChange={e => setSec(i, { icon: e.target.value })} className="h-9 rounded-md border border-input bg-background px-2 text-sm">{ICONS.map(n => <option key={n}>{n}</option>)}</select>
            <span className="ml-auto flex gap-1">
              <Button size="icon" variant="outline" onClick={() => move(i, -1)} aria-label="উপরে"><ArrowUp /></Button>
              <Button size="icon" variant="outline" onClick={() => move(i, 1)} aria-label="নিচে"><ArrowDown /></Button>
              <Button size="icon" variant="outline" className="text-destructive" onClick={() => confirm("এই ভাগ মুছবেন?") && setPage(p => ({ ...p, sections: p.sections.filter((_, j) => j !== i) }))} aria-label="মুছুন"><Trash2 /></Button>
            </span>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <Input value={s.title_bn} onChange={e => setSec(i, { title_bn: e.target.value })} placeholder="শিরোনাম (বাংলা)" />
            <Input value={s.title_en} onChange={e => setSec(i, { title_en: e.target.value })} placeholder="Title (English)" />
            <Textarea rows={4} value={s.body_bn} onChange={e => setSec(i, { body_bn: e.target.value })} placeholder="লেখা — প্রতি লাইন একটা পয়েন্ট" />
            <Textarea rows={4} value={s.body_en} onChange={e => setSec(i, { body_en: e.target.value })} placeholder="Text — one point per line" />
          </div>
          {slug === "contact" && <p className="text-xs text-muted-foreground">একাধিক ফোন নম্বর বা ইমেইল হলে প্রতিটি আলাদা লাইনে লিখুন — পাতায় প্রতিটা আলাদা করে চাপা যাবে।</p>}
        </section>
      ); })}

      <div className="sticky bottom-20 flex flex-wrap gap-2 rounded-2xl border-2 border-border bg-surface p-3 shadow-lg">
        <Button variant="outline" onClick={() => setPage(p => ({ ...p, sections: [...p.sections, { icon: "FileText", title_bn: "", title_en: "", body_bn: "", body_en: "" }] }))}><Plus />নতুন ভাগ</Button>
        <Button variant="outline" onClick={() => confirm("আগের মূল লেখায় ফেরত যাবেন? (প্রকাশ না করা পর্যন্ত বদলাবে না)") && setPage(SITE_DEFAULTS[slug])}><RotateCcw />মূল লেখা</Button>
        <Button variant="outline" asChild><a href={path} target="_blank" rel="noreferrer"><ExternalLink />পাতা দেখুন</a></Button>
        <Button className="ml-auto" onClick={save} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Save />}প্রকাশ করুন</Button>
      </div>
    </div>
  );
}
