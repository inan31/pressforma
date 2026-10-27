/** Opening popup wording, admin-editable via site_pages slug 'disclaimer'; these defaults apply when nothing is saved. */
export type DisclaimerSide = { title: string; intro: string; lead: string; items: [string, string][]; agreement: string };
export type DisclaimerContent = { enabled: boolean; button: string; bn: DisclaimerSide; en: DisclaimerSide };

export const DISCLAIMER_DEFAULT: DisclaimerContent = {
  enabled: true,
  button: 'প্রবেশ করুন (Enter)',
  bn: {
    title: 'গুরুত্বপূর্ণ বিজ্ঞপ্তি ও দায়বদ্ধতা',
    intro: 'PressForma একটি প্রিন্টিং ক্যালকুলেশন ও কোটেশন সহায়ক সফটওয়্যার। এটি কাজের হিসাব ও পরিকল্পনায় দ্রুত সহায়তা করে, তবে ফলাফলের শতভাগ নির্ভুলতার নিশ্চয়তা দেয় না।',
    lead: 'ব্যবহারের আগে নিচের বিষয়গুলো যাচাই করুন:',
    items: [
      ['হিসাব ও কোটেশন:', 'সব হিসাবের সঠিকতা নিজে যাচাই করুন।'],
      ['ডিজাইন ও ফর্মা:', 'লেআউট বাস্তব কাজের সঙ্গে মিলিয়ে নিন। প্রয়োজনে Adobe Illustrator-এ পরীক্ষা করুন।'],
      ['খরচ ও বাজারদর:', 'কাগজ, মেশিন সাইজ, প্লেটের দাম, প্রিন্টিং রেট ও বর্তমান বাজারদর মিলিয়ে নিন।'],
      ['চূড়ান্ত সিদ্ধান্ত:', 'যাচাই না করে উৎপাদন শুরু করবেন না।'],
      ['দায়বদ্ধতা:', 'ভুল হিসাব, আর্থিক ক্ষতি বা উৎপাদনসংক্রান্ত সমস্যার জন্য PressForma দায়ী থাকবে না। চূড়ান্ত যাচাই, সিদ্ধান্ত ও কাজের সম্পূর্ণ দায়িত্ব ব্যবহারকারীর।'],
    ],
    agreement: 'PressForma ব্যবহার করার মাধ্যমে আপনি উপরোক্ত বিষয়গুলো মেনে নিচ্ছেন।',
  },
  en: {
    title: 'Important Notice & Disclaimer',
    intro: 'PressForma is a printing calculation and quotation assistance software. It helps with job calculations and planning, but does not guarantee 100% accuracy of the results.',
    lead: 'Please verify the following before use:',
    items: [
      ['Calculations & Quotations:', 'Independently verify the accuracy of all calculations.'],
      ['Design & Imposition:', 'Ensure that the layout matches the actual job requirements. Check it in Adobe Illustrator if necessary.'],
      ['Costs & Market Rates:', 'Verify paper specifications, machine size, plate prices, printing rates, and current market prices.'],
      ['Final Decision:', 'Do not begin production without proper verification.'],
      ['Liability:', 'PressForma shall not be held responsible for calculation errors, financial losses, or production-related issues. The user bears full responsibility for final verification, decisions, and execution.'],
    ],
    agreement: 'By using PressForma, you acknowledge and agree to the above terms.',
  },
};

const str = (v: unknown, d: string) => (typeof v === 'string' && v.trim() ? v : d);
function side(raw: unknown, d: DisclaimerSide): DisclaimerSide {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const items = Array.isArray(r.items)
    ? (r.items as unknown[]).map(i => Array.isArray(i) ? [String(i[0] ?? ''), String(i[1] ?? '')] as [string, string] : null)
        .filter((i): i is [string, string] => !!i && !!(i[0].trim() || i[1].trim()))
    : d.items;
  return { title: str(r.title, d.title), intro: str(r.intro, d.intro), lead: str(r.lead, d.lead), agreement: str(r.agreement, d.agreement), items };
}

export function normalizeDisclaimer(raw: unknown): DisclaimerContent {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    enabled: r.enabled !== false,
    button: str(r.button, DISCLAIMER_DEFAULT.button),
    bn: side(r.bn, DISCLAIMER_DEFAULT.bn),
    en: side(r.en, DISCLAIMER_DEFAULT.en),
  };
}
