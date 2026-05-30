// Smart Job Planner — localStorage-backed job inbox.
// Auto-migrates legacy Brain pending tray ("pf.tray") into the unified shape.

import * as React from "react";
import type { InboxJob, PlanJob } from "./types";
import { DEFAULT_FINISHING } from "./types";

const KEY = "pf.plan.inbox";
const LEGACY_TRAY_KEY = "pf.tray";
const MIGRATED_FLAG = "pf.plan.inbox.migrated";

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function read(): InboxJob[] {
  if (typeof window === "undefined") return [];
  return safeParse<InboxJob[]>(localStorage.getItem(KEY), []);
}

function write(list: InboxJob[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(list));
  window.dispatchEvent(new Event("pf.plan.inbox.change"));
}

/** One-time migration: pull legacy Brain pending tray jobs into the new inbox. */
function migrateLegacy() {
  if (typeof window === "undefined") return;
  if (localStorage.getItem(MIGRATED_FLAG) === "1") return;
  const legacy = safeParse<any[]>(localStorage.getItem(LEGACY_TRAY_KEY), []);
  if (Array.isArray(legacy) && legacy.length > 0) {
    const existing = read();
    const existingIds = new Set(existing.map((j) => j.id));
    const migrated: InboxJob[] = legacy
      .filter((j) => j && j.id && !existingIds.has(j.id))
      .map((j) => ({
        id: j.id,
        name: j.name ?? "Untitled",
        pieceW: Number(j.pieceW) || 0,
        pieceH: Number(j.pieceH) || 0,
        qty: Number(j.qty) || 1,
        bleed: Number(j.bleed) || 3,
        paper: j.paper ?? "offset-80",
        colors: j.colors ?? "1/0",
        sides: j.sides ?? "single",
        rotate: j.rotate ?? true,
        finishing: { ...DEFAULT_FINISHING },
        savedAt: Number(j.savedAt) || Date.now(),
      }));
    if (migrated.length > 0) write([...migrated, ...existing]);
  }
  localStorage.setItem(MIGRATED_FLAG, "1");
}

export function usePlanInbox() {
  const [inbox, setInbox] = React.useState<InboxJob[]>(() => {
    migrateLegacy();
    return read();
  });

  React.useEffect(() => {
    const sync = () => setInbox(read());
    window.addEventListener("pf.plan.inbox.change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("pf.plan.inbox.change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const add = (job: Omit<PlanJob, "savedAt">) => {
    const list = read();
    const next: InboxJob = { ...job, savedAt: Date.now() };
    const filtered = list.filter((x) => x.id !== job.id);
    write([next, ...filtered]);
  };
  const update = (id: string, patch: Partial<PlanJob>) => {
    write(read().map((x) => (x.id === id ? { ...x, ...patch } : x)));
  };
  const remove = (id: string) => write(read().filter((x) => x.id !== id));
  const clear = () => write([]);

  return { inbox, add, update, remove, clear };
}
