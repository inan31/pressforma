import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { MARKET_DISCLAIMER_DEFAULT, normalizeMarketDisclaimer } from "@/lib/marketDisclaimer";

export default function MarketDisclaimerBox() {
  const [d, setD] = useState(MARKET_DISCLAIMER_DEFAULT);
  useEffect(() => { supabase.from("site_pages").select("data").eq("slug", "market-disclaimer").maybeSingle().then(({ data }) => { if (data) setD(normalizeMarketDisclaimer(data.data)); }); }, []);
  if (!d.enabled) return null;
  return (
    <section data-no-tx className="rounded-2xl border-[3px] border-warning bg-warning/10 p-5 shadow-md">
      <div className="flex gap-3">
        <AlertTriangle className="mt-1 h-7 w-7 shrink-0 text-warning" />
        <div className="space-y-3">
          <div className="space-y-1">
            <h2 className="text-lg font-bold">{d.bnTitle}</h2>
            <p className="whitespace-pre-line text-base leading-relaxed">{d.bnBody}</p>
          </div>
          <hr className="border-warning/40" />
          <div className="space-y-1">
            <h2 className="text-lg font-bold">{d.enTitle}</h2>
            <p className="whitespace-pre-line text-base leading-relaxed">{d.enBody}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
