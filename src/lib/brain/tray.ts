// Pending Tray — saved jobs in browser localStorage.

import * as React from "react";
import type { BrainJob } from "./scenarios";

const KEY = "pf.tray";

export type TrayJob = BrainJob & { savedAt: number };

function read(): TrayJob[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}
function write(list: TrayJob[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(list));
  window.dispatchEvent(new Event("pf.tray.change"));
}

export function usePendingTray() {
  const [tray, setTray] = React.useState<TrayJob[]>(() => read());

  React.useEffect(() => {
    const sync = () => setTray(read());
    window.addEventListener("pf.tray.change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("pf.tray.change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const add = (job: BrainJob) => {
    const list = read();
    const next: TrayJob = { ...job, savedAt: Date.now() };
    const filtered = list.filter((x) => x.id !== job.id);
    write([next, ...filtered]);
  };
  const remove = (id: string) => write(read().filter((x) => x.id !== id));
  const clear = () => write([]);

  return { tray, add, remove, clear };
}

export function findBatchMatches(newJob: BrainJob, tray: TrayJob[]) {
  // Compatible = same paper key. Score by potential combined ups.
  return tray
    .filter((t) => t.id !== newJob.id && t.paper === newJob.paper && t.sides === newJob.sides)
    .map((t) => {
      const sameColors = t.colors === newJob.colors;
      const savingBdt =
        // saved plate (share 1 set of plates): rough = small plate × #colors
        (sameColors ? 200 : 0) * 4;
      return { job: t, sameColors, estimatedSaving: savingBdt };
    })
    .sort((a, b) => b.estimatedSaving - a.estimatedSaving);
}
