/** Admin-editable Home headline (slug 'home-hero') and sign-up switches (slug 'signup-switch'). Empty fields fall back to defaults. */
export interface HomeHero { title_bn: string; title_en: string; sub_bn: string; sub_en: string }
export const HOME_HERO_DEFAULT: HomeHero = {
  title_bn: "প্রিন্টিং প্রেসের হিসাব, কাটিং ও কোটেশন—সব এক জায়গায়",
  title_en: "Printing press costing, cutting and quotations — all in one place",
  sub_bn: "বাংলাদেশের প্রেস মালিক, দোকানদার ও অপারেটরের বাস্তব কাজ সহজ, দ্রুত ও পরিষ্কার করার সফটওয়্যার।",
  sub_en: "Practical software helping Bangladesh's press owners, shops and operators work faster with clarity.",
};
export function normalizeHomeHero(raw: unknown): HomeHero {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out = { ...HOME_HERO_DEFAULT };
  (Object.keys(out) as (keyof HomeHero)[]).forEach((k) => { const v = r[k]; if (typeof v === "string" && v.trim()) out[k] = v.trim(); });
  return out;
}

export interface SignupSwitch { bd: boolean; intl: boolean }
export function normalizeSignupSwitch(raw: unknown): SignupSwitch {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return { bd: r.bd !== false, intl: r.intl !== false };
}
/** Bangladesh country code → bd switch; every other country → intl switch. */
export function signupOpen(sw: SignupSwitch, countryCode: string): boolean {
  return countryCode === "BD" ? sw.bd : sw.intl;
}
