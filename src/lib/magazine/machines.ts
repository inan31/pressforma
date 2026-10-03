// Shop press machines (edited on /settings and in Magazine/Gang). Seeded with 3 shop machines; nothing is locked.
export type Machine = { id: string; name: string; w: number; h: number; plateRate: string; printRate: string; enabled: boolean; builtin?: boolean; minImp?: string };

const KEY = "mag-machines-v1";
export const BUILTIN: Machine[] = [
  { id: "gto", name: "GTO", w: 13, h: 19, plateRate: "", printRate: "", enabled: true },
  { id: "demai", name: "ডিমাই", w: 18, h: 23, plateRate: "", printRate: "", enabled: true },
  { id: "dd", name: "ডাবল ডিমাই", w: 23, h: 36, plateRate: "", printRate: "", enabled: true },
];

export function loadMachines(): Machine[] {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (Array.isArray(saved) && saved.length) return saved.map((m: Machine) => ({ ...m, builtin: false }));
  } catch { /* ignore */ }
  return BUILTIN.map((m) => ({ ...m }));
}

export function saveMachines(ms: Machine[]) {
  localStorage.setItem(KEY, JSON.stringify(ms));
  try { window.dispatchEvent(new CustomEvent("pf:settings-changed")); } catch { /* ignore */ }
}
