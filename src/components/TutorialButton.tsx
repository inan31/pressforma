import { useEffect, useRef, useState } from "react";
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
  // The always-true slug filter changes the address every time so no browser/HTTP cache can serve an old copy.
  // A time limit stops a dead connection from leaving the popup on "loading" forever.
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 6000);
  try {
    const r = await supabase.from("site_pages").select("data").eq("slug", "tutorials").neq("slug", `nocache-${Date.now()}-${Math.random()}`).abortSignal(ctl.signal).maybeSingle();
    if (r.error) throw r.error;
    return normalizeTutorials(r.data?.data);
  } finally { clearTimeout(timer); }
};
/** Fetch with retries; every call resolves with its OWN fresh result (never an older shared copy). */
const load = async (): Promise<Tutorials> => {
  const my = ++seq;
  let lastError = "";
  for (let i = 0; i < 3; i++) {
    try { const t = await fetchOnce(); if (my >= seq) last = t; return t; }
    catch (e) {
      lastError = (e as { message?: string })?.message || String(e);
      console.error("[tutorials] load failed", lastError);
      if (i < 2) await new Promise(r => setTimeout(r, 800 * (i + 1)));
    }
  }
  throw new Error(lastError || "load failed");
};

/** Red "watch tutorial" button; opens a popup list of the place's YouTube videos. */
export default function TutorialButton({ place, className = "" }: { place: string; className?: string }) {
  const [all, setAll] = useState<Tutorials>(last);
  const [open, setOpen] = useState(false);
  const [play, setPlay] = useState<string | null>(null);
  // "ok" only after a fresh server answer; the "no videos" text needs that confirmation.
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [err, setErr] = useState("");
  const req = useRef(0);
  const mounted = useRef(true);
  const fetchNow = (fromClick = false) => {
    const id = ++req.current;
    if (fromClick) setStatus("loading");
    void load().then(t => {
      if (!mounted.current || id !== req.current) return; // a newer request decides
      setAll(t); setStatus("ok"); setErr("");
      console.info("[tutorials]", place, (t[place]?.videos ?? []).length, "videos; places:", Object.keys(t).join(","));
    }).catch(e => {
      if (!mounted.current || id !== req.current) return;
      setStatus("error"); setErr(String((e as Error)?.message || e));
    });
  };
  useEffect(() => {
    mounted.current = true;
    const refresh = () => fetchNow();
    refresh();
    const onVis = () => { if (document.visibilityState === "visible") refresh(); };
    const onStore = (e: StorageEvent) => { if (e.key === "pf-tutorials-ping") refresh(); };
    window.addEventListener(EVT, refresh); window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh); window.addEventListener("storage", onStore);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      mounted.current = false;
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
      <button type="button" data-ro-ok onClick={() => { setOpen(true); fetchNow(true); }}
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
          ) : !has && status === "loading" ? (
            <p className="py-6 text-center text-sm font-bold text-muted-foreground">লোড হচ্ছে…</p>
          ) : !has && status === "error" ? (
            <div className="space-y-3 py-4 text-center">
              <p className="text-sm font-bold text-destructive">ভিডিওর তালিকা আনা যায়নি। নেট সংযোগ দেখে আবার চেষ্টা করুন।</p>
              {err && <p data-no-tx className="text-xs text-muted-foreground">{err}</p>}
              <button type="button" onClick={() => fetchNow(true)} className="rounded-full border-2 border-destructive bg-destructive px-4 py-1.5 text-sm font-bold text-destructive-foreground">আবার চেষ্টা করুন</button>
            </div>
          ) : !has ? (
            <p className="py-6 text-center text-sm font-bold text-muted-foreground">এই পাতায় এখনো ভিডিও যোগ হয়নি।</p>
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
