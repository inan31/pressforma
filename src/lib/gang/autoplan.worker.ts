// Runs the unchanged Auto Layout engine off the page thread so typing never freezes the phone.
import { autoPlans, hasRates, unfitJobs, type AutoState } from "./autoplan";
import type { Machine } from "../magazine/machines";

export type AutoReq = { id: number; s: AutoState; machines: Machine[]; fixed: string };

self.onmessage = (e: MessageEvent<AutoReq>) => {
  const { id, s, machines, fixed } = e.data;
  try {
    const mixedAll = autoPlans(s, machines);
    const plans = fixed ? autoPlans(s, machines, fixed) : mixedAll;
    const rows = machines.filter((m) => m.enabled).map((m) => {
      const ok = hasRates(m);
      return { id: m.id, name: m.name, ok, p: ok ? autoPlans(s, machines, m.id)[0] : undefined };
    });
    const mixed = mixedAll[0];
    const ids = mixed ? new Set(mixed.groups.map((g) => g.machine.id)) : new Set<string>();
    const unfit = unfitJobs(s, machines, fixed || undefined);
    (self as unknown as Worker).postMessage({ id, plans, compare: { rows, mixed: mixed && ids.size > 1 ? mixed : undefined }, unfit });
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, error: String(err) });
  }
};
