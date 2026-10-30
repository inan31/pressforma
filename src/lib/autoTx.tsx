import * as React from "react";
import { useI18n } from "@/lib/i18n";
import { TX as RAW } from "@/lib/autoTxDict";

// When English is chosen, fixed Bangla labels on calculator pages are swapped
// for English using TX. A run is only replaced when every word is known, so
// names/notes the user typed in Bangla stay untouched.
const RUN = /[\u0980-\u09FF](?:[\u0980-\u09FF\u200c\u200d]|[ \-/,।](?=[ \-/,।]*[\u0980-\u09FF]))*/g;
const BN = /[\u0980-\u09FF]/;
const normalise = (raw: Record<string, string>): Record<string, string> => Object.fromEntries(Object.entries(raw).map(([k, v]) => k.endsWith("।") ? [k.slice(0, -1).normalize("NFC"), v.replace(/\.$/, "")] : [k.normalize("NFC"), v]));
const EN_TX = normalise(RAW);
const MAXW = Math.max(...Object.keys(EN_TX).map((k) => k.split(" ").length));
// The active table: English by default, swapped for another language once its file loads.
// Other languages translate the English wording, keyed by the same Bangla text, so the
// phrase-joining rules stay identical; anything missing falls back to English.
let TX: Record<string, string> = EN_TX;
let RAWX: Record<string, string> = RAW;
const LOADED: Record<string, [Record<string, string>, Record<string, string>]> = {};
const LOADERS: Record<string, () => Promise<{ default: Record<string, string> }>> = {
  hi: () => import("./tx/hi.json"),
  ar: () => import("./tx/ar.json"),
  ur: () => import("./tx/ur.json"),
  id: () => import("./tx/id.json"),
  ms: () => import("./tx/ms.json"),
  es: () => import("./tx/es.json"),
  pt: () => import("./tx/pt.json"),
  fr: () => import("./tx/fr.json"),
  vi: () => import("./tx/vi.json"),
  tr: () => import("./tx/tr.json"),
};
export function buildTable(raw: Record<string, string>, tr: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k in raw) {
    const v = raw[k]; const tilde = /^~\s?/.exec(v)?.[0] ?? ""; const en = v.slice(tilde.length);
    out[k] = tilde + (tr[en] ?? en);
  }
  return out;
}
// English → other language, for labels the screens already write in English.
let ENX: Record<string, string> | null = null;
const ENX_BY: Record<string, Record<string, string>> = {};
function useTableFor(code: string) {
  const t = LOADED[code];
  if (t) { RAWX = t[0]; TX = t[1]; ENX = ENX_BY[code]; } else { RAWX = RAW; TX = EN_TX; ENX = null; }
}
/** Exact English label → chosen language (only for languages other than Bangla/English). */
function txEnglish(s: string): string {
  if (!ENX) return s;
  const k = s.trim();
  const r = k && ENX[k];
  return r ? s.slice(0, s.length - s.trimStart().length) + r + s.slice(s.trimEnd().length) : s;
}
/** Load (once) and switch the translation table for a language; Bangla/English need nothing. */
export async function loadTxLang(code: string): Promise<void> {
  if (LOADERS[code] && !LOADED[code]) {
    try { const tr = (await LOADERS[code]()).default; const raw = buildTable(RAW, tr); LOADED[code] = [raw, normalise(raw)]; ENX_BY[code] = tr; } catch { /* stay English */ }
  }
  useTableFor(code);
}

function trRun(run: string): string | null {
  if (run in TX) return TX[run];
  const words = run.split(" ");
  const out: string[] = [];
  let i = 0;
  while (i < words.length) {
    let hit: string | null = null;
    let used = 0;
    for (let n = Math.min(MAXW, words.length - i); n >= 1; n--) {
      let p = words.slice(i, i + n).join(" ");
      let tail = "";
      const m = /[।,]$/.exec(p);
      if (m) { tail = m[0] === "।" ? "." : ","; p = p.slice(0, -1); }
      if (p in TX) { hit = TX[p] + tail; used = n; break; }
    }
    if (hit === null) return null;
    out.push(hit);
    i += used;
  }
  return out.filter((s) => s !== "" && s !== "~").map((s) => s.replace(/^~\s?/, "")).join(" ").replace(/ ([.,])/g, "$1");
}

