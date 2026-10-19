// Auto Layout results from a background worker: waits for typing to pause, drops stale answers,
// and restarts a busy worker when new input arrives so the page never freezes.
import { useEffect, useRef, useState } from "react";
import type { AutoPlan, AutoState } from "./autoplan";
import type { Machine } from "../magazine/machines";

type Row = { id: string; name: string; ok: boolean; p?: AutoPlan };
export type AutoCalc = { plans: AutoPlan[]; compare: { rows: Row[]; mixed?: AutoPlan }; unfit: string[]; busy: boolean };
const EMPTY: AutoCalc = { plans: [], compare: { rows: [] }, unfit: [], busy: true };
const makeWorker = () => new Worker(new URL("./autoplan.worker.ts", import.meta.url), { type: "module" });

export function useAutoCalc(s: AutoState, machines: Machine[], fixed: string, layoutKey: string): AutoCalc {
  const [res, setRes] = useState<AutoCalc>(EMPTY);
  const w = useRef<Worker | null>(null), busy = useRef(false), seq = useRef(0);
  const sRef = useRef(s); sRef.current = s;
  useEffect(() => () => { w.current?.terminate(); w.current = null; }, []);
  useEffect(() => {
    const id = ++seq.current;
    setRes((r) => ({ ...r, busy: true }));
    const t = window.setTimeout(() => {
      if (busy.current && w.current) { w.current.terminate(); w.current = null; }
      if (!w.current) w.current = makeWorker();
      const wk = w.current; busy.current = true;
      wk.onmessage = (e) => {
        if (e.data.id !== seq.current) return;
        busy.current = false;
        if (e.data.error) { setRes({ ...EMPTY, busy: false }); return; }
        setRes({ plans: e.data.plans, compare: e.data.compare, unfit: e.data.unfit, busy: false });
      };
      wk.postMessage({ id, s: sRef.current, machines, fixed });
    }, 350);
    return () => clearTimeout(t);
  }, [layoutKey, machines, fixed]);
  return res;
}
