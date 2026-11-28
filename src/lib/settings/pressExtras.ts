// Shop-wide starting press extras (wastage sheets, gripper, margin, gap) — copied only into brand-new work.
export const PRESS_EXTRAS_KEY = "pf.pressExtras.v1";
export type PressExtras = { spare: string; gripper: string; margin: string; gap: string };
export const PRESS_EXTRA_KEYS = ["spare", "gripper", "margin", "gap"] as const;
const EMPTY: PressExtras = { spare: "", gripper: "", margin: "", gap: "" };

export function loadPressExtras(): PressExtras {
  try {
    if (typeof localStorage === "undefined") return { ...EMPTY };
    const p = JSON.parse(localStorage.getItem(PRESS_EXTRAS_KEY) || "null");
    if (!p || typeof p !== "object") return { ...EMPTY };
    const s = (v: unknown) => (v == null ? "" : String(v));
    return { spare: s(p.spare), gripper: s(p.gripper), margin: s(p.margin), gap: s(p.gap) };
  } catch { return { ...EMPTY }; }
}

export function savePressExtras(v: PressExtras) {
  localStorage.setItem(PRESS_EXTRAS_KEY, JSON.stringify(v));
  window.dispatchEvent(new Event("pf:settings-changed"));
}

/** Only the non-empty shop values, so new work keeps its own built-in defaults otherwise. */
export function pressExtrasSeed<K extends keyof PressExtras>(keys: readonly K[]): Partial<Pick<PressExtras, K>> {
  const v = loadPressExtras();
  const out: Partial<Pick<PressExtras, K>> = {};
  for (const k of keys) if (v[k].trim() !== "") out[k] = v[k];
  return out;
}
