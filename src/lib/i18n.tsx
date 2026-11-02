import * as React from "react";
import { langInfo, baseLang, type UiLang } from "./languages";

export type Lang = "en" | "bn";

type Ctx = {
  /** Base wording the screens use: "bn" or "en" (every other language starts from English). */
  lang: Lang;
  /** The language the member actually picked (hi, ar, ...). */
  uiLang: UiLang;
  setLang: (l: UiLang) => void;
  t: (key: string) => string;
};

const dict: Record<string, { en: string; bn: string }> = {
  "nav.home": { en: "Home", bn: "হোম" },
  "nav.calculator": { en: "Calculator", bn: "ক্যালকুলেটর" },
  "nav.spine": { en: "Spine", bn: "স্পেইন" },
  "nav.forma": { en: "Forma", bn: "ফর্মা" },
  "nav.combo": { en: "Combo", bn: "কম্বো" },
  "nav.wastage": { en: "Wastage", bn: "ওয়েস্টেজ" },
  "nav.cost": { en: "Cost", bn: "কস্ট" },
  "nav.quote": { en: "Bill", bn: "বিল / মেমো" },
  "nav.about": { en: "About", bn: "পরিচিতি" },
  "nav.menu": { en: "Menu", bn: "মেনু" },
  "nav.more": { en: "Menu", bn: "মেনু" },

  "home.eyebrow": { en: "PressForma · v0.4 — Phase 4", bn: "PressForma · v0.4 — ফেজ 4" },
  "home.title": { en: "The world's smartest printing cutting calculator.", bn: "বিশ্বের সবচেয়ে স্মার্ট প্রিন্টিং কাটিং ক্যালকুলেটর।" },
  "home.subtitle": {
    en: "Built by press operators, for press operators. Pick your product, paper, and machine — get the best imposition layout, sheet count, and wastage instantly. Free. No login.",
    bn: "প্রেস অপারেটরদের জন্য, প্রেস অপারেটরদের তৈরি। প্রোডাক্ট, কাগজ ও মেশিন বাছো — সেরা ইম্পোজিশন, শিট সংখ্যা ও ওয়েস্টেজ সাথে সাথেই পাবে। ফ্রি। লগইন নেই।",
  },
  "home.cta": { en: "Start Calculating", bn: "শুরু করো" },
  "home.cta2": { en: "How it works", bn: "কিভাবে কাজ করে" },

  "home.feat1.title": { en: "Smart Imposition", bn: "স্মার্ট ইম্পোজিশন" },
  "home.feat1.body": { en: "Auto-fits the maximum pieces per sheet across both orientations. Gripper, bleed and plate margins respected.", bn: "2 দিক ঘুরিয়ে সর্বাধিক পিস বসায়। গ্রিপার, ব্লিড, প্লেট মার্জিন সব হিসাব করে।" },
  "home.feat2.title": { en: "Spine Calculator", bn: "স্পেইন ক্যালকুলেটর" },
  "home.feat2.body": { en: "Exact book spine width from page count × GSM ÷ 2000. With folding safety margin.", bn: "পেজ সংখ্যা × GSM ÷ 2000 — exact স্পেইন width। সেফটি মার্জিন সহ।" },
  "home.feat3.title": { en: "Forma Generator", bn: "ফর্মা জেনারেটর" },
  "home.feat3.body": { en: "4+4 back-to-back pin, 8-page Juri, 8+8 back-to-back, 16-page Juri — auto page-pairing with downloadable forma sheet.", bn: "4+4 ব্যাক টু ব্যাক পিন, 8-পেজ জুরি, 8+8 ব্যাক টু ব্যাক, 16-পেজ জুরি — page pairing automatic, PDF download।" },
  "home.feat4.title": { en: "Combo Calculator", bn: "কম্বো ক্যালকুলেটর" },
  "home.feat4.body": { en: "Pack multiple jobs onto one sheet — card + sticker + label — and slash paper cost across the run.", bn: "একাধিক job 1 শিটে — কার্ড + স্টিকার + লেবেল — কাগজ খরচ অর্ধেক করো।" },
  "home.feat5.title": { en: "Smart Wastage", bn: "স্মার্ট ওয়েস্টেজ" },
  "home.feat5.body": { en: "Compare sheet sizes side-by-side and see the lowest-waste choice, with kg saved estimate.", bn: "সব শিট সাইজ পাশাপাশি দেখো, সবচেয়ে কম ওয়েস্ট কোনটা — সাথে kg savings।" },
  "home.feat6.title": { en: "Cost Calculator", bn: "কস্ট ক্যালকুলেটর" },
  "home.feat6.body": { en: "Paper + plate + impression + finishing — full BDT cost with margin & VAT, per piece and per 1000.", bn: "কাগজ + প্লেট + ইম্প্রেশন + ফিনিশিং — মার্জিন ও VAT সহ পূর্ণ BDT খরচ।" },
  "home.feat7.title": { en: "Bill / Cash memo", bn: "বিল / ক্যাশ মেমো" },
  "home.feat7.body": { en: "Branded PDF quotations with logo, client block, itemized totals — auto-saved drafts and one-click import from Cost.", bn: "লোগো সহ ব্র্যান্ডেড PDF কোটেশন, draft auto-save, এক-ক্লিকে Cost থেকে import।" },

  "home.how1.title": { en: "1 · Tell us the job", bn: "1 · কাজের তথ্য দাও" },
  "home.how1.body": { en: "Product type, cut size, quantity, paper & machine.", bn: "প্রোডাক্ট, কাট সাইজ, পরিমাণ, কাগজ ও মেশিন।" },
  "home.how2.title": { en: "2 · We compute", bn: "2 · আমরা হিসাব করি" },
  "home.how2.body": { en: "Best imposition, plate size, sheets needed, wastage %.", bn: "সেরা ইম্পোজিশন, প্লেট সাইজ, শিট সংখ্যা, ওয়েস্টেজ %।" },
  "home.how3.title": { en: "3 · Print & share", bn: "3 · প্রিন্ট ও শেয়ার" },
  "home.how3.body": { en: "Download visual layout & job card PDF for the press floor.", bn: "Visual layout ও job card PDF download করে প্রেসে দাও।" },

  "calc.title": { en: "Cutting Calculator", bn: "কাটিং ক্যালকুলেটর" },
  "calc.product": { en: "Product type", bn: "প্রোডাক্ট টাইপ" },
  "calc.cutSize": { en: "Cut size", bn: "কাট সাইজ" },
  "calc.qty": { en: "Quantity", bn: "পরিমাণ" },
  "calc.paper": { en: "Paper", bn: "কাগজ" },
  "calc.paperType": { en: "Type", bn: "টাইপ" },
  "calc.gsm": { en: "GSM", bn: "GSM" },
  "calc.sheet": { en: "Sheet size", bn: "শিট সাইজ" },
  "calc.machine": { en: "Machine", bn: "মেশিন" },
  "calc.color": { en: "Color", bn: "কালার" },
  "calc.gripper": { en: "Gripper", bn: "গ্রিপার" },
  "calc.bleed": { en: "Bleed", bn: "ব্লিড" },
  "calc.calc": { en: "Calculate", bn: "হিসাব করো" },
  "calc.width": { en: "Width", bn: "প্রস্থ" },
  "calc.height": { en: "Height", bn: "উচ্চতা" },
  "calc.unit": { en: "Unit", bn: "ইউনিট" },
  "calc.custom": { en: "Custom", bn: "কাস্টম" },

  "result.piecesPerSheet": { en: "Pieces per sheet", bn: "পিস / শিট" },
  "result.totalSheets": { en: "Sheets needed", bn: "মোট শিট" },
  "result.wastage": { en: "Wastage", bn: "ওয়েস্টেজ" },
  "result.plate": { en: "Plate size", bn: "প্লেট সাইজ" },
  "result.layout": { en: "Layout", bn: "লে-আউট" },
  "result.orientation": { en: "Orientation", bn: "ওরিয়েন্টেশন" },
  "result.portrait": { en: "Portrait", bn: "পোর্ট্রেট" },
  "result.landscape": { en: "Landscape", bn: "ল্যান্ডস্কেপ" },
  "result.downloadLayout": { en: "Download Layout PDF", bn: "লে-আউট PDF" },
  "result.downloadJob": { en: "Download Job Card", bn: "Job Card PDF" },
  "result.placeholder": { en: "Enter the job details and press Calculate to see the layout.", bn: "কাজের তথ্য দিয়ে \"হিসাব করো\" চাপলে layout দেখাবে।" },

  "footer.tag": { en: "World-class cutting & imposition for printing presses.", bn: "প্রিন্টিং প্রেসের জন্য world-class কাটিং ও ইম্পোজিশন।" },
  "footer.built": { en: "Built with care, in Bangladesh.", bn: "যত্নে তৈরি, বাংলাদেশে।" },
};

