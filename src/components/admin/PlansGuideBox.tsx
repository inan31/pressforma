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
    toast[error ? "error" : "success"](error ? "সংরক্ষণ হয়নি" : "লেখা সংরক্ষিত");
  };
  return (
    <section className="space-y-4 rounded-xl border-2 border-border bg-card p-4" data-no-tx>
      <div><h2 className="text-lg font-bold">পাতার লেখা, ধাপ ও প্রশ্ন ({region === "bd" ? "বাংলাদেশ" : "বিদেশ"})</h2>
        <p className="text-sm text-muted-foreground">প্ল্যান পাতার শিরোনাম, ট্রায়ালের ব্যানার, "কীভাবে শুরু করবেন" আর "সাধারণ প্রশ্ন" এখান থেকে দেখাবে। খালি রাখলে আগের লেখা দেখাবে। লেখায় {"{days}"} লিখলে ট্রায়ালের দিন নিজে বসে যাবে।</p></div>
      <div className="space-y-2"><b className="text-sm">পাতার উপরের লেখা</b>
        {([["title", "শিরোনাম"], ["subtitle", "শিরোনামের নিচের ছোট লেখা"], ["banner", "ট্রায়ালের ব্যানার"], ["stepsTitle", "ধাপ অংশের শিরোনাম"], ["faqTitle", "প্রশ্ন অংশের শিরোনাম"]] as const).map(([k, l]) => <label key={k} className="block text-xs font-semibold">{l}<Input value={cur[k]} onChange={e => put({ [k]: e.target.value })} /></label>)}
      </div>
      <div className="space-y-2"><b className="text-sm">কীভাবে শুরু করবেন — ধাপগুলো</b>
        {cur.steps.map((s, i) => <div key={i} className="flex items-center gap-2"><span className="w-6 font-bold">{i + 1}.</span><Input value={s} onChange={e => put({ steps: cur.steps.map((x, j) => j === i ? e.target.value : x) })} /><Button size="icon" variant="ghost" aria-label="মুছুন" onClick={() => put({ steps: cur.steps.filter((_, j) => j !== i) })}><Trash2 /></Button></div>)}
        <Button size="sm" variant="outline" onClick={() => put({ steps: [...cur.steps, ""] })}><Plus />ধাপ যোগ করুন</Button>
      </div>
      <div className="space-y-2"><b className="text-sm">সাধারণ প্রশ্ন — প্রশ্ন ও উত্তর</b>
        {cur.faq.map(([q, a], i) => <div key={i} className="space-y-1 rounded-lg border border-border p-2">
          <div className="flex gap-2"><Input placeholder="প্রশ্ন" value={q} onChange={e => put({ faq: cur.faq.map((x, j) => j === i ? [e.target.value, x[1]] : x) })} /><Button size="icon" variant="ghost" aria-label="মুছুন" onClick={() => put({ faq: cur.faq.filter((_, j) => j !== i) })}><Trash2 /></Button></div>
          <Textarea rows={2} placeholder="উত্তর" value={a} onChange={e => put({ faq: cur.faq.map((x, j) => j === i ? [x[0], e.target.value] : x) })} />
        </div>)}
        <Button size="sm" variant="outline" onClick={() => put({ faq: [...cur.faq, ["", ""]] })}><Plus />প্রশ্ন যোগ করুন</Button>
      </div>
      <div className="flex gap-2"><Button disabled={busy} onClick={save}>সংরক্ষণ করুন</Button><Button variant="outline" onClick={() => setG({ ...g, [region]: GUIDE_DEFAULT[region] })}>শুরুর লেখায় ফেরত</Button></div>
    </section>
  );
}
