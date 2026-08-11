// Reusable terms & conditions presets for quotations.
// Editable by the user; edits persist as the new defaults.

export type QuotationTerm = { id: string; text: string; enabled: boolean };

const KEY = "pf.quotation.terms.defaults";

const uid = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

export const FACTORY_TERMS: string[] = [
  "কাজ কনফার্ম করার সময় অবশ্যই ৫০% অগ্রিম প্রদান করতে হবে। বাকি টাকা ডেলিভারির সময় পরিশোধ করতে হবে। (50% advance payment must be given when confirming the order. The remaining amount is payable at delivery.)",
  "স্ক্রিনের কালার ও প্রিন্টের কালারের মধ্যে সামান্য ১৯–২০ পার্থক্য হতে পারে বা নাও পারে। (There may or may not be a slight difference between the screen color and the printed color.)",
  "প্রিন্টের আগে বানান, লেখা ও ডিজাইন চেক করার দায়িত্ব সম্পূর্ণভাবে কাস্টমারের। (The customer is fully responsible for checking the spelling, text and design before printing.)",
];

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
          text: String(t.text ?? ""),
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
