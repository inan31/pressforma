// Per-job pricing override — persisted in localStorage. Pure math + a hook.

import * as React from "react";
import { loadRates } from "@/lib/brain/rates";

export type Rounding = 0 | 10 | 100;

export type PricingState = {
  profitPct: number;
  vatPct: number;
  round: Rounding;
};

const keyFor = (jobId: string) => `pf.plan.pricing.${jobId}`;

function defaults(): PricingState {
  const r = loadRates();
  return {
    profitPct: r.margins.defaultProfitPct ?? 20,
    vatPct: r.margins.defaultVatPct ?? 0,
    round: 0,
  };
}

export function calcSelling(cost: number, p: PricingState): { sellingTotal: number; profitAmount: number } {
  const withProfit = cost * (1 + p.profitPct / 100);
  const withVat = withProfit * (1 + p.vatPct / 100);
  const sellingTotal = p.round === 0 ? withVat : Math.ceil(withVat / p.round) * p.round;
  return { sellingTotal, profitAmount: sellingTotal - cost };
}

export function usePricingOverride(jobId: string) {
  const [state, setState] = React.useState<PricingState>(() => {
    if (typeof window === "undefined") return defaults();
    try {
      const raw = localStorage.getItem(keyFor(jobId));
      if (raw) return { ...defaults(), ...JSON.parse(raw) };
    } catch {}
    return defaults();
  });

  const update = React.useCallback((patch: Partial<PricingState>) => {
    setState((prev) => {
      const next = { ...prev, ...patch };
      try { localStorage.setItem(keyFor(jobId), JSON.stringify(next)); } catch {}
      return next;
    });
  }, [jobId]);

  return { pricing: state, setPricing: update };
}