export function txText(s: string): string {
  if (!s) return s;
  if (!BN.test(s)) return txEnglish(s);
  const key = s.trim().normalize("NFC");
  const exact = RAWX[key] ?? TX[key];
  if (exact !== undefined && !exact.startsWith("~")) {
    return s.slice(0, s.length - s.trimStart().length) + exact + s.slice(s.trimEnd().length);
  }
  return s.replace(RUN, (run, offset: number, all: string) => {
    const nrun = run.trim().normalize("NFC");
    const trailing = run.slice(run.trimEnd().length);
    const r = nrun in TX ? TX[nrun] : nrun.replace(/।$/, "") in TX ? TX[nrun.replace(/।$/, "")] + "." : trRun(nrun.replace(/।/g, "। ").replace(/\s+/g, " ").trim());
    if (r === null) return run;
    const eatsHyphen = (nrun in TX && TX[nrun].startsWith("~")) || r === "";
    if (eatsHyphen && all[offset - 1] === "-") return "\u0000" + r.replace(/^~\s?/, "");
    return r.replace(/^~\s?/, "") + trailing;
  }).replace(/-\u0000/g, "").replace(/\u0000/g, "").replace(/([^\u0980-\u09FF\s])\s?।/g, "$1.").replace(/PDF See\b/g, "View PDF");
}

function currentLang(): string {
  try { return localStorage.getItem("pf.lang") || "en"; } catch { return "en"; }
}

/** True when the shop chose Bangla — for PDFs that build their own wording. */
export function pdfBn(): boolean { return currentLang() === "bn"; }

/** For PDF text: translate only when English is chosen. */
export function txPdf(s: string): string {
  return currentLang() === "bn" ? s : txText(s);
}

const ATTRS = ["placeholder", "title", "aria-label"];

function skip(el: Element | null): boolean {
  for (let e = el; e; e = e.parentElement) {
    if (e.hasAttribute?.("data-no-tx") || (e as HTMLElement).isContentEditable) return true;
    const t = e.tagName;
    if (t === "SCRIPT" || t === "STYLE" || t === "TEXTAREA") return true;
  }
  return false;
}

// Remember what we replaced so switching back to Bangla restores it instantly.
const ORIG_TEXT = new Map<Node, [string, string]>();
const ORIG_ATTR = new Map<Element, Record<string, [string, string]>>();
function setAttr(el: Element, a: string, v: string, r: string) {
  const m = ORIG_ATTR.get(el) ?? {}; m[a] = [v, r]; ORIG_ATTR.set(el, m); el.setAttribute(a, r);
}
function restoreAll() {
  ORIG_TEXT.forEach(([o, r], n) => { if (n.nodeValue === r) n.nodeValue = o; });
  ORIG_ATTR.forEach((m, el) => { for (const a in m) if (el.getAttribute(a) === m[a][1]) el.setAttribute(a, m[a][0]); });
  ORIG_TEXT.clear(); ORIG_ATTR.clear();
}

function fixNode(n: Node) {
  if (n.nodeType === 3) {
    const v = n.nodeValue || "";
    if ((BN.test(v) || (ENX && /[A-Za-z]/.test(v))) && !skip(n.parentElement)) {
      const r = txText(v);
      if (r !== v) { ORIG_TEXT.set(n, [v, r]); n.nodeValue = r; }
    }
    return;
  }
  if (n.nodeType !== 1) return;
  const el = n as Element;
  if (skip(el)) return;
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (v && (BN.test(v) || ENX)) { const r = txText(v); if (r !== v) setAttr(el, a, v, r); }
  }
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let c: Node | null = w.nextNode();
  while (c) {
    if (c.nodeType === 3) fixNode(c);
    else for (const a of ATTRS) {
      const e = c as Element; const v = e.getAttribute(a);
      if (v && (BN.test(v) || ENX) && !skip(e)) { const r = txText(v); if (r !== v) setAttr(e, a, v, r); }
    }
    c = w.nextNode();
  }
}

export function AutoTranslate() {
  const { lang, uiLang } = useI18n();
  // Extra languages load their table on demand; translate again once it arrives.
  const [ready, setReady] = React.useState("");
  React.useEffect(() => { let off = false; void loadTxLang(uiLang).then(() => { if (!off) setReady(uiLang); }); return () => { off = true; }; }, [uiLang]);
  React.useEffect(() => {
    if (lang === "bn" || ready !== uiLang) return;
    fixNode(document.body);
    const oc = window.confirm, oa = window.alert;
    window.confirm = (m?: string) => oc.call(window, txText(String(m ?? "")));
    window.alert = (m?: unknown) => oa.call(window, txText(String(m ?? "")));
    const ob = new MutationObserver((list) => {
      for (const m of list) {
        if (m.type === "characterData") fixNode(m.target);
        else if (m.type === "attributes") fixNode(m.target);
        else m.addedNodes.forEach(fixNode);
      }
    });
    ob.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    return () => { ob.disconnect(); window.confirm = oc; window.alert = oa; restoreAll(); };
  }, [lang, uiLang, ready]);
  return null;
}
