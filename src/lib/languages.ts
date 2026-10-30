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
  { code: "hi", label: "हिन्दी", dir: "ltr", pdfFont: "devanagari", ready: true },
  { code: "ar", label: "العربية", dir: "rtl", pdfFont: "arabic", ready: true },
  { code: "ur", label: "اردو", dir: "rtl", pdfFont: "arabic", ready: true },
  { code: "id", label: "Bahasa Indonesia", dir: "ltr", pdfFont: "latin", ready: true },
  { code: "ms", label: "Bahasa Melayu", dir: "ltr", pdfFont: "latin", ready: true },
  { code: "es", label: "Español", dir: "ltr", pdfFont: "latin", ready: true },
  { code: "pt", label: "Português", dir: "ltr", pdfFont: "latin", ready: true },
  { code: "fr", label: "Français", dir: "ltr", pdfFont: "latin", ready: true },
  { code: "vi", label: "Tiếng Việt", dir: "ltr", pdfFont: "latin", ready: true },
  { code: "tr", label: "Türkçe", dir: "ltr", pdfFont: "latin", ready: true },
];

export const readyLangs = () => LANGS.filter(l => l.ready);
export const langInfo = (c: string | null | undefined): LangInfo =>
  LANGS.find(l => l.code === c && l.ready) ?? LANGS[1];

/** The base the existing screens understand: Bangla stays Bangla, everything else uses English wording. */
export const baseLang = (c: UiLang): "bn" | "en" => (c === "bn" ? "bn" : "en");

/** Language for a profile country: Bangladesh → Bangla, any other country → English (international).
 *  Other languages are only ever the member's own pick, which is kept on every visit. */
export function countryLang(country: string | null | undefined): UiLang | null {
  const k = (country || "").trim().toLowerCase();
  if (!k) return null;
  return k === "bangladesh" ? "bn" : "en";
}
