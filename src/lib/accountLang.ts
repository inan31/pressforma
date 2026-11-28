import type { Lang } from "./i18n";

const MANUAL = "pf.lang.manual";

/** Never auto-switch a visitor's language based on IP, country, or region. English is the default until they switch manually. */
export function accountLang(_region: string | null | undefined, _manual: boolean): Lang | null {
  return null;
}

export const markManualLang = () => { try { localStorage.setItem(MANUAL, "1"); } catch { /* ignore */ } };
export const hasManualLang = () => { try { return localStorage.getItem(MANUAL) === "1"; } catch { return false; } };
