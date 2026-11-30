import { supabase } from "@/integrations/supabase/client";

export type LiveTrialRules = {
  bdDays: number;
  bdHours: number;
  intlDays: number;
  intlHours: number;
  loaded: boolean;
};

export type LiveAppContext = {
  trial: LiveTrialRules;
  phone?: string;
  email?: string;
};

const DEFAULT_TRIAL: LiveTrialRules = {
  bdDays: 3,
  bdHours: 0,
  intlDays: 3,
  intlHours: 0,
  loaded: false,
};

let cached: { at: number; value: LiveAppContext } | null = null;
const TTL_MS = 5 * 60 * 1000;

function parseNum(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

export function formatTrialDuration(days: number, hours: number, bn: boolean): string {
  if (days <= 0 && hours <= 0) return bn ? "বর্তমান ফ্রি ট্রায়াল" : "current free trial";
  if (hours <= 0) return bn ? `${days} দিন` : `${days} day${days === 1 ? "" : "s"}`;
  if (days <= 0) return bn ? `${hours} ঘণ্টা` : `${hours} hour${hours === 1 ? "" : "s"}`;
  return bn ? `${days} দিন ${hours} ঘণ্টা` : `${days} day${days === 1 ? "" : "s"} ${hours} hour${hours === 1 ? "" : "s"}`;
}

export function formatLiveTrialSummary(ctx: LiveAppContext | undefined, bn: boolean): string {
  if (!ctx?.trial.loaded) {
    return bn
      ? "বর্তমান ফ্রি ট্রায়ালের মেয়াদ (দিন/ঘণ্টা) প্ল্যানস পাতায় (/plans) দেখা যায়"
      : "the current free trial length shown on the Plans page (/plans)";
  }
  const { bdDays, bdHours, intlDays, intlHours } = ctx.trial;
  const bd = formatTrialDuration(bdDays, bdHours, bn);
  const intl = formatTrialDuration(intlDays, intlHours, bn);
  if (bdDays === intlDays && bdHours === intlHours) {
    return bn ? `${bd} ফ্রি ট্রায়াল` : `a ${bd} free trial`;
  }
  return bn
    ? `বাংলাদেশের জন্য ${bd} এবং আন্তর্জাতিক ব্যবহারকারীদের জন্য ${intl} ফ্রি ট্রায়াল`
    : `${bd} free trial (Bangladesh) / ${intl} free trial (International)`;
}

/** Fetch live trial-rules & business contact info from site_pages with a 5-minute cache. */
export async function loadLiveAppContext(): Promise<LiveAppContext> {
  const now = Date.now();
  if (cached && now - cached.at < TTL_MS) return cached.value;
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return cached?.value ?? { trial: DEFAULT_TRIAL };
  }
  try {
    const { data, error } = await supabase
      .from("site_pages")
      .select("slug,data")
      .in("slug", ["trial-rules", "business-info"]);
    if (error || !data) return cached?.value ?? { trial: DEFAULT_TRIAL };

    let trial: LiveTrialRules = { ...DEFAULT_TRIAL };
    let phone: string | undefined;
    let email: string | undefined;

    for (const row of data) {
      const d = (row.data ?? {}) as Record<string, unknown>;
      if (row.slug === "trial-rules") {
        trial = {
          bdDays: parseNum(d.bd_days, 3),
          bdHours: parseNum(d.bd_hours, 0),
          intlDays: parseNum(d.intl_days, 3),
          intlHours: parseNum(d.intl_hours, 0),
          loaded: true,
        };
      } else if (row.slug === "business-info") {
        if (typeof d.phone === "string" && d.phone.trim()) phone = d.phone.trim();
        if (typeof d.email === "string" && d.email.trim()) email = d.email.trim();
      }
    }
    const value: LiveAppContext = { trial, phone, email };
    cached = { at: now, value };
    return value;
  } catch {
    return cached?.value ?? { trial: DEFAULT_TRIAL };
  }
}