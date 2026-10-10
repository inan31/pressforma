// Shop press machines (edited on /settings and in Magazine/Gang). Seeded with 3 shop machines; nothing is locked.
import { useEffect, useState } from "react";
import { PRESETS_EVENT } from "@/lib/settings/presets";

export type Machine = { id: string; name: string; w: number; h: number; plateRate: string; printRate: string; enabled: boolean; builtin?: boolean; /** Smallest sheet the press can feed; blank = half the machine size. */ minW?: number; minH?: number };

const enD = (v: unknown) => (typeof v === "string" ? v.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))) : v) as string;
const KEY = "mag-machines-v1";
export const BUILTIN: Machine[] = [
  { id: "gto", name: "GTO", w: 13, h: 19, plateRate: "", printRate: "", enabled: true },
  { id: "demai", name: "ডিমাই", w: 18, h: 23, plateRate: "", printRate: "", enabled: true },
  { id: "dd", name: "ডাবল ডিমাই", w: 23, h: 36, plateRate: "", printRate: "", enabled: true },
];

export function loadMachines(): Machine[] {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (Array.isArray(saved) && saved.length) return saved.map((m: Machine) => ({ ...m, name: enD(m.name), builtin: BUILTIN.some((b) => b.id === m.id) }));
  } catch { /* ignore */ }
  return BUILTIN.map((m) => ({ ...m, builtin: true }));
}

export function saveMachines(ms: Machine[]) {
  localStorage.setItem(KEY, JSON.stringify(ms));
  try { window.dispatchEvent(new CustomEvent(PRESETS_EVENT)); } catch { /* ignore */ }
}

/** Live machine list — settings page edits show up everywhere without reload. */
export function useMachines(): Machine[] {
  const [v, setV] = useState<Machine[]>(loadMachines);
  useEffect(() => {
    const f = () => setV(loadMachines());
    window.addEventListener(PRESETS_EVENT, f); window.addEventListener("storage", f);
    return () => { window.removeEventListener(PRESETS_EVENT, f); window.removeEventListener("storage", f); };
  }, []);
  return v;
}
