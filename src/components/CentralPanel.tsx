import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, TrendingUp } from "lucide-react";
import { lastSeen, loadCentralCache, refreshCentral } from "@/lib/central";

const dt = (s?: string) => (s ? new Date(s).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—");

/** Eye-catching link card to the live বাজারদর page. */
export default function CentralPanel() {
  const [cache, setCache] = useState(loadCentralCache);
  const [seen] = useState(lastSeen);
  useEffect(() => {
    const f = () => setCache(loadCentralCache());
    window.addEventListener("pf:settings-changed", f);
    void refreshCentral();
    return () => window.removeEventListener("pf:settings-changed", f);
  }, []);
  const latest = Object.values(cache.updated).sort().pop();
  const fresh = cache.history.filter((h) => h.changed_at > seen).length;
  return (
    <Link to="/market-rates" className="group my-8 block overflow-hidden rounded-2xl border-[3px] border-accent bg-gradient-to-br from-accent/15 via-card to-primary/10 p-5 shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success/15 px-2.5 py-0.5 text-sm font-bold text-success">
            <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-success" /></span>লাইভ
          </span>
          <h2 className="font-display text-2xl font-bold">আজকের বাজারদর</h2>
          <p className="text-sm text-muted-foreground">কাগজ, প্লেট, মাপ ও খরচের সর্বশেষ দাম — PressForma থেকে নিয়মিত আপডেট</p>
          <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            শেষ আপডেট: {dt(latest)}
            {fresh > 0 && <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 font-bold text-warning"><TrendingUp className="h-3 w-3" />{fresh}টি দাম বদলেছে</span>}
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-base font-bold text-primary-foreground transition group-hover:gap-3">বাজারদর দেখুন <ArrowRight className="h-5 w-5" /></span>
      </div>
    </Link>
  );
}
