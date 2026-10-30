// Registry of interface languages. A language shows in the picker only when `ready`
// (its dictionary passes the coverage test). Base text is Bangla; every non-Bangla
// language falls back to English wording for anything not yet translated.

export type UiLang =
  | "bn" | "en" | "hi" | "ar" | "ur" | "id" | "ms" | "es" | "pt" | "fr" | "vi" | "tr";

export type LangInfo = {
  code: UiLang;
  label: string;          // name in its own script
  dir: "ltr" | "rtl";
  pdfFont: "latin" | "bengali" | "devanagari" | "arabic";
  ready: boolean;
};

export const LANGS: LangInfo[] = [
  { code: "bn", label: "বাংলা", dir: "ltr", pdfFont: "bengali", ready: true },
  { code: "en", label: "English", dir: "ltr", pdfFont: "latin", ready: true },
  { code: "hi", label: "हिन्दी", dir: "ltr", pdfFont: "devanagari", ready: false },
  { code: "ar", label: "العربية", dir: "rtl", pdfFont: "arabic", ready: false },
  { code: "ur", label: "اردو", dir: "rtl", pdfFont: "arabic", ready: false },
  { code: "id", label: "Bahasa Indonesia", dir: "ltr", pdfFont: "latin", ready: false },
  { code: "ms", label: "Bahasa Melayu", dir: "ltr", pdfFont: "latin", ready: false },
  { code: "es", label: "Español", dir: "ltr", pdfFont: "latin", ready: false },
  { code: "pt", label: "Português", dir: "ltr", pdfFont: "latin", ready: false },
  { code: "fr", label: "Français", dir: "ltr", pdfFont: "latin", ready: false },
  { code: "vi", label: "Tiếng Việt", dir: "ltr", pdfFont: "latin", ready: false },
  { code: "tr", label: "Türkçe", dir: "ltr", pdfFont: "latin", ready: false },
];

export const readyLangs = () => LANGS.filter(l => l.ready);
export const langInfo = (c: string | null | undefined): LangInfo =>
  LANGS.find(l => l.code === c && l.ready) ?? LANGS[1];

/** The base the existing screens understand: Bangla stays Bangla, everything else uses English wording. */
export const baseLang = (c: UiLang): "bn" | "en" => (c === "bn" ? "bn" : "en");

const COUNTRY_LANG: Record<string, UiLang> = {
  bangladesh: "bn",
  india: "hi",
  pakistan: "ur",
  "saudi arabia": "ar", egypt: "ar", "united arab emirates": "ar", uae: "ar", qatar: "ar", kuwait: "ar",
  oman: "ar", bahrain: "ar", jordan: "ar", iraq: "ar", morocco: "ar", algeria: "ar", tunisia: "ar", yemen: "ar",
  indonesia: "id",
  malaysia: "ms", brunei: "ms",
  spain: "es", mexico: "es", colombia: "es", argentina: "es", peru: "es", chile: "es",
  brazil: "pt", portugal: "pt", angola: "pt", mozambique: "pt",
  france: "fr", senegal: "fr", "ivory coast": "fr", "côte d'ivoire": "fr", cameroon: "fr",
  vietnam: "vi", "viet nam": "vi",
  turkey: "tr", "türkiye": "tr", turkiye: "tr",
};

/** Language for a profile country: its own language when ready, otherwise English (null if unknown country). */
export function countryLang(country: string | null | undefined): UiLang | null {
  const k = (country || "").trim().toLowerCase();
  if (!k) return null;
  const l = COUNTRY_LANG[k];
  if (!l) return "en";
  return LANGS.find(x => x.code === l)?.ready ? l : "en";
}
