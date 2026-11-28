import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { GUIDE_DEFAULT, normalizeGuide, type PlansGuide, type GuideRegion } from "@/lib/plansGuide";

/** Admin editor for the Plans page "how to start" steps and questions (site_pages slug 'plans-guide'). */
export default function PlansGuideBox({ region }: { region: GuideRegion }) {
  const [g, setG] = useState<PlansGuide>(GUIDE_DEFAULT);
  const [busy, setBusy] = useState(false);
  useEffect(() => { void supabase.from("site_pages").select("data").eq("slug", "plans-guide").maybeSingle().then(({ data }) => { if (data?.data) setG(normalizeGuide(data.data)); }); }, []);
  const cur = g[region];
  const put = (patch: Partial<PlansGuide[GuideRegion]>) => setG({ ...g, [region]: { ...cur, ...patch } });
  const save = async () => {
    setBusy(true);
    const { error } = await supabase.from("site_pages").upsert({ slug: "plans-guide", data: g as never, updated_at: new Date().toISOString() });
    setBusy(false);
    toast[error ? "error" : "success"](error ? "Save failed" : "Guide saved");
  };
  return (
    <section className="space-y-4 rounded-xl border-2 border-border bg-card p-4" data-no-tx>
      <div><h2 className="text-lg font-bold">Page Copy, Steps & FAQ ({region === "bd" ? "Bangladesh" : "International"})</h2>
        <p className="text-sm text-muted-foreground">Controls the Plans page heading, trial banner, "How to start" steps, and FAQ. Leave blank to use defaults. Use {"{days}"} to insert the trial duration automatically.</p></div>
      <div className="space-y-2"><b className="text-sm">Header Copy</b>
        {([["title", "Heading"], ["subtitle", "Subtitle"], ["banner", "Trial Banner"], ["stepsTitle", "Steps Section Heading"], ["faqTitle", "FAQ Section Heading"]] as const).map(([k, l]) => <label key={k} className="block text-xs font-semibold">{l}<Input value={cur[k]} onChange={e => put({ [k]: e.target.value })} /></label>)}
      </div>
      <div className="space-y-2"><b className="text-sm">How to Start — Steps</b>
        {cur.steps.map((s, i) => <div key={i} className="flex items-center gap-2"><span className="w-6 font-bold">{i + 1}.</span><Input value={s} onChange={e => put({ steps: cur.steps.map((x, j) => j === i ? e.target.value : x) })} /><Button size="icon" variant="ghost" aria-label="Delete" onClick={() => put({ steps: cur.steps.filter((_, j) => j !== i) })}><Trash2 /></Button></div>)}
        <Button size="sm" variant="outline" onClick={() => put({ steps: [...cur.steps, ""] })}><Plus />Add Step</Button>
      </div>
      <div className="space-y-2"><b className="text-sm">Frequently Asked Questions</b>
        {cur.faq.map(([q, a], i) => <div key={i} className="space-y-1 rounded-lg border border-border p-2">
          <div className="flex gap-2"><Input placeholder="Question" value={q} onChange={e => put({ faq: cur.faq.map((x, j) => j === i ? [e.target.value, x[1]] : x) })} /><Button size="icon" variant="ghost" aria-label="Delete" onClick={() => put({ faq: cur.faq.filter((_, j) => j !== i) })}><Trash2 /></Button></div>
          <Textarea rows={2} placeholder="Answer" value={a} onChange={e => put({ faq: cur.faq.map((x, j) => j === i ? [x[0], e.target.value] : x) })} />
        </div>)}
        <Button size="sm" variant="outline" onClick={() => put({ faq: [...cur.faq, ["", ""]] })}><Plus />Add Question</Button>
      </div>
      <div className="flex gap-2"><Button disabled={busy} onClick={save}>Save</Button><Button variant="outline" onClick={() => setG({ ...g, [region]: GUIDE_DEFAULT[region] })}>Reset to Defaults</Button></div>
    </section>
  );
}
