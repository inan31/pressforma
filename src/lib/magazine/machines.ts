// Shop press machines for magazine auto-pick. Three built-ins always exist (can be switched off, never deleted).
export type Machine = { id: string; name: string; w: number; h: number; plateRate: string; printRate: string; enabled: boolean; builtin?: boolean; minImp?: string };

const KEY = "mag-machines-v1";
export const BUILTIN: Machine[] = [
  { id: "gto", name: "GTO", w: 13, h: 19, plateRate: "", printRate: "", enabled: true, builtin: true },
  { id: "demai", name: "ডিমাই", w: 18, h: 23, plateRate: "", printRate: "", enabled: true, builtin: true },
  { id: "dd", name: "ডাবল ডিমাই", w: 23, h: 36, plateRate: "", printRate: "", enabled: true, builtin: true },
];

export function loadMachines(): Machine[] {
  let saved: Machine[] = [];
  try { saved = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { /* ignore */ }
  const byId = new Map(saved.map((m) => [m.id, m]));
  const base = BUILTIN.map((b) => ({ ...b, ...(byId.get(b.id) ?? {}), w: b.w, h: b.h, name: b.name, builtin: true }));
  return [...base, ...saved.filter((m) => !BUILTIN.some((b) => b.id === m.id))];
}

export function saveMachines(ms: Machine[]) {
  localStorage.setItem(KEY, JSON.stringify(ms));
}
