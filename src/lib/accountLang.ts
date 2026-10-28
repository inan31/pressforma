import type { Lang } from "./i18n";

const MANUAL = "pf.lang.manual";

/** Language a signed-in member should see: intl → English, bd → Bangla, unless they chose one themselves. */
export function accountLang(region: string | null | undefined, manual: boolean): Lang | null {
  if (manual) return null;
  if (region === "intl") return "en";
  if (region === "bd") return "bn";
  return null;
}

export const markManualLang = () => { try { localStorage.setItem(MANUAL, "1"); } catch { /* ignore */ } };
export const hasManualLang = () => { try { return localStorage.getItem(MANUAL) === "1"; } catch { return false; } };
