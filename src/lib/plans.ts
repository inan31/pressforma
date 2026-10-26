import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/** Subscription plans come only from the database (admin edits them in /badmin?tab=plans). PLANS is only the admin "start from sample" seed. */
export type PlanId = string;
export type Plan = { id: PlanId; name: string; price: number; per: string; note: string; badge?: string; features: string[]; enabled?: boolean; sort_order?: number; region?: Region; currency?: string };
export type Region = "bd" | "intl";
export const curSign = (p: Plan) => (p.currency || (p.region === "bd" ? "BDT" : "USD")) === "BDT" ? "৳" : "$";
export const PLANS: Plan[] = [
  {
    id: "intl-app", name: "Full App Access", price: 6, per: "per month", note: "Billed every month. Cancel any time.", region: "intl", currency: "USD",
    features: ["All costing tools (offset, gang, magazine, diary, box)", "Paper cutting & sheet layouts", "Quotation & cash memo PDFs", "Saved work, notes and orders", "Email & WhatsApp support"],
  },
];

export const toPlan = (r: Record<string, unknown>): Plan => ({
  id: String(r.id), name: String(r.name ?? ""), price: Number(r.price ?? 0), per: String(r.per ?? ""), note: String(r.note ?? ""),
  badge: r.badge ? String(r.badge) : undefined, features: Array.isArray(r.features) ? (r.features as string[]) : [],
  enabled: r.enabled !== false, sort_order: Number(r.sort_order ?? 0),
  region: r.region === "bd" ? "bd" : "intl", currency: String(r.currency ?? "USD"),
});

/** Enabled plans from the database for one region; never falls back to samples. */
export function usePlans(region: Region = "intl") {
  const [all, setAll] = useState<Plan[] | null>(null);
  const setPlans = setAll;
  useEffect(() => {
    let alive = true;
    supabase.from("subscription_plans").select("*").eq("enabled", true).order("sort_order").then(({ data }) => {
      if (alive && data && data.length) setPlans(data.map(r => toPlan(r as Record<string, unknown>)));
    });
    return () => { alive = false; };
  }, []);
  const list = all ? all.filter(p => (p.region ?? "intl") === region) : [];
  return list;
}

export const planById = (id: string | null | undefined, list: Plan[] = []): Plan | undefined => list.find(p => p.id === id) ?? list[0];
