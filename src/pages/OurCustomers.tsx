import { useEffect, useState } from "react";
import { Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import type { HomeContent } from "@/lib/admin";

/** Public "Our customers" page — same owner-managed customer logos as Home. */
export default function OurCustomers() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const [rows, setRows] = useState<HomeContent[] | null>(null);
  useEffect(() => {
    let alive = true;
    supabase.functions.invoke("home-content").then(({ data, error }) => {
      if (alive) setRows(error ? [] : (data?.rows ?? []).filter((r: HomeContent) => r.kind === "customer"));
    });
    return () => { alive = false; };
  }, []);
  return (
    <div className="bg-background">
      <section className="bg-navbar text-navbar-foreground">
        <div className="mx-auto max-w-[1200px] px-4 py-12 text-center md:py-16">
          <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-accent text-accent-foreground"><Users className="h-7 w-7" /></span>
          <h1 className="text-3xl font-bold md:text-4xl">{bn ? "আমাদের কাস্টমার" : "Our customers"}</h1>
          <p className="mx-auto mt-3 max-w-2xl text-navbar-foreground/80">{bn ? "আমাদের সম্মানিত কাস্টমারদের একটি তালিকা যারা নিয়মিত আমাদের সেবা গ্রহণ করছে বা করেছিল।" : "A list of our valued customers who use or have used our services."}</p>
        </div>
      </section>
      <section className="bg-customer-showcase py-10 md:py-14">
        <div className="mx-auto max-w-[1200px] px-4 lg:px-8">
          {rows === null ? <p className="text-center text-muted-foreground">{bn ? "লোড হচ্ছে..." : "Loading..."}</p>
            : rows.length === 0 ? <p className="text-center text-muted-foreground">{bn ? "এখনো কোনো কাস্টমার যোগ করা হয়নি।" : "No customers added yet."}</p>
            : <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {rows.map((c) => (
                <div key={c.id} className="flex aspect-square flex-col items-center justify-center rounded-xl border-2 border-border bg-surface p-4 text-center shadow-sm transition hover:-translate-y-1 hover:border-primary hover:shadow-[var(--shadow-card)]">
                  <span className="mb-3 grid h-20 w-20 place-items-center text-2xl font-bold text-primary">{c.image_url ? <img src={c.image_url} alt={c.title_bn} loading="lazy" className="h-full w-full object-contain" /> : c.title_bn.slice(0, 1)}</span>
                  <strong className="block text-sm text-foreground">{bn ? c.title_bn : (c.title_en || c.title_bn)}</strong>
                </div>
              ))}
            </div>}
        </div>
      </section>
    </div>
  );
}
