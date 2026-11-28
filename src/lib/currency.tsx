// Shop currency: one symbol from Settings shown everywhere instead of ৳. Numbers never change.
import React from "react";

export const CURRENCY_KEY = "pf.currency.v1";
export type Currency = { id: string; name: string; sym: string; pdf: string };
export const CURRENCIES: Currency[] = [
  { id: "BDT", name: "টাকা (বাংলাদেশ)", sym: "৳", pdf: "Tk" },
  { id: "USD", name: "ডলার", sym: "$", pdf: "$" },
  { id: "INR", name: "রুপি (ভারত)", sym: "₹", pdf: "Rs" },
  { id: "PKR", name: "রুপি (পাকিস্তান)", sym: "Rs", pdf: "Rs" },
  { id: "EUR", name: "ইউরো", sym: "€", pdf: "EUR" },
  { id: "GBP", name: "পাউন্ড", sym: "£", pdf: "GBP" },
];
const EVT = "pf-currency";

export function getCurrency(): Currency {
  try {
    const raw = localStorage.getItem(CURRENCY_KEY);
    if (raw) {
      const c = JSON.parse(raw) as Partial<Currency>;
      if (c && typeof c.sym === "string" && c.sym.trim()) return { id: c.id || "CUSTOM", name: c.name || "", sym: c.sym.trim(), pdf: (c.pdf || c.sym).trim() };
    }
  } catch { /* default */ }
  return CURRENCIES[0];
}
export function setCurrency(c: Currency) {
  localStorage.setItem(CURRENCY_KEY, JSON.stringify(c));
  window.dispatchEvent(new Event(EVT));
}
/** Text used in PDFs (only plain letters/symbols the PDF font can print). */
export const pdfCur = () => getCurrency().pdf;
export const curSym = () => getCurrency().sym;

export function useCurrency(): Currency {
  const [c, setC] = React.useState(getCurrency);
  React.useEffect(() => {
    const on = () => setC(getCurrency());
    window.addEventListener(EVT, on); window.addEventListener("pf:settings-changed", on); window.addEventListener("storage", on);
    return () => { window.removeEventListener(EVT, on); window.removeEventListener("pf:settings-changed", on); window.removeEventListener("storage", on); };
  }, []);
  return c;
}

const ATTRS = ["placeholder", "title", "aria-label"];
/** Swaps every ৳ on screen to the chosen symbol (presentation only). */
export function CurrencySwap() {
  const { sym } = useCurrency();
  React.useEffect(() => {
    if (sym === "৳") return;
    const touched = new Map<Node, string>();
    const fix = (root: Node) => {
      const visit = (n: Node) => {
        if (n.nodeType === 3) {
          const v = n.nodeValue || "";
          if (v.includes("৳")) { touched.set(n, v); n.nodeValue = v.split("৳").join(sym); }
        } else if (n.nodeType === 1) {
          const e = n as Element;
          if (e.tagName === "SCRIPT" || e.tagName === "STYLE") return;
          for (const a of ATTRS) { const v = e.getAttribute(a); if (v && v.includes("৳")) e.setAttribute(a, v.split("৳").join(sym)); }
          e.childNodes.forEach(visit);
        }
      };
      visit(root);
    };
    fix(document.body);
    const ob = new MutationObserver((list) => {
      for (const m of list) {
        if (m.type === "childList") m.addedNodes.forEach(fix); else fix(m.target);
      }
    });
    ob.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    return () => { ob.disconnect(); touched.forEach((o, n) => { if (n.nodeValue === o.split("৳").join(sym)) n.nodeValue = o; }); };
  }, [sym]);
  return null;
}

export function CurrencySettings() {
  const c = useCurrency();
  const [sym, setSym] = React.useState(c.sym);
  const [pdf, setPdf] = React.useState(c.pdf);
  const editing = React.useRef(false);
  React.useEffect(() => { if (!editing.current) { setSym(c.sym); setPdf(c.pdf); } }, [c.sym, c.pdf]);
  const save = (s: string, p: string) => {
    const S = s.trim() || "৳", P = p.trim() || (S === "৳" ? "Tk" : S);
    const known = CURRENCIES.find((x) => x.sym === S && x.pdf === P);
    setCurrency(known ?? { id: "CUSTOM", name: "", sym: S, pdf: P });
  };
  const S = sym.trim() || "৳", P = pdf.trim() || (S === "৳" ? "Tk" : S);
  const box = "h-10 w-full rounded-md border-2 border-border bg-background px-2 text-base";
  return (
    <section className="space-y-3 rounded-xl border-2 border-primary/50 p-4" aria-label="ডিফল্ট মুদ্রা">
      <h2 className="text-lg font-bold">ডিফল্ট মুদ্রা</h2>
      <div className="grid max-w-md grid-cols-2 gap-3 text-sm">
        <label className="flex flex-col gap-1 font-semibold">চিহ্ন
          <input data-no-tx onFocus={() => { editing.current = true; }} onBlur={() => { editing.current = false; }} className={box} value={sym} placeholder="৳" onChange={(e) => { setSym(e.target.value); save(e.target.value, pdf); }} />
        </label>
        <label className="flex flex-col gap-1 font-semibold">PDF-এ লেখা
          <input data-no-tx onFocus={() => { editing.current = true; }} onBlur={() => { editing.current = false; }} className={box} value={pdf} placeholder="Tk" onChange={(e) => { setPdf(e.target.value); save(sym, e.target.value); }} />
        </label>
      </div>
      <p className="text-xs text-muted-foreground">PDF-এ ৳ চিহ্ন ছাপা যায় না, তাই PDF-এর ঘরে ইংরেজি অক্ষরে লিখুন (যেমন Tk)।</p>
      <p className="text-sm">স্ক্রিনে: <b data-no-tx>{S}1,250</b> · PDF-এ: <b data-no-tx>{P} 1,250</b></p>
    </section>
  );
}
