import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { normalizePage, SITE_DEFAULTS, type SitePageData, type SiteSlug } from "./index";

export function useSitePage(slug: SiteSlug): SitePageData {
  const [data, setData] = useState<SitePageData>(SITE_DEFAULTS[slug]);
  useEffect(() => {
    let live = true;
    supabase.from("site_pages").select("data").eq("slug", slug).maybeSingle().then(({ data: row }) => {
      if (live && row) setData(normalizePage(slug, row.data));
    });
    return () => { live = false; };
  }, [slug]);
  return data;
}
