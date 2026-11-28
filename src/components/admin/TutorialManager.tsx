import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TUTORIAL_PLACES, normalizeTutorials, youtubeId, type Tutorials } from "@/lib/tutorials";
import { clearTutorialCache } from "@/components/TutorialButton";

/** Admin: YouTube tutorial links for every app place. */
export default function TutorialManager() {
  const [t, setT] = useState<Tutorials>({});
  const [place, setPlace] = useState(TUTORIAL_PLACES[0][0]);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { void supabase.from("site_pages").select("data").eq("slug", "tutorials").maybeSingle().then(({ data }) => setT(normalizeTutorials(data?.data))); }, []);
  const cur = t[place] ?? { videos: [] };
  const setCur = (c: typeof cur) => setT({ ...t, [place]: c });
  const add = async () => {
    if (!youtubeId(link)) { toast.error("Enter a valid YouTube link"); return; }
    let title = "";
    try { const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(link.trim())}`); if (r.ok) title = (await r.json()).title ?? ""; } catch { /* keep blank */ }
    setCur({ ...cur, videos: [...cur.videos, { url: link.trim(), title }] }); setLink("");
  };
  const move = (i: number, d: number) => { const v = [...cur.videos]; [v[i], v[i + d]] = [v[i + d], v[i]]; setCur({ ...cur, videos: v }); };
  const save = async () => {
    setBusy(true);
    const { error } = await supabase.from("site_pages").upsert({ slug: "tutorials", data: t as never, updated_at: new Date().toISOString() });
    setBusy(false);
    if (!error) clearTutorialCache();
    toast[error ? "error" : "success"](error ? "Save failed" : "Videos saved");
  };
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Choose a screen and add YouTube links. Screens without videos show a disabled tutorial button. Click "Save" when finished.</p>
      <div className="flex flex-wrap gap-2">
        {TUTORIAL_PLACES.map(([k, l]) => <Button key={k} size="sm" variant={k === place ? "default" : "outline"} onClick={() => setPlace(k)}>{l} ({t[k]?.videos.length ?? 0})</Button>)}
      </div>
      <div className="space-y-3 rounded-xl border-2 border-border bg-surface p-4">
        <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={!cur.hidden} onChange={e => setCur({ ...cur, hidden: !e.target.checked })} />Show tutorial button on this screen</label>
        <div className="flex gap-2"><Input data-no-tx placeholder="https://youtu.be/..." value={link} onChange={e => setLink(e.target.value)} /><Button onClick={() => void add()}>Add</Button></div>
        {cur.videos.map((v, i) => (
          <div key={v.url + i} className="flex items-center gap-2 rounded-lg border-2 border-border bg-card p-2">
            <img src={`https://i.ytimg.com/vi/${youtubeId(v.url)}/default.jpg`} alt="" className="h-12 w-20 rounded object-cover" />
            <Input data-no-tx value={v.title} placeholder="Video title" onChange={e => { const vs = [...cur.videos]; vs[i] = { ...v, title: e.target.value }; setCur({ ...cur, videos: vs }); }} />
            <Button size="icon" variant="ghost" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp /></Button>
            <Button size="icon" variant="ghost" aria-label="Move down" disabled={i === cur.videos.length - 1} onClick={() => move(i, 1)}><ArrowDown /></Button>
            <Button size="icon" variant="ghost" aria-label="Delete" onClick={() => setCur({ ...cur, videos: cur.videos.filter((_, j) => j !== i) })}><Trash2 /></Button>
          </div>
        ))}
        {!cur.videos.length && <p className="text-sm text-muted-foreground">No videos added yet</p>}
      </div>
      <Button disabled={busy} onClick={() => void save()}>Save</Button>
    </div>
  );
}