// Keep the provider and consumers on the same context when Vite replaces this
// module during a live edit. Otherwise an older provider can wrap a newer hook.
const contextHost = globalThis as typeof globalThis & {
  __printingsunI18nContext?: React.Context<Ctx | null>;
};
const I18nContext = contextHost.__printingsunI18nContext ?? React.createContext<Ctx | null>(null);
contextHost.__printingsunI18nContext = I18nContext;

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [uiLang, setUi] = React.useState<UiLang>(() => {
    if (typeof window === "undefined") return "en";
    const saved = localStorage.getItem("pf.lang");
    if (saved) return langInfo(saved).code;
    // First visit: Bangladesh (Dhaka time zone or Bangla browser) gets Bangla, everyone else English.
    let tz = ""; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { /* ignore */ }
    const langs = (navigator.languages || [navigator.language || ""]).join(",");
    return tz === "Asia/Dhaka" || tz === "Asia/Dacca" || /(^|,)bn/i.test(langs) ? "bn" : "en";
  });
  const lang: Lang = baseLang(uiLang);
  // Remember the auto-detected language so non-React readers (order names, autoTx) agree with the screen.
  React.useEffect(() => { try { if (!localStorage.getItem("pf.lang")) localStorage.setItem("pf.lang", uiLang); } catch { /* ignore */ } }, [uiLang]);
  // Page direction and language follow the chosen language (Arabic/Urdu read right to left).
  React.useEffect(() => { const i = langInfo(uiLang); document.documentElement.lang = i.code; document.documentElement.dir = i.dir;
    // Hindi/Arabic letters for screen and PDF load only when that language is chosen.
    const fam = i.pdfFont === "devanagari" ? "Noto+Sans+Devanagari" : i.pdfFont === "arabic" ? (i.code === "ur" ? "Noto+Nastaliq+Urdu&family=Noto+Naskh+Arabic" : "Noto+Naskh+Arabic") : "";
    const id = "pf-font-" + i.pdfFont + (i.code === "ur" ? "-ur" : "");
    if (fam && !document.getElementById(id)) {
      const l = document.createElement("link"); l.id = id; l.rel = "stylesheet";
      l.href = `https://fonts.googleapis.com/css2?family=${fam}:wght@400;700&display=swap`;
      document.head.appendChild(l);
    }
  }, [uiLang]);
  const setLang = (l: UiLang) => {
    setUi(l);
    if (typeof window !== "undefined") localStorage.setItem("pf.lang", l);
  };
  const t = React.useCallback((key: string) => dict[key]?.[lang] ?? key, [lang]);
  return <I18nContext.Provider value={{ lang, uiLang, setLang, t }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = React.useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be inside I18nProvider");
  return ctx;
}
