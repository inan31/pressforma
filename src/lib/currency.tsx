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
    window.addEventListener(EVT, on); window.addEventListener("storage", on);
    return () => { window.removeEventListener(EVT, on); window.removeEventListener("storage", on); };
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
  const custom = !CURRENCIES.some((x) => x.id === c.id);
  return (
    <section className="space-y-3 rounded-xl border-2 border-primary p-4" aria-label="মুদ্রা">
      <div>
        <h2 className="text-lg font-bold">মুদ্রা (টাকার চিহ্ন)</h2>
        <p className="text-xs text-muted-foreground">সব হিসাব, বিল আর PDF-এ এই চিহ্ন দেখাবে। সংখ্যা বদলায় না, শুধু চিহ্ন বদলায়।</p>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {CURRENCIES.map((x) => (
          <button key={x.id} type="button" aria-pressed={c.id === x.id} onClick={() => setCurrency(x)}
            className={`min-h-12 rounded-lg border-2 px-2 py-2 text-sm font-semibold ${c.id === x.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"}`}>
            <span className="mr-1 text-lg">{x.sym}</span>{x.name}
          </button>
        ))}
        <button type="button" aria-pressed={custom} onClick={() => setCurrency({ id: "CUSTOM", name: "নিজের চিহ্ন", sym: custom ? c.sym : "", pdf: custom ? c.pdf : "" })}
          className={`min-h-12 rounded-lg border-2 px-2 py-2 text-sm font-semibold ${custom ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"}`}>নিজের চিহ্ন</button>
      </div>
      {custom && (
        <div className="flex flex-wrap gap-3 text-sm">
          <label className="flex flex-col gap-1">চিহ্ন<input data-no-tx className="h-10 w-28 rounded-md border border-border bg-background px-2" value={c.sym} placeholder="যেমন AED" onChange={(e) => setCurrency({ ...c, id: "CUSTOM", sym: e.target.value, pdf: c.pdf && c.pdf !== c.sym ? c.pdf : e.target.value })} /></label>
          <label className="flex flex-col gap-1">PDF-এ লেখা (ইংরেজি অক্ষর)<input data-no-tx className="h-10 w-28 rounded-md border border-border bg-background px-2" value={c.pdf} placeholder="যেমন AED" onChange={(e) => setCurrency({ ...c, id: "CUSTOM", pdf: e.target.value })} /></label>
        </div>
      )}
    </section>
  );
}
