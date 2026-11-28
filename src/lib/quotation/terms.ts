// Reusable terms & conditions presets for quotations.
// Editable by the user; edits persist as the new defaults.

export type QuotationTerm = { id: string; text: string; enabled: boolean };

const KEY = "pf.quotation.terms.defaults";

const uid = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

export const FACTORY_TERMS: string[] = [
  "50% advance payment must be given when confirming the order. The remaining amount is payable at delivery.",
  "There may or may not be a slight difference between the screen color and the printed color.",
  "The customer is fully responsible for checking the spelling, text and design before printing.",
];

/** Strip the old built-in Bangla prefix when a stored line is one of the 3 legacy bilingual defaults. */
export function upgradeLegacyTerm(text: string): string {
  const trimmed = text.trim();
  for (const en of FACTORY_TERMS) {
    const suffix = `(${en})`;
    if (trimmed.endsWith(suffix) && trimmed.length > suffix.length && /^[\u0980-\u09FF]/.test(trimmed)) {
      return en;
    }
  }
  return text;
}

export function upgradeLegacyTerms(terms: QuotationTerm[]): QuotationTerm[] {
  return terms.map((t) => ({ ...t, text: upgradeLegacyTerm(t.text) }));
}

export function factoryTerms(): QuotationTerm[] {
  return FACTORY_TERMS.map((text) => ({ id: uid(), text, enabled: true }));
}

export function loadDefaultTerms(): QuotationTerm[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as QuotationTerm[];
      if (Array.isArray(parsed) && parsed.length) {
        return parsed.map((t) => ({
          id: t.id || uid(),
          text: upgradeLegacyTerm(String(t.text ?? "")),
          enabled: t.enabled !== false,
        }));
      }
    }
  } catch {
    /* ignore */
  }
  return factoryTerms();
}

export function saveDefaultTerms(terms: QuotationTerm[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(terms));
  } catch {
    /* ignore */
  }
}

export function resetDefaultTerms(): QuotationTerm[] {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  return factoryTerms();
}

export function newTerm(text = ""): QuotationTerm {
  return { id: uid(), text, enabled: true };
}
