import { useEffect, useState } from "react";
import { PlayCircle, X, ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { normalizeTutorials, youtubeId, type Tutorials } from "@/lib/tutorials";

let last: Tutorials = {};
let seq = 0;
const EVT = "tutorials-updated";
export const clearTutorialCache = () => {
  last = {};
  window.dispatchEvent(new Event(EVT));
  try { localStorage.setItem("pf-tutorials-ping", String(Date.now())); } catch { /* ignore */ }
};
const fetchOnce = async (): Promise<Tutorials> => {
  const r = await supabase.from("site_pages").select("data").eq("slug", "tutorials").maybeSingle();
  if (r.error) throw r.error;
  return normalizeTutorials(r.data?.data);
};
/** Fetch with retries; only the newest request may update the shared copy. */
const load = async (): Promise<Tutorials> => {
  const my = ++seq;
  for (let i = 0; i < 3; i++) {
    try { const t = await fetchOnce(); if (my === seq) last = t; return last; }
    catch { await new Promise(r => setTimeout(r, 800 * (i + 1))); }
  }
  return last;
};

/** Red "watch tutorial" button; opens a popup list of the place's YouTube videos. */
export default function TutorialButton({ place, className = "" }: { place: string; className?: string }) {
  const [all, setAll] = useState<Tutorials>(last);
  const [open, setOpen] = useState(false);
  const [play, setPlay] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    const refresh = () => { void load().then(t => { if (alive) setAll(t); }); };
    refresh();
    const onVis = () => { if (document.visibilityState === "visible") refresh(); };
    const onStore = (e: StorageEvent) => { if (e.key === "pf-tutorials-ping") refresh(); };
    window.addEventListener(EVT, refresh); window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh); window.addEventListener("storage", onStore);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      alive = false;
      window.removeEventListener(EVT, refresh); window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh); window.removeEventListener("storage", onStore);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);
  // Phone back button closes the popup.
  useEffect(() => {
    if (!open) return;
    history.pushState({ tutorial: 1 }, "");
    const onPop = () => setOpen(false);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [open]);
  const p = all[place];
  if (p?.hidden) return null;
  const videos = p?.videos ?? [];
  const close = () => { setOpen(false); setPlay(null); if (history.state?.tutorial) history.back(); };
  const has = videos.length > 0;
  return (
    <>
      <button type="button" data-ro-ok onClick={() => { setOpen(true); void load().then(setAll); }}
        className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-sm font-bold ${has ? "border-destructive bg-destructive text-destructive-foreground hover:opacity-90" : "border-destructive/60 bg-destructive/80 text-destructive-foreground"} ${className}`}>
        <PlayCircle className="h-4 w-4" />টিউটোরিয়াল ভিডিও দেখুন
      </button>
      <Dialog open={open} onOpenChange={o => (o ? setOpen(true) : close())}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto border-2 p-4 [&>button]:hidden">
          <div className="flex items-center justify-between gap-2">
            {play ? <button type="button" onClick={() => setPlay(null)} className="inline-flex items-center gap-1 text-sm font-bold"><ArrowLeft className="h-4 w-4" />সব ভিডিও</button> : <DialogTitle className="text-lg font-extrabold">টিউটোরিয়াল ভিডিও</DialogTitle>}
            <button type="button" aria-label="বন্ধ" onClick={close} className="grid h-9 w-9 place-items-center rounded-full border-2 border-border"><X className="h-5 w-5" /></button>
          </div>
          {play ? (
            <div className="aspect-video w-full overflow-hidden rounded-lg bg-muted">
              <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${play}?autoplay=1&rel=0`} title="video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {videos.map(v => { const id = youtubeId(v.url)!; return (
                <button key={v.url} type="button" onClick={() => setPlay(id)} className="group text-left">
                  <div className="relative aspect-video overflow-hidden rounded-lg border-2 border-border">
                    <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" className="h-full w-full object-cover" />
                    <PlayCircle className="absolute inset-0 m-auto h-14 w-14 text-destructive-foreground drop-shadow-lg transition group-hover:scale-110" />
                  </div>
                  <p data-no-tx className="mt-2 line-clamp-2 text-sm font-bold">{v.title || "ভিডিও"}</p>
                </button>
              ); })}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
